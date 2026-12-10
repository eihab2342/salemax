<?php

namespace App\Http\Controllers;

use App\Models\ContactForm;
use App\Models\FormSubmission;
use App\Notifications\SubmissionReceived;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class PublicFormController extends Controller
{
    public function show(string $locale, string $slug)
    {
        $form = $this->form($locale, $slug);

        return response()->json(['data' => $form->only(['slug', 'locale', 'title', 'fields', 'success_message', 'submit_label'])]);
    }

    public function store(Request $request, string $locale, string $slug)
    {
        $form = $this->form($locale, $slug);
        $extra = $request->validate(['data' => 'required|array', 'website' => 'nullable|string|max:0',
            'project_features' => 'sometimes|array|max:16', 'project_features.*' => 'required|string|max:100']);
        $rules = ['data' => 'required|array:'.implode(',', array_column($form->fields, 'name'))];
        foreach ($form->fields as $field) {
            $name = 'data.'.$field['name'];
            $rules[$name] = [$field['required'] ? 'required' : 'nullable'];
            if ($field['type'] === 'checkbox') {
                $rules[$name][] = $field['required'] ? 'accepted' : 'boolean';
            } else {
                $rules[$name][] = 'string';
                $rules[$name][] = $field['type'] === 'textarea' ? 'max:10000' : 'max:1000';
                if ($field['type'] === 'email') {
                    $rules[$name][] = 'email';
                }
                if ($field['type'] === 'date') {
                    $rules[$name][] = 'date_format:Y-m-d';
                }
                if ($field['type'] === 'select') {
                    $rules[$name][] = Rule::in($field['options'] ?? []);
                }
            }
        }
        $attributes = collect($form->fields)->mapWithKeys(fn ($field) => ['data.'.$field['name'] => $field['label']])->all();
        $data = Validator::make($request->all(), $rules, [], $attributes)->validate()['data'];
        $snapshot = $form->only(['slug', 'locale', 'title', 'fields']);
        $features = array_values(array_unique(array_map('trim', $extra['project_features'] ?? [])));
        if ($features) {
            // Preserve the configuration separately from the customer's editable message.
            $data['_project_configuration'] = implode("\n", $features);
            $snapshot['fields'][] = ['name' => '_project_configuration', 'label' => $locale === 'en' ? 'Project configuration' : 'تكوين المشروع', 'type' => 'textarea', 'required' => false];
        }
        $submission = FormSubmission::create(['contact_form_id' => $form->id, 'data' => $data,
            'form_snapshot' => $snapshot]);
        if ($form->notification_email) {
            try {
                Notification::route('mail', $form->notification_email)->notify(new SubmissionReceived($submission->id, $form->title));
            } catch (\Throwable $exception) {
                // The request remains safely stored even if mail/queue infrastructure is unavailable.
                report($exception);
            }
        }

        return response()->json(['message' => $form->success_message], 201);
    }

    private function form(string $locale, string $slug): ContactForm
    {
        abort_unless(in_array($locale, config('cms.locales'), true), 404);
        app()->setLocale($locale);

        return ContactForm::where('locale', $locale)->where('slug', $slug)->where('is_active', true)->firstOrFail();
    }
}
