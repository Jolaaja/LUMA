<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        foreach (['tasks', 'habits', 'notes', 'goals', 'money_transactions', 'budgets'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->foreignId('user_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
            });
        }

        Schema::table('budgets', function (Blueprint $table): void {
            $table->dropUnique('budgets_period_category_unique');
            $table->unique(['user_id', 'period', 'category']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('budgets', function (Blueprint $table): void {
            $table->dropUnique(['user_id', 'period', 'category']);
            $table->unique(['period', 'category']);
        });

        foreach (['tasks', 'habits', 'notes', 'goals', 'money_transactions', 'budgets'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropConstrainedForeignId('user_id');
            });
        }
    }
};
