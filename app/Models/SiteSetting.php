<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    protected $fillable = ['key', 'locale', 'value'];

    protected function casts(): array
    {
        return ['value' => 'array'];
    }
}
