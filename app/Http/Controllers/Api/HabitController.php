<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Habit;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HabitController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): JsonResponse
    {
        $habits = Habit::query()
            ->with(['checkIns' => fn (Builder $query) => $query->whereDate('completed_on', '>=', now()->subDays(365)->toDateString())])
            ->orderBy('created_at')
            ->get();

        return response()->json($habits);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request): JsonResponse
    {
        $habit = Habit::create($this->validated($request));

        return response()->json($habit->load('checkIns'), 201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Habit $habit): JsonResponse
    {
        $habit->update($this->validated($request));

        return response()->json($habit->fresh()->load('checkIns'));
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Habit $habit): JsonResponse
    {
        $habit->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'target_per_week' => ['required', 'integer', 'min:1', 'max:7'],
        ]);
    }
}
