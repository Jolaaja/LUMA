<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use BelongsToAuthenticatedUser;

    protected $fillable = [
        'title',
        'description',
        'due_date',
        'schedule_date',
        'schedule_time',
        'reminder_at',
        'duration_minutes',
        'completed_at',
        'priority',
        'completed',
        'parent_task_id',
        'goal_id',
        'recurrence_series_id',
        'recurrence_frequency',
        'recurrence_anchor_date',
        'recurrence_due_anchor_date',
        'recurrence_timezone',
        'recurrence_occurrence',
    ];

    protected function casts(): array
    {
        return [
            'due_date' => 'date:Y-m-d',
            'schedule_date' => 'date:Y-m-d',
            'duration_minutes' => 'integer',
            'completed_at' => 'datetime',
            'reminder_at' => 'datetime',
            'completed' => 'boolean',
            'recurrence_anchor_date' => 'date:Y-m-d',
            'recurrence_due_anchor_date' => 'date:Y-m-d',
            'recurrence_occurrence' => 'integer',
        ];
    }

    public function parentTask(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_task_id');
    }

    public function subtasks(): HasMany
    {
        return $this->hasMany(self::class, 'parent_task_id');
    }

    public function goal(): BelongsTo
    {
        return $this->belongsTo(Goal::class);
    }
}
