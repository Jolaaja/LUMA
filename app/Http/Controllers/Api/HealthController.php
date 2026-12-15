<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::connection()->select('SELECT 1');
            $databaseHealthy = true;
        } catch (Throwable) {
            $databaseHealthy = false;
        }

        try {
            $lastSchedulerRun = Cache::get('luma.scheduler_last_success_at');
            $schedulerHealthy = is_int($lastSchedulerRun)
                && now()->timestamp - $lastSchedulerRun <= 180
                && now()->timestamp - $lastSchedulerRun >= -60;
        } catch (Throwable) {
            $schedulerHealthy = false;
        }

        $healthy = $databaseHealthy && $schedulerHealthy;

        return response()->json([
            'status' => $healthy ? 'ok' : 'degraded',
            'checks' => [
                'database' => $databaseHealthy ? 'ok' : 'unavailable',
                'scheduler' => $schedulerHealthy ? 'ok' : 'stale',
            ],
        ], $healthy ? 200 : 503)->header('Cache-Control', 'no-store');
    }
}
