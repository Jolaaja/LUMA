<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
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

    public function test_user_can_delete_their_account_and_cascading_workspace_records(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);
        $task = $this->postJson('/api/tasks', ['title' => 'Remove with account', 'priority' => 'medium'])->assertCreated()->json();
        $subscriptionId = DB::table('push_subscriptions')->insertGetId([
            'user_id' => $user->id,
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/account-delete-test',
            'endpoint_hash' => hash('sha256', 'account-delete-test'),
            'public_key' => 'test-public-key',
            'auth_token' => 'test-auth-token',
            'content_encoding' => 'aes128gcm',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('task_reminder_deliveries')->insert([
            'task_id' => $task['id'],
            'push_subscription_id' => $subscriptionId,
            'sent_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $habit = $this->postJson('/api/habits', ['title' => 'Read', 'target_per_week' => 5])->assertCreated()->json();
        $this->postJson("/api/habits/{$habit['id']}/check-ins", ['completed_on' => '2026-12-15'])->assertCreated();
        $note = $this->postJson('/api/notes', ['title' => 'Private note', 'content' => 'Personal'])->assertCreated()->json();
        $goal = $this->postJson('/api/goals', ['title' => 'Learn', 'start_date' => '2026-12-15', 'status' => 'active'])->assertCreated()->json();
        $milestone = $this->postJson("/api/goals/{$goal['id']}/milestones", ['title' => 'First lesson'])->assertCreated()->json();
        $transaction = $this->postJson('/api/transactions', ['type' => 'expense', 'amount' => 1000, 'category' => 'Food', 'transaction_date' => '2026-12-15'])->assertCreated()->json();
        $budget = $this->postJson('/api/budgets', ['period' => '2026-12-01', 'category' => 'Food', 'amount' => 10000])->assertCreated()->json();
        DB::table('password_reset_tokens')->insert(['email' => $user->email, 'token' => 'test-token', 'created_at' => now()]);
        DB::table('sessions')->insert(['id' => 'old-session', 'user_id' => $user->id, 'ip_address' => '127.0.0.1', 'user_agent' => 'test', 'payload' => 'test', 'last_activity' => now()->timestamp]);

        $this->deleteJson('/api/auth/account', ['password' => 'password'])->assertNoContent();

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('tasks', ['id' => $task['id']]);
        $this->assertDatabaseMissing('habits', ['id' => $habit['id']]);
        $this->assertDatabaseMissing('habit_check_ins', ['habit_id' => $habit['id']]);
        $this->assertDatabaseMissing('notes', ['id' => $note['id']]);
        $this->assertDatabaseMissing('goals', ['id' => $goal['id']]);
        $this->assertDatabaseMissing('milestones', ['id' => $milestone['id']]);
        $this->assertDatabaseMissing('money_transactions', ['id' => $transaction['id']]);
        $this->assertDatabaseMissing('budgets', ['id' => $budget['id']]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
        $this->assertDatabaseMissing('sessions', ['id' => 'old-session']);
        $this->assertDatabaseMissing('push_subscriptions', ['id' => $subscriptionId]);
        $this->assertDatabaseMissing('task_reminder_deliveries', ['task_id' => $task['id']]);
    }

    public function test_account_delete_requires_the_current_password(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->deleteJson('/api/auth/account', ['password' => 'not-the-password'])->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->assertDatabaseHas('users', ['id' => $user->id]);
    }

    public function test_health_endpoint_reports_database_and_scheduler_state_without_private_details(): void
    {
        $this->getJson('/api/health')->assertStatus(503)->assertJsonPath('status', 'degraded');
        Cache::put('luma.scheduler_last_success_at', now()->timestamp, now()->addMinutes(5));
        $this->getJson('/api/health')->assertOk()->assertExactJson([
            'status' => 'ok',
            'checks' => ['database' => 'ok', 'scheduler' => 'ok'],
        ]);
    }
}
