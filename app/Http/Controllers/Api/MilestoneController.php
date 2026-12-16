<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Goal;
use App\Models\Milestone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MilestoneController extends Controller
{
    public function store(Request $request, Goal $goal): JsonResponse
    {
        $validated = $request->validate(['title' => ['required', 'string', 'max:140']]);

        return response()->json($goal->milestones()->create($validated + ['completed' => false]), 201);
    }

    public function update(Request $request, Goal $goal, Milestone $milestone): JsonResponse
    {
        $milestone = $goal->milestones()->findOrFail($milestone->id);
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'completed' => ['required', 'boolean'],
        ]);
        $milestone->update($validated);

        return response()->json($milestone->fresh());
    }

    public function destroy(Goal $goal, Milestone $milestone): JsonResponse
    {
        $goal->milestones()->findOrFail($milestone->id)->delete();

        return response()->json(null, 204);
    }
}
