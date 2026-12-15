<?php

namespace App\Services;

use App\Models\Task;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\MessageSentReport;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;
use Throwable;

class TaskReminderPushService
{
    public function sendDueTaskReminders(): void
    {
        if (! $this->isConfigured()) {
            return;
        }

        Task::query()
            ->where('completed', false)
            ->whereNotNull('reminder_at')
            ->where('reminder_at', '<=', now())
            ->where('reminder_at', '>=', now()->subDay())
            ->chunkById(100, function (Collection $tasks): void {
                foreach ($tasks as $task) {
                    $this->sendReminderForTask($task);
                }
            });
    }

    public function sendTestNotification(int $userId): int
    {
        if (! $this->isConfigured()) {
            return 0;
        }

        $webPush = $this->makeWebPush();
        $subscriptions = DB::table('push_subscriptions')->where('user_id', $userId)->get();
        $delivered = 0;

        foreach ($subscriptions as $subscription) {
            $report = $this->sendToSubscription($webPush, $subscription, [
                'title' => 'LUMA',
                'body' => 'Push reminders are connected on this device.',
                'tag' => 'luma-push-test',
                'url' => '/',
            ]);

            if ($report?->isSuccess()) {
                $delivered++;
            }
        }

        return $delivered;
    }

    private function sendReminderForTask(Task $task): void
    {
        $subscriptions = DB::table('push_subscriptions')
            ->where('user_id', $task->user_id)
            ->whereNotIn('id', function ($query) use ($task): void {
                $query->select('push_subscription_id')
                    ->from('task_reminder_deliveries')
                    ->where('task_id', $task->id);
            })
            ->get();

        if ($subscriptions->isEmpty()) {
            return;
        }

        $webPush = $this->makeWebPush();

        foreach ($subscriptions as $subscription) {
            $report = $this->sendToSubscription($webPush, $subscription, [
                'title' => 'LUMA reminder',
                'body' => $task->title,
                'tag' => 'luma-task-'.$task->id,
                'url' => '/',
            ]);

            if ($report?->isSuccess()) {
                DB::table('task_reminder_deliveries')->insertOrIgnore([
                    'task_id' => $task->id,
                    'push_subscription_id' => $subscription->id,
                    'sent_at' => now(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    private function sendToSubscription(WebPush $webPush, object $subscription, array $payload): ?MessageSentReport
    {
        try {
            $report = $webPush->sendOneNotification(
                Subscription::create([
                    'endpoint' => Crypt::decryptString($subscription->endpoint),
                    'keys' => [
                        'p256dh' => Crypt::decryptString($subscription->public_key),
                        'auth' => Crypt::decryptString($subscription->auth_token),
                    ],
                    'contentEncoding' => $subscription->content_encoding,
                ]),
                json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES),
                ['TTL' => 3600, 'urgency' => 'high']
            );

            if ($report->isSubscriptionExpired()) {
                DB::table('push_subscriptions')->where('id', $subscription->id)->delete();
            } elseif ($report->isSuccess()) {
                DB::table('push_subscriptions')->where('id', $subscription->id)->update(['last_used_at' => now()]);
            } else {
                Log::warning('LUMA Web Push delivery failed.', [
                    'subscription_id' => $subscription->id,
                    'reason' => $report->getReason(),
                ]);
            }

            return $report;
        } catch (Throwable $exception) {
            Log::warning('LUMA Web Push could not send a notification.', [
                'subscription_id' => $subscription->id,
                'exception' => $exception->getMessage(),
            ]);

            return null;
        }
    }

    private function makeWebPush(): WebPush
    {
        $vapid = config('services.webpush.vapid');

        return new WebPush([
            'VAPID' => [
                'subject' => $vapid['subject'],
                'publicKey' => $vapid['public_key'],
                'privateKey' => $vapid['private_key'],
            ],
        ]);
    }

    private function isConfigured(): bool
    {
        $vapid = config('services.webpush.vapid');
        $configured = filled($vapid['public_key'] ?? null) && filled($vapid['private_key'] ?? null);

        if (! $configured) {
            Log::notice('LUMA Web Push is disabled because the VAPID keys are not configured.');
        }

        return $configured;
    }
}
