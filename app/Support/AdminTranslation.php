<?php

namespace App\Support;

class AdminTranslation
{
    public static function schema(array $schema): array
    {
        // Keep legacy schemas internally for revisions, but expose only the approved library.
        if (isset($schema['frontend_url'], $schema['sections'])) {
            $schema['sections'] = array_intersect_key($schema['sections'], array_flip([
                'hero', 'gallery', 'projects', 'project_detail', 'work_showcase', 'solutions', 'benefits', 'project_journey', 'project_builder', 'form', 'text', 'showcase_wall', 'device_story', 'case_spotlight',
            ]));
            foreach (['preview_columns', 'preview_badge', 'preview_badge_text', 'preview_note'] as $field) {
                unset($schema['sections']['hero']['fields'][$field]);
            }
        }
        foreach ($schema as $key => $value) {
            $schema[$key] = is_array($value) ? self::schema($value) : (is_string($value) ? __($value) : $value);
        }

        return $schema;
    }
}
