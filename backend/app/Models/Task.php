<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    protected $fillable = ['title', 'description', 'due_date', 'priority', 'completed'];

    protected function casts(): array
    {
        return ['due_date' => 'date:Y-m-d', 'completed' => 'boolean'];
    }
}
