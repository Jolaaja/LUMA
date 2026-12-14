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
        Schema::table('tasks', function (Blueprint $table) {
            $table->date('schedule_date')->nullable()->after('due_date')->index();
            $table->time('schedule_time')->nullable()->after('schedule_date');
            $table->unsignedSmallInteger('duration_minutes')->nullable()->after('schedule_time');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropIndex(['schedule_date']);
            $table->dropColumn(['schedule_date', 'schedule_time', 'duration_minutes']);
        });
    }
};
