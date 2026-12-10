<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\ContactForm;
use App\Models\FormSubmission;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class FormController extends Controller
{
    public function index()
    {
        return response()->json(['data' => ContactForm::orderBy('id')->get()]);
    }

    public function store(Request $request)
    {
        $form = ContactForm::create($this->validated($request));
        AuditLog::record('created', $form);

        return response()->json(['data' => $form], 201);
    }

    public function update(Request $request, ContactForm $form)
    {
        $form->update($this->validated($request, $form));
        AuditLog::record('updated', $form);

        return response()->json(['data' => $form]);
    }

    public function destroy(ContactForm $form)
    {
        abort_if(FormSubmission::where('contact_form_id', $form->id)->exists(), 422, __('النموذج له طلبات محفوظة. عطّله بدل حذفه.'));
        AuditLog::record('deleted', $form);
        $form->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?ContactForm $form = null): array
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'locale' => ['required', Rule::in(config('cms.locales'))],
            'slug' => ['required', 'max:100', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('contact_forms')->where('locale', $request->input('locale'))->ignore($form?->id)],
            'success_message' => 'required|string|max:2000', 'is_active' => 'required|boolean',
            'submit_label' => 'sometimes|required|string|max:100',
            'notification_email' => 'nullable|email|max:255',
            'fields' => 'required|array|min:1|max:30',
            'fields.*' => 'array:name,label,type,required,options',
            'fields.*.name' => ['required', 'string', 'distinct:strict', 'regex:/^[a-z][a-z0-9_]*$/', 'max:50', Rule::notIn(['website', '_token', 'constructor', 'prototype', '__proto__'])],
            'fields.*.label' => 'required|string|max:255',
            'fields.*.type' => ['required', Rule::in(['text', 'textarea', 'email', 'tel', 'select', 'checkbox', 'date'])],
            'fields.*.required' => 'required|boolean',
            'fields.*.options' => 'sometimes|array|max:50',
            'fields.*.options.*' => 'required|string|max:255',
        ]);
        foreach ($data['fields'] as $index => $field) {
            if ($field['type'] === 'select' && empty($field['options'])) {
                throw ValidationException::withMessages(["fields.$index.options" => __('أضف اختيارًا واحدًا على الأقل للقائمة.')]);
            }
        }

        return $data;
    }
}
