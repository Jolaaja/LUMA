<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;

trait BelongsToAuthenticatedUser
{
    public static function bootBelongsToAuthenticatedUser(): void
    {
        static::addGlobalScope('authenticated_user', function (Builder $query): void {
            if (Auth::check()) {
                $query->where($query->getModel()->qualifyColumn('user_id'), Auth::id());
            }
        });

        static::creating(function (Model $model): void {
            if (Auth::check()) {
                $model->setAttribute('user_id', Auth::id());
            }
        });
    }
}
