<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class MediaController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['kind' => ['nullable', Rule::in(['image', 'video', 'document'])]]);

        return response()->json(['data' => Media::query()
            ->when($request->query('kind'), function ($query, $kind) {
                $kind === 'document' ? $query->where('mime_type', 'application/pdf') : $query->where('mime_type', 'like', $kind.'/%');
            })->latest('id')->paginate(40)]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'file' => 'required|file|mimes:jpg,jpeg,png,webp,gif,ico,pdf,mp4,webm|max:20480',
            'alt' => 'nullable|string|max:255',
        ]);
        $file = $request->file('file');
        $path = $file->store('media', 'public');
        abort_unless($path, 500, __('تعذر تخزين الملف.'));
        try {
            $media = DB::transaction(function () use ($path, $file, $data, $request) {
                $media = Media::create(['path' => $path, 'original_name' => $file->getClientOriginalName(),
                    'mime_type' => $file->getMimeType(), 'size' => $file->getSize(),
                    'alt' => $data['alt'] ?? '', 'user_id' => $request->user()->id]);
                AuditLog::record('uploaded', $media);

                return $media;
            });
        } catch (\Throwable $exception) {
            Storage::disk('public')->delete($path);
            throw $exception;
        }

        return response()->json(['data' => $media], 201);
    }

    public function update(Request $request, Media $media)
    {
        $media->update($request->validate(['alt' => 'present|nullable|string|max:255']));
        AuditLog::record('updated', $media);

        return response()->json(['data' => $media]);
    }

    public function destroy(Media $media)
    {
        // Preserve media referenced by drafts, live pages, settings or restorable revisions.
        foreach (['sections' => ['content'], 'pages' => ['seo', 'published_snapshot'], 'site_settings' => ['value'], 'page_revisions' => ['snapshot']] as $table => $columns) {
            foreach ($columns as $column) {
                abort_if(DB::table($table)->where($column, 'like', '%'.basename($media->path).'%')->exists(), 422, __('الملف مستخدم في محتوى أو إصدار محفوظ.'));
            }
        }
        abort_unless(Storage::disk('public')->delete($media->path), 500, __('تعذر حذف الملف.'));
        AuditLog::record('deleted', $media, ['path' => $media->path]);
        $media->delete();

        return response()->noContent();
    }
}
