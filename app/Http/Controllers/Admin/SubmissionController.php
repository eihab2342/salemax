<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\FormSubmission;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubmissionController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['status' => ['nullable', Rule::in(['new', 'in_progress', 'closed', 'spam'])], 'form_id' => 'nullable|integer']);

        return response()->json(['data' => FormSubmission::query()->with('form:id,title,slug,locale')
            ->when($request->query('status'), fn ($query, $status) => $query->where('status', $status))
            ->when($request->query('form_id'), fn ($query, $form) => $query->where('contact_form_id', $form))
            ->latest('id')->paginate(30)]);
    }

    public function update(Request $request, FormSubmission $submission)
    {
        $submission->update($request->validate([
            'status' => ['required', Rule::in(['new', 'in_progress', 'closed', 'spam'])],
            'notes' => 'nullable|string|max:10000',
        ]));
        AuditLog::record('updated', $submission);

        return response()->json(['data' => $submission]);
    }
}
