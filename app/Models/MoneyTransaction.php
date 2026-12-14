<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MoneyTransaction extends Model
{
    use BelongsToAuthenticatedUser;

    protected $fillable = ['type', 'amount', 'category', 'description', 'transaction_date'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'transaction_date' => 'date:Y-m-d'];
    }
}
