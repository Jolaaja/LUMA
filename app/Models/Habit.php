<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Habit extends Model
{
    use BelongsToAuthenticatedUser;

    protected $fillable = ['title', 'description', 'target_per_week'];

    protected function casts(): array
    {
        return ['target_per_week' => 'integer'];
    }

    public function checkIns(): HasMany
    {
        return $this->hasMany(HabitCheckIn::class);
    }
}
