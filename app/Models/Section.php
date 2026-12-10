<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Section extends Model
{
    protected $fillable = ['type', 'name', 'position', 'is_visible', 'content', 'settings'];

    protected function casts(): array
    {
        return ['content' => 'array', 'settings' => 'array', 'is_visible' => 'boolean'];
    }

    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class);
    }
}
