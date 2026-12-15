<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Task::query()->orderBy('completed')->orderByRaw('due_date IS NULL')->orderBy('due_date')->orderByDesc('created_at')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $task = Task::create($this->validated($request));

        return response()->json($task, 201);
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        $validated = $this->validated($request);
        if (array_key_exists('reminder_at', $validated)) {
            $currentReminder = $task->reminder_at?->getTimestamp();
            $nextReminder = $validated['reminder_at'] === null
                ? null
                : strtotime($validated['reminder_at']);

            if ($currentReminder !== $nextReminder) {
                DB::table('task_reminder_deliveries')->where('task_id', $task->id)->delete();
            }
        }
        if (array_key_exists('completed', $validated)) {
            $task->completed_at = $validated['completed']
                ? ($task->completed ? $task->completed_at : now())
                : null;
        }
        $task->fill($validated)->save();

        return response()->json($task->fresh());
    }

    public function destroy(Task $task): JsonResponse
    {
        $task->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'due_date' => ['nullable', 'date'],
            'schedule_date' => ['nullable', 'date', 'required_with:schedule_time'],
            'schedule_time' => ['nullable', 'date_format:H:i'],
            'reminder_at' => ['nullable', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:15', 'max:720'],
            'priority' => ['required', 'in:low,medium,high'],
            'completed' => ['sometimes', 'boolean'],
        ]);
    }
}
