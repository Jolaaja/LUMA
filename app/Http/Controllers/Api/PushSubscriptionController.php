<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TaskReminderPushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class PushSubscriptionController extends Controller
{
    public function publicKey(): JsonResponse
    {
        $publicKey = config('services.webpush.vapid.public_key');

        if (! filled($publicKey)) {
            return response()->json(['message' => 'Web Push has not been configured on this server yet.'], 503);
        }

        return response()->json(['public_key' => $publicKey]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'endpoint' => ['required', 'string', 'url', 'max:4096', 'starts_with:https://'],
            'keys.p256dh' => ['required', 'string', 'max:255'],
            'keys.auth' => ['required', 'string', 'max:255'],
        ]);

        $endpoint = $validated['endpoint'];
        $host = strtolower((string) parse_url($endpoint, PHP_URL_HOST));
        $allowedDomains = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
        $isPushService = collect($allowedDomains)->contains(fn (string $domain): bool => $host === $domain || str_ends_with($host, '.'.$domain));

        if (! $isPushService) {
            return response()->json(['message' => 'This browser push service is not supported yet.'], 422);
        }

        DB::table('push_subscriptions')->updateOrInsert(
            ['endpoint_hash' => hash('sha256', $endpoint)],
            [
                'user_id' => $request->user()->id,
                'endpoint' => Crypt::encryptString($endpoint),
                'public_key' => Crypt::encryptString($validated['keys']['p256dh']),
                'auth_token' => Crypt::encryptString($validated['keys']['auth']),
                'content_encoding' => 'aes128gcm',
                'last_used_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        return response()->json(['enabled' => true]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'endpoint' => ['required', 'string', 'url', 'max:4096', 'starts_with:https://'],
        ]);

        DB::table('push_subscriptions')
            ->where('user_id', $request->user()->id)
            ->where('endpoint_hash', hash('sha256', $validated['endpoint']))
            ->delete();

        return response()->json(null, 204);
    }

    public function sendTest(Request $request, TaskReminderPushService $pushService): JsonResponse
    {
        $delivered = $pushService->sendTestNotification($request->user()->id);

        if ($delivered === 0) {
            return response()->json(['message' => 'No push notification reached this device. Check browser permission and VAPID configuration.'], 422);
        }

        return response()->json(['message' => 'A test notification was sent to '.$delivered.' device(s).']);
    }
}
