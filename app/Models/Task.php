<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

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
        ];
    }
}
