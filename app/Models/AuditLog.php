<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['details' => 'array'];
    }

    public static function record(string $action, Model $subject, array $details = []): void
    {
        self::create(['user_id' => auth()->id(), 'action' => $action,
            'subject_type' => $subject->getTable(), 'subject_id' => $subject->getKey(), 'details' => $details]);
    }
}
