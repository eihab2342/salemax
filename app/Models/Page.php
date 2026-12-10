<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Page extends Model
{
    protected $fillable = ['slug', 'locale', 'title', 'seo', 'published_at'];

    protected function casts(): array
    {
        return ['seo' => 'array', 'published_at' => 'datetime', 'published_snapshot' => 'array', 'version' => 'integer'];
    }

    public function sections(): HasMany
    {
        return $this->hasMany(Section::class)->orderBy('position')->orderBy('id');
    }
}
