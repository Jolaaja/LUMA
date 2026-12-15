<?php

use App\Services\TaskReminderPushService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call(function (): void {
    app(TaskReminderPushService::class)->sendDueTaskReminders();
})->everyMinute()->name('send-due-task-push-reminders')->withoutOverlapping();
