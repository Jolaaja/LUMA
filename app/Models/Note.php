<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Note extends Model
{
    use BelongsToAuthenticatedUser;

    protected $attributes = ['content_format' => 'plain'];

    protected $fillable = ['title', 'content', 'content_format', 'category', 'tags', 'pinned', 'favorite', 'archived'];

    protected function casts(): array
    {
        return ['tags' => 'array', 'pinned' => 'boolean', 'favorite' => 'boolean', 'archived' => 'boolean'];
    }
}
