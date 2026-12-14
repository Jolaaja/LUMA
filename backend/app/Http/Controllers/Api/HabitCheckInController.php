<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Habit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HabitCheckInController extends Controller
{
    public function store(Request $request, Habit $habit): JsonResponse
    {
        $validated = $request->validate([
            'completed_on' => ['required', 'date'],
        ]);

        $checkIn = $habit->checkIns()->firstOrCreate(['completed_on' => $validated['completed_on']]);

        return response()->json($checkIn, $checkIn->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Habit $habit, string $date): JsonResponse
    {
        $habit->checkIns()->whereDate('completed_on', $date)->delete();

        return response()->json(null, 204);
    }
}
