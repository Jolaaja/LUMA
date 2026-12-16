<?php

namespace App\Services;

use App\Models\Task;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class TaskRecurrenceService
{
    public function initialize(Task $task, ?string $frequency, ?string $timezone): void
    {
        if ($frequency === null) {
            $task->forceFill([
                'recurrence_series_id' => null,
                'recurrence_frequency' => null,
                'recurrence_anchor_date' => null,
                'recurrence_due_anchor_date' => null,
                'recurrence_timezone' => null,
                'recurrence_occurrence' => null,
            ]);

            return;
        }

        $timezone ??= 'UTC';
        $anchor = $task->schedule_date?->format('Y-m-d')
            ?? $task->due_date?->format('Y-m-d')
            ?? now($timezone)->toDateString();

        $task->forceFill([
            'recurrence_series_id' => (string) str()->uuid(),
            'recurrence_frequency' => $frequency,
            'recurrence_anchor_date' => $anchor,
            'recurrence_due_anchor_date' => $task->due_date?->format('Y-m-d'),
            'recurrence_timezone' => $timezone,
            'recurrence_occurrence' => 0,
        ]);
    }

    public function createNext(Task $task): ?Task
    {
        if (! $task->recurrence_series_id || ! $task->recurrence_frequency || ! $task->recurrence_anchor_date) {
            return null;
        }

        $timezone = $task->recurrence_timezone ?: 'UTC';
        $today = now($timezone)->toImmutable()->startOfDay();
        $anchor = CarbonImmutable::createFromFormat('!Y-m-d', substr((string) $task->getRawOriginal('recurrence_anchor_date'), 0, 10), $timezone);
        $occurrence = (int) $task->recurrence_occurrence + 1;
        $scheduled = $this->occurrenceDate($anchor, $task->recurrence_frequency, $occurrence);

        while ($scheduled->lessThanOrEqualTo($today)) {
            $occurrence++;
            $scheduled = $this->occurrenceDate($anchor, $task->recurrence_frequency, $occurrence);
        }

        if (Task::query()
            ->where('recurrence_series_id', $task->recurrence_series_id)
            ->where('recurrence_occurrence', $occurrence)
            ->exists()) {
            return null;
        }

        $dueDate = $task->recurrence_due_anchor_date
            ? $this->occurrenceDate(
                CarbonImmutable::createFromFormat('!Y-m-d', substr((string) $task->getRawOriginal('recurrence_due_anchor_date'), 0, 10), $timezone),
                $task->recurrence_frequency,
                $occurrence,
            )->toDateString()
            : null;

        return Task::query()->create([
            'title' => $task->title,
            'description' => $task->description,
            'due_date' => $dueDate,
            'schedule_date' => $task->schedule_date !== null || $task->due_date === null ? $scheduled->toDateString() : null,
            'schedule_time' => $task->schedule_time,
            'duration_minutes' => $task->duration_minutes,
            'priority' => $task->priority,
            'goal_id' => $task->goal_id,
            'recurrence_series_id' => $task->recurrence_series_id,
            'recurrence_frequency' => $task->recurrence_frequency,
            'recurrence_anchor_date' => $task->recurrence_anchor_date,
            'recurrence_due_anchor_date' => $task->recurrence_due_anchor_date,
            'recurrence_timezone' => $timezone,
            'recurrence_occurrence' => $occurrence,
            'completed' => false,
        ]);
    }

    public function complete(Task $task, array $attributes): Task
    {
        return DB::transaction(function () use ($task, $attributes): Task {
            $lockedTask = Task::query()->lockForUpdate()->findOrFail($task->id);
            $wasCompleted = $lockedTask->completed;
            $nextCompleted = (bool) ($attributes['completed'] ?? $lockedTask->completed);

            if (array_key_exists('completed', $attributes)) {
                $attributes['completed_at'] = $nextCompleted
                    ? ($wasCompleted ? $lockedTask->completed_at : now())
                    : null;
            }

            $lockedTask->fill($attributes)->save();

            $nextOccurrence = null;
            if (! $wasCompleted && $nextCompleted) {
                $nextOccurrence = $this->createNext($lockedTask);
            }

            $freshTask = $lockedTask->fresh();
            $freshTask->setAttribute('next_occurrence', $nextOccurrence);

            return $freshTask;
        });
    }

    private function occurrenceDate(CarbonImmutable $anchor, string $frequency, int $occurrence): CarbonImmutable
    {
        return match ($frequency) {
            'daily' => $anchor->addDays($occurrence),
            'weekly' => $anchor->addWeeks($occurrence),
            'monthly' => $anchor->startOfMonth()->addMonthsNoOverflow($occurrence)->day(min(
                $anchor->day,
                $anchor->startOfMonth()->addMonthsNoOverflow($occurrence)->daysInMonth,
            )),
            default => throw new \InvalidArgumentException('Unsupported recurrence frequency.'),
        };
    }
}
