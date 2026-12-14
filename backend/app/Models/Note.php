<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Note extends Model
{
    protected $fillable = ['title', 'content', 'category', 'tags', 'pinned', 'favorite', 'archived'];

    protected function casts(): array
    {
        return ['tags' => 'array', 'pinned' => 'boolean', 'favorite' => 'boolean', 'archived' => 'boolean'];
    }
}
