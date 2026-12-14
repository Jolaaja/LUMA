<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Budget extends Model
{
    use BelongsToAuthenticatedUser;

    protected $fillable = ['category', 'period', 'amount'];

    protected function casts(): array
    {
        return ['period' => 'date:Y-m-d', 'amount' => 'decimal:2'];
    }
}
