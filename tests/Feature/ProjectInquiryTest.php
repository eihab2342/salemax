<?php

namespace Tests\Feature;

use App\Models\ContactForm;
use App\Models\FormSubmission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectInquiryTest extends TestCase
{
    use RefreshDatabase;

    public function test_project_configuration_is_stored_separately_from_the_editable_message_and_visible_to_admin(): void
    {
        foreach (['ar', 'en'] as $locale) {
            ContactForm::create(['title' => 'Contact', 'slug' => 'contact', 'locale' => $locale, 'success_message' => 'Received', 'is_active' => true,
                'fields' => [['name' => 'message', 'label' => 'Message', 'type' => 'textarea', 'required' => true]],
            ]);
            $this->postJson('/api/v1/forms/'.$locale.'/contact/submissions', [
                'data' => ['message' => 'My own additional notes'], 'project_features' => ['Bookings', 'CRM', 'Bookings'],
            ])->assertCreated();
            $submission = FormSubmission::latest('id')->firstOrFail();
            $this->assertSame('My own additional notes', $submission->data['message']);
            $this->assertSame("Bookings\nCRM", $submission->data['_project_configuration']);
            $this->assertSame('_project_configuration', $submission->form_snapshot['fields'][1]['name']);
            $this->assertCount(1, ContactForm::where('locale', $locale)->firstOrFail()->fields);
        }
        $admin = User::factory()->create();
        $admin->forceFill(['role' => 'admin'])->save();
        $this->actingAs($admin)->getJson('/admin/api/submissions')->assertOk()
            ->assertJsonPath('data.data.0.data._project_configuration', "Bookings\nCRM")
            ->assertJsonPath('data.data.0.form_snapshot.fields.1.label', 'Project configuration');
    }

    public function test_invalid_configuration_is_rejected_without_saving_a_request(): void
    {
        ContactForm::create(['title' => 'Contact', 'slug' => 'contact', 'locale' => 'en', 'success_message' => 'Received', 'is_active' => true,
            'fields' => [['name' => 'message', 'label' => 'Message', 'type' => 'textarea', 'required' => true]],
        ]);
        foreach ([array_fill(0, 17, 'Feature'), [str_repeat('x', 101)], [['unexpected' => 'object']]] as $features) {
            $this->postJson('/api/v1/forms/en/contact/submissions', ['data' => ['message' => 'Notes'], 'project_features' => $features])->assertUnprocessable();
        }
        $this->assertDatabaseCount('form_submissions', 0);
        $this->postJson('/api/v1/forms/en/contact/submissions', ['data' => ['message' => 'Ordinary request']])->assertCreated();
        $this->assertArrayNotHasKey('_project_configuration', FormSubmission::firstOrFail()->data);
    }
}
