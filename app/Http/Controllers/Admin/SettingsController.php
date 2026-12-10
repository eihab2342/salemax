<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\SiteSetting;
use App\Services\ContentSchema;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SettingsController extends Controller
{
    public function index(string $locale)
    {
        abort_unless(in_array($locale, config('cms.locales'), true), 404);

        return response()->json(['data' => SiteSetting::where('locale', $locale)
            ->whereIn('key', array_keys(config('cms.settings')))->pluck('value', 'key')]);
    }

    public function update(Request $request, string $locale, string $key, ContentSchema $schema)
    {
        abort_unless(in_array($locale, config('cms.locales'), true) && config("cms.settings.$key"), 404);
        $request->validate(['value' => 'present|array']);
        $value = $schema->validate($request->input('value'), config("cms.settings.$key.fields"));
        $setting = DB::transaction(function () use ($locale, $key, $value) {
            $setting = SiteSetting::updateOrCreate(['locale' => $locale, 'key' => $key], ['value' => $value]);
            AuditLog::record('updated', $setting);

            return $setting;
        });

        return response()->json(['data' => $setting]);
    }
}
