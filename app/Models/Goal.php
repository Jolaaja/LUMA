<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Goal extends Model
{
    use BelongsToAuthenticatedUser;

    protected $fillable = ['title', 'description', 'category', 'start_date', 'deadline', 'status'];

    protected function casts(): array
    {
        return ['start_date' => 'date:Y-m-d', 'deadline' => 'date:Y-m-d'];
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(Milestone::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}
