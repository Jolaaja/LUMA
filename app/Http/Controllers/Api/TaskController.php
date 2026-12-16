<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Services\TaskRecurrenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TaskController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Task::query()->with(['subtasks', 'goal'])->orderBy('completed')->orderByRaw('due_date IS NULL')->orderBy('due_date')->orderByDesc('created_at')->get());
    }

    public function store(Request $request, TaskRecurrenceService $recurrence): JsonResponse
    {
        $validated = $this->validated($request);
        $frequency = $validated['recurrence_frequency'] ?? null;
        $timezone = $validated['recurrence_timezone'] ?? null;
        unset($validated['recurrence_frequency'], $validated['recurrence_timezone']);
        $task = Task::create($validated);
        $recurrence->initialize($task, $frequency, $timezone);
        $task->save();

        return response()->json($task->fresh()->load(['subtasks', 'goal']), 201);
    }

    public function update(Request $request, Task $task, TaskRecurrenceService $recurrence): JsonResponse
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
        $frequencyProvided = array_key_exists('recurrence_frequency', $validated);
        $frequency = $validated['recurrence_frequency'] ?? null;
        $timezone = $validated['recurrence_timezone'] ?? $task->recurrence_timezone;
        unset($validated['recurrence_frequency'], $validated['recurrence_timezone']);

        if ($frequencyProvided && $frequency !== $task->recurrence_frequency) {
            // Anchor a newly configured series to dates submitted in this edit.
            $task->fill(array_intersect_key($validated, array_flip(['schedule_date', 'due_date'])));
            $recurrence->initialize($task, $frequency, $timezone);
            $validated += $task->only([
                'recurrence_series_id', 'recurrence_frequency', 'recurrence_anchor_date',
                'recurrence_due_anchor_date', 'recurrence_timezone', 'recurrence_occurrence',
            ]);
        }

        $updated = $recurrence->complete($task, $validated);

        return response()->json($updated->load(['subtasks', 'goal']));
    }

    public function moveSchedule(Request $request, Task $task): JsonResponse
    {
        $validated = $request->validate([
            'schedule_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $task->update($validated);

        return response()->json($task->fresh());
    }

    public function destroy(Task $task): JsonResponse
    {
        $task->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:5000'],
            'due_date' => ['nullable', 'date'],
            'schedule_date' => ['nullable', 'date', 'required_with:schedule_time'],
            'schedule_time' => ['nullable', 'date_format:H:i'],
            'reminder_at' => ['nullable', 'date'],
            'duration_minutes' => ['nullable', 'integer', 'min:15', 'max:720'],
            'priority' => ['required', 'in:low,medium,high'],
            'completed' => ['sometimes', 'boolean'],
            'parent_task_id' => [
                'sometimes', 'nullable',
                Rule::exists('tasks', 'id')->where('user_id', Auth::id()),
            ],
            'goal_id' => [
                'sometimes', 'nullable',
                Rule::exists('goals', 'id')->where('user_id', Auth::id()),
            ],
            'recurrence_frequency' => ['sometimes', 'nullable', Rule::in(['daily', 'weekly', 'monthly'])],
            'recurrence_timezone' => ['nullable', 'timezone'],
        ]);

        $parentId = $validated['parent_task_id'] ?? null;
        $currentTask = $request->route('task');
        $currentId = $currentTask instanceof Task ? $currentTask->id : null;
        if ($parentId !== null) {
            $parent = Task::query()->findOrFail($parentId);
            $parentOfParent = DB::table('tasks')->where('id', $parentId)->where('user_id', Auth::id())->value('parent_task_id');
            $isTopLevel = $parentOfParent === null;
            if (! $isTopLevel || $parent->id === $currentId || ($currentId !== null && Task::query()->where('parent_task_id', $currentId)->exists())) {
                throw ValidationException::withMessages(['parent_task_id' => 'Subtasks can only be one level deep.']);
            }
        }

        $effectiveParentId = array_key_exists('parent_task_id', $validated)
            ? $validated['parent_task_id']
            : ($currentTask instanceof Task ? $currentTask->parent_task_id : null);
        if (($validated['recurrence_frequency'] ?? null) !== null && $effectiveParentId !== null) {
            throw ValidationException::withMessages(['recurrence_frequency' => 'Subtasks cannot repeat.']);
        }

        return $validated;
    }
}
