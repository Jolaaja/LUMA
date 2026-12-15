<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PersonalWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_verified_user_can_create_complete_and_delete_a_task(): void
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $this->actingAs($user);

        $task = $this->postJson('/api/tasks', [
            'title' => 'Prepare weekly plan',
            'priority' => 'high',
            'due_date' => '2026-12-16',
        ])->assertCreated()->assertJsonPath('title', 'Prepare weekly plan')->json();

        $this->assertDatabaseHas('tasks', ['id' => $task['id'], 'user_id' => $user->id, 'completed' => false]);

        $this->putJson("/api/tasks/{$task['id']}", [
            'title' => 'Prepare weekly plan',
            'priority' => 'high',
            'completed' => true,
        ])->assertOk()->assertJsonPath('completed', true);

        $this->assertDatabaseHas('tasks', ['id' => $task['id'], 'completed' => true]);
        $this->assertNotNull(Task::query()->findOrFail($task['id'])->completed_at);

        $this->deleteJson("/api/tasks/{$task['id']}")->assertNoContent();
        $this->assertDatabaseMissing('tasks', ['id' => $task['id']]);
    }

    public function test_workspace_data_is_private_to_its_owner(): void
    {
        $owner = User::factory()->create(['email_verified_at' => now()]);
        $otherUser = User::factory()->create(['email_verified_at' => now()]);
        $task = Task::create(['user_id' => $owner->id, 'title' => 'Private task', 'priority' => 'medium']);

        $this->actingAs($otherUser);

        $this->getJson('/api/tasks')->assertOk()->assertExactJson([]);
        $this->putJson("/api/tasks/{$task->id}", ['title' => 'Changed', 'priority' => 'low'])->assertNotFound();
        $this->deleteJson("/api/tasks/{$task->id}")->assertNotFound();
    }

    public function test_unverified_users_cannot_access_personal_workspace_data(): void
    {
        $this->actingAs(User::factory()->create(['email_verified_at' => null]));

        $this->getJson('/api/tasks')->assertForbidden();
    }

    public function test_habit_check_ins_are_idempotent_and_can_be_removed(): void
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $this->actingAs($user);
        $habit = $this->postJson('/api/habits', [
            'title' => 'Read',
            'target_per_week' => 5,
        ])->assertCreated()->json();

        $checkInUrl = "/api/habits/{$habit['id']}/check-ins";
        $this->postJson($checkInUrl, ['completed_on' => '2026-12-15'])->assertCreated();
        $this->postJson($checkInUrl, ['completed_on' => '2026-12-15'])->assertOk();
        $this->assertDatabaseCount('habit_check_ins', 1);

        $this->deleteJson("{$checkInUrl}/2026-12-15")->assertNoContent();
        $this->assertDatabaseCount('habit_check_ins', 0);
    }

    public function test_finance_transactions_validate_and_persist_user_owned_records(): void
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $this->actingAs($user);

        $this->postJson('/api/transactions', [
            'type' => 'expense',
            'amount' => -50,
            'category' => 'Food',
            'transaction_date' => '2026-12-15',
        ])->assertUnprocessable()->assertJsonValidationErrors('amount');

        $transaction = $this->postJson('/api/transactions', [
            'type' => 'expense',
            'amount' => 125000,
            'category' => 'Food',
            'description' => 'Lunch',
            'transaction_date' => '2026-12-15',
        ])->assertCreated()->json();

        $this->assertDatabaseHas('money_transactions', [
            'id' => $transaction['id'],
            'user_id' => $user->id,
            'amount' => '125000.00',
        ]);

        $this->putJson("/api/transactions/{$transaction['id']}", [
            'type' => 'expense',
            'amount' => 150000,
            'category' => 'Food',
            'description' => 'Dinner',
            'transaction_date' => '2026-12-15',
        ])->assertOk()->assertJsonPath('description', 'Dinner');
        $this->deleteJson("/api/transactions/{$transaction['id']}")->assertNoContent();
        $this->assertDatabaseMissing('money_transactions', ['id' => $transaction['id']]);
    }

    public function test_privacy_and_terms_pages_are_public_and_support_indonesian(): void
    {
        $this->get('/privacy')->assertOk()->assertSee('Privacy notice');
        $this->get('/privacy?lang=id')->assertOk()->assertSee('Pemberitahuan privasi');
        $this->get('/terms')->assertOk()->assertSee('Terms of use');
        $this->get('/terms?lang=id')->assertOk()->assertSee('Ketentuan penggunaan');
    }
}
