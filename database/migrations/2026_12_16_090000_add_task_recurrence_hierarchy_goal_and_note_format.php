<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('parent_task_id')->nullable()->constrained('tasks')->nullOnDelete();
            $table->foreignId('goal_id')->nullable()->constrained()->nullOnDelete();
            $table->uuid('recurrence_series_id')->nullable();
            $table->string('recurrence_frequency', 16)->nullable();
            $table->date('recurrence_anchor_date')->nullable();
            $table->date('recurrence_due_anchor_date')->nullable();
            $table->string('recurrence_timezone', 64)->nullable();
            $table->unsignedInteger('recurrence_occurrence')->nullable();
            $table->unique(['recurrence_series_id', 'recurrence_occurrence'], 'tasks_recurrence_occurrence_unique');
            $table->index(['goal_id', 'completed']);
        });

        Schema::table('notes', function (Blueprint $table): void {
            $table->string('content_format', 12)->default('plain');
        });
    }

    public function down(): void
    {
        Schema::table('notes', function (Blueprint $table): void {
            $table->dropColumn('content_format');
        });

        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropUnique('tasks_recurrence_occurrence_unique');
            $table->dropIndex(['goal_id', 'completed']);
            $table->dropConstrainedForeignId('parent_task_id');
            $table->dropConstrainedForeignId('goal_id');
            $table->dropColumn([
                'recurrence_series_id',
                'recurrence_frequency',
                'recurrence_anchor_date',
                'recurrence_due_anchor_date',
                'recurrence_timezone',
                'recurrence_occurrence',
            ]);
        });
    }
};
