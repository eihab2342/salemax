<?php

namespace App\Services;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class ContentSchema
{
    public function validate(array $data, array $fields): array
    {
        $rules = [];
        $this->rules($fields, 'value', $rules);

        return Validator::make(['value' => $data], $rules)->validate()['value'];
    }

    private function rules(array $fields, string $path, array &$rules): void
    {
        $rules[$path] = ['present', 'array:'.implode(',', array_keys($fields))];
        foreach ($fields as $key => $field) {
            $name = "$path.$key";
            $type = $field['type'];
            if ($type === 'list') {
                $rules[$name] = ['sometimes', 'array', 'max:'.($field['max'] ?? 100)];
                $this->rules($field['fields'], "$name.*", $rules);

                continue;
            }
            $rules[$name] = ['sometimes', 'nullable'];
            $rules[$name][] = match ($type) {
                'boolean' => 'boolean',
                default => 'string',
            };
            if ($type !== 'boolean') {
                $rules[$name][] = $type === 'textarea' ? 'max:50000' : 'max:2000';
            }
            if (in_array($type, ['url', 'image', 'page'], true)) {
                $rules[$name][] = static function ($attribute, $value, $fail) use ($type) {
                    $external = filter_var($value, FILTER_VALIDATE_URL) && in_array(strtolower(parse_url($value, PHP_URL_SCHEME) ?? ''), ['http', 'https'], true);
                    $relative = preg_match('~^/(?!/)[^\x00-\x20\\\\]*$~u', $value);
                    $anchor = $type === 'url' && preg_match('/^#[\pL\pN_-]+$/u', $value);
                    $contact = $type === 'url' && preg_match('/^(mailto:[^\s@]+@[^\s@]+|tel:\+?[0-9 ()-]+)$/', $value);
                    if (! $external && ! $relative && ! $anchor && ! $contact) {
                        $fail(__('الرابط غير صالح. استخدم رابط http/https أو مسارًا داخليًا.'));
                    }
                };
            }
            if ($type === 'email') {
                $rules[$name][] = 'email';
            }
            if ($type === 'color') {
                $rules[$name][] = 'regex:/^#[a-fA-F0-9]{6}$/';
            }
            if ($type === 'select') {
                $rules[$name][] = Rule::in($field['options']);
            }
        }
    }
}
