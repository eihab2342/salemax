<?php

namespace Tests\Feature;

use App\Models\ContactForm;
use App\Models\FormSubmission;
use App\Models\Media;
use App\Models\Page;
use App\Models\PageRevision;
use App\Models\User;
use App\Notifications\SubmissionReceived;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CmsManagementTest extends TestCase
{
    use RefreshDatabase;

    private function admin(string $role = 'admin'): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => $role])->save();
        $this->actingAs($user);

        return $user;
    }

    private function page(): array
    {
        return $this->postJson('/admin/api/pages', ['title' => 'Home', 'slug' => 'home', 'locale' => 'ar'])
            ->assertCreated()->json('data');
    }

    private function document(array $page, string $title = 'First version'): array
    {
        return ['title' => $title, 'slug' => $page['slug'], 'locale' => $page['locale'], 'version' => $page['version'],
            'seo' => ['title' => $title], 'sections' => [
                ['type' => 'hero', 'name' => 'Hero', 'position' => 0, 'is_visible' => true,
                    'content' => ['title' => $title, 'buttons' => [['label' => 'Demo', 'url' => '/demo']]], 'settings' => []],
                ['type' => 'faq', 'name' => 'FAQ', 'position' => 1, 'is_visible' => false,
                    'content' => ['items' => [['question' => 'Q', 'answer' => 'A']]], 'settings' => []],
            ]];
    }

    public function test_authentication_and_role_boundaries(): void
    {
        $this->get('/admin')->assertRedirect('/admin/login');
        $this->getJson('/admin/api/pages')->assertUnauthorized();
        $viewer = $this->admin('viewer');
        $this->getJson('/admin/api/pages')->assertOk();
        $this->postJson('/admin/api/pages', [])->assertForbidden();
        $this->getJson('/admin/api/users')->assertForbidden();
        $viewer->forceFill(['is_active' => false])->save();
        $this->getJson('/admin/api/pages')->assertForbidden();
    }

    public function test_login_logout_and_disabled_accounts(): void
    {
        $user = User::factory()->create(['password' => 'ExampleSecret123']);
        $user->forceFill(['role' => 'admin'])->save();
        $this->post('/admin/login', ['email' => $user->email, 'password' => 'incorrect'])->assertSessionHasErrors('email');
        $this->post('/admin/login', ['email' => $user->email, 'password' => 'ExampleSecret123'])->assertRedirect('/admin');
        $this->assertAuthenticatedAs($user);
        $this->post('/admin/logout')->assertRedirect('/admin/login');
        $this->assertGuest();
        $user->forceFill(['is_active' => false])->save();
        $this->post('/admin/login', ['email' => $user->email, 'password' => 'ExampleSecret123'])->assertSessionHasErrors('email');
    }

    public function test_login_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/admin/login', ['email' => 'nobody@example.com', 'password' => 'wrong'])->assertUnprocessable();
        }
        $this->postJson('/admin/login', ['email' => 'nobody@example.com', 'password' => 'wrong'])->assertTooManyRequests();
    }

    public function test_editor_cannot_manage_users_but_can_edit_content(): void
    {
        $this->admin('editor');
        $this->page();
        $this->postJson('/admin/api/users', [])->assertForbidden();
        $this->getJson('/admin/api/audit')->assertForbidden();
    }

    public function test_page_lifecycle_keeps_live_content_separate_from_draft(): void
    {
        $this->admin();
        $page = $this->page();
        $id = $page['id'];
        $page = $this->putJson("/admin/api/pages/$id", $this->document($page))->assertOk()->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertNotFound();
        $this->getJson("/admin/api/pages/$id/preview")->assertOk()->assertJsonPath('data.title', 'First version')->assertJsonCount(1, 'data.sections');
        $page = $this->postJson("/admin/api/pages/$id/publish", ['version' => $page['version']])->assertOk()->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertOk()->assertJsonPath('data.title', 'First version');
        $page = $this->putJson("/admin/api/pages/$id", $this->document($page, 'Draft version'))->assertOk()->json('data');
        $this->postJson("/admin/api/pages/$id/publish", ['version' => $page['version'], 'published_at' => now()->addDay()->toIso8601String()])->assertUnprocessable();
        $this->getJson('/api/v1/pages/ar/home')->assertJsonPath('data.title', 'First version');
        $this->getJson('/api/v1/pages/ar')->assertJsonPath('data.0.title', 'First version');
        $this->getJson("/admin/api/pages/$id/preview")->assertJsonPath('data.title', 'Draft version');
        $this->deleteJson("/admin/api/pages/$id", ['version' => $page['version']])->assertUnprocessable();
        $page = $this->postJson("/admin/api/pages/$id/unpublish", ['version' => $page['version']])->assertOk()->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertNotFound();
        $this->deleteJson("/admin/api/pages/$id", ['version' => $page['version']])->assertNoContent();
        $this->assertDatabaseCount('page_revisions', 0);
        $this->assertDatabaseHas('audit_logs', ['action' => 'deleted', 'subject_type' => 'pages']);
    }

    public function test_invalid_content_and_stale_versions_do_not_overwrite_page(): void
    {
        $this->admin();
        $page = $this->page();
        $id = $page['id'];
        $invalid = $this->document($page);
        $invalid['sections'][0]['content']['buttons'][0]['url'] = 'javascript:alert(1)';
        $this->putJson("/admin/api/pages/$id", $invalid)->assertUnprocessable();
        $invalid['sections'][0]['content']['buttons'][0]['url'] = '/\\evil.example';
        $this->putJson("/admin/api/pages/$id", $invalid)->assertUnprocessable();
        $invalid['sections'][0]['type'] = 'unknown';
        $this->putJson("/admin/api/pages/$id", $invalid)->assertUnprocessable();
        $this->putJson("/admin/api/pages/$id", $this->document($page))->assertOk();
        $this->putJson("/admin/api/pages/$id", $this->document($page, 'Lost edit'))->assertConflict();
        $this->assertDatabaseHas('pages', ['id' => $id, 'title' => 'First version']);
    }

    public function test_revision_restores_draft_without_changing_live_content(): void
    {
        $this->admin();
        $page = $this->page();
        $id = $page['id'];
        $page = $this->putJson("/admin/api/pages/$id", $this->document($page, 'Original'))->json('data');
        $page = $this->postJson("/admin/api/pages/$id/publish", ['version' => $page['version']])->json('data');
        $revision = PageRevision::where('action', 'published')->firstOrFail();
        $page = $this->putJson("/admin/api/pages/$id", $this->document($page, 'Replacement'))->json('data');
        $page = $this->postJson("/admin/api/pages/$id/publish", ['version' => $page['version']])->json('data');
        $this->postJson("/admin/api/pages/$id/revisions/{$revision->id}/restore", ['version' => $page['version']])
            ->assertOk()->assertJsonPath('data.title', 'Original');
        $this->getJson('/api/v1/pages/ar/home')->assertJsonPath('data.title', 'Replacement');
    }

    public function test_scheduled_publication_and_unique_locale_slugs(): void
    {
        $this->admin();
        $page = $this->page();
        $this->postJson('/admin/api/pages', ['title' => 'Duplicate', 'slug' => 'home', 'locale' => 'ar'])->assertUnprocessable();
        $this->postJson('/admin/api/pages', ['title' => 'English', 'slug' => 'home', 'locale' => 'en'])->assertCreated();
        $this->postJson("/admin/api/pages/{$page['id']}/publish", ['version' => $page['version'], 'published_at' => now()->addHour()->toIso8601String()])->assertOk();
        $this->getJson('/api/v1/pages/ar/home')->assertNotFound();
        $this->travel(2)->hours();
        $this->getJson('/api/v1/pages/ar/home')->assertOk();
    }

    public function test_settings_validate_nested_navigation_and_hide_private_values(): void
    {
        $this->admin();
        $value = ['items' => [['label' => 'Services', 'url' => '/features', 'children' => [['label' => 'CRM', 'url' => '/crm']]]]];
        $this->putJson('/admin/api/settings/ar/navigation', ['value' => $value])->assertOk();
        $this->getJson('/api/v1/settings/ar')->assertJsonPath('data.navigation.items.0.children.0.url', '/crm');
        $value['items'][0]['children'][0]['url'] = '//evil.example';
        $this->putJson('/admin/api/settings/ar/navigation', ['value' => $value])->assertUnprocessable();
        $this->putJson('/admin/api/settings/ar/theme', ['value' => ['primary_color' => 'url(evil)']])->assertUnprocessable();
        $this->putJson('/admin/api/settings/ar/mail_password', ['value' => []])->assertNotFound();
    }

    public function test_forms_submissions_validation_and_history(): void
    {
        $this->admin();
        $form = $this->postJson('/admin/api/forms', [
            'title' => 'Demo', 'slug' => 'demo', 'locale' => 'ar', 'success_message' => 'Received', 'is_active' => true,
            'fields' => [
                ['name' => 'email', 'label' => 'Email', 'type' => 'email', 'required' => true],
                ['name' => 'plan', 'label' => 'Plan', 'type' => 'select', 'required' => true, 'options' => ['Basic', 'Pro']],
            ],
        ])->assertCreated()->json('data');
        $this->getJson('/api/v1/forms/ar/demo')->assertOk();
        $this->postJson('/api/v1/forms/ar/demo/submissions', ['data' => ['email' => 'bad', 'plan' => 'Invalid']])->assertUnprocessable();
        $this->postJson('/api/v1/forms/ar/demo/submissions', ['data' => ['email' => 'person@example.com', 'plan' => 'Pro', 'extra' => 'x']])->assertUnprocessable();
        $this->postJson('/api/v1/forms/ar/demo/submissions', ['data' => ['email' => 'person@example.com', 'plan' => 'Pro']])
            ->assertCreated()->assertJsonPath('message', 'Received');
        $submission = FormSubmission::firstOrFail();
        $this->putJson('/admin/api/submissions/'.$submission->id, ['status' => 'in_progress', 'notes' => 'Called'])->assertOk();
        $this->deleteJson('/admin/api/forms/'.$form['id'])->assertUnprocessable();
        ContactForm::find($form['id'])->update(['title' => 'New title', 'fields' => [], 'is_active' => false]);
        $this->getJson('/admin/api/submissions')->assertJsonPath('data.data.0.form_snapshot.title', 'Demo');
        $this->getJson('/api/v1/forms/ar/demo')->assertNotFound();
    }

    public function test_spam_honeypot_and_public_submission_rate_limit(): void
    {
        ContactForm::create(['title' => 'Contact', 'slug' => 'contact', 'locale' => 'ar', 'success_message' => 'OK', 'is_active' => true,
            'fields' => [['name' => 'name', 'label' => 'Name', 'type' => 'text', 'required' => true]]]);
        $this->postJson('/api/v1/forms/ar/contact/submissions', ['data' => ['name' => 'Bot'], 'website' => 'spam'])->assertUnprocessable();
        for ($attempt = 0; $attempt < 4; $attempt++) {
            $this->postJson('/api/v1/forms/ar/contact/submissions', ['data' => ['name' => 'Person']])->assertCreated();
        }
        $this->postJson('/api/v1/forms/ar/contact/submissions', ['data' => ['name' => 'Person']])->assertTooManyRequests();
    }

    public function test_media_upload_and_reference_protection(): void
    {
        $this->admin();
        Storage::fake('public');
        $media = $this->postJson('/admin/api/media', ['file' => UploadedFile::fake()->image('screen.png'), 'alt' => 'Screen'])->assertCreated()->json('data');
        Storage::disk('public')->assertExists($media['path']);
        $this->postJson('/admin/api/media', ['file' => UploadedFile::fake()->create('script.svg', 2, 'image/svg+xml')])->assertUnprocessable();
        $page = $this->page();
        $payload = $this->document($page);
        $payload['sections'][0]['content']['image'] = $media['url'];
        $this->putJson('/admin/api/pages/'.$page['id'], $payload)->assertOk();
        $this->deleteJson('/admin/api/media/'.$media['id'])->assertUnprocessable();
        $this->assertDatabaseHas('media', ['id' => $media['id']]);
        $unreferenced = Media::create(['path' => 'media/free.png', 'original_name' => 'free.png', 'mime_type' => 'image/png', 'size' => 1]);
        Storage::disk('public')->put($unreferenced->path, 'x');
        $this->deleteJson('/admin/api/media/'.$unreferenced->id)->assertNoContent();
    }

    public function test_last_admin_and_password_protection(): void
    {
        $admin = $this->admin();
        $this->putJson('/admin/api/users/'.$admin->id, ['name' => $admin->name, 'email' => $admin->email, 'role' => 'editor', 'is_active' => true])->assertUnprocessable();
        $this->postJson('/admin/api/users', ['name' => 'Editor', 'email' => 'editor@example.com', 'password' => 'weak', 'role' => 'editor', 'is_active' => true])->assertUnprocessable();
        $this->postJson('/admin/api/users', ['name' => 'Editor', 'email' => 'editor@example.com', 'password' => 'StrongSecret123', 'role' => 'editor', 'is_active' => true])
            ->assertCreated()->assertJsonMissingPath('data.password');
        $this->assertDatabaseMissing('users', ['password' => 'StrongSecret123']);
    }

    public function test_seed_is_repeatable_and_dashboard_renders(): void
    {
        $this->seed();
        $this->seed();
        $this->assertDatabaseCount('pages', 10);
        $this->assertDatabaseCount('contact_forms', 2);
        $this->assertDatabaseCount('users', 0);
        $this->assertSame(0, Page::whereNotNull('published_at')->count());
        $this->get('/admin/login')->assertOk()->assertSee('name="_token"', false);
        $this->admin();
        $this->get('/admin')->assertOk()->assertSee('admin.js')->assertSee('صفحات الموقع')->assertSee('wireui-action')->assertSee('admin-wireui.css');
        $this->getJson('/admin/api/schema')->assertOk()->assertJsonPath('data.sections.hero.label', 'التعريف الرئيسي');
    }

    public function test_admin_notification_is_queued_and_recipient_is_not_public(): void
    {
        Notification::fake();
        ContactForm::create(['title' => 'Demo', 'slug' => 'demo', 'locale' => 'ar', 'success_message' => 'OK',
            'is_active' => true, 'submit_label' => 'Request demo', 'notification_email' => 'sales@example.com',
            'fields' => [['name' => 'name', 'label' => 'Name', 'type' => 'text', 'required' => true]]]);
        $this->getJson('/api/v1/forms/ar/demo')->assertOk()->assertJsonPath('data.submit_label', 'Request demo')
            ->assertJsonMissingPath('data.notification_email');
        $this->postJson('/api/v1/forms/ar/demo/submissions', ['data' => ['name' => 'Customer']])->assertCreated();
        Notification::assertSentOnDemand(SubmissionReceived::class,
            fn ($notification, $channels, $notifiable) => $notifiable->routes['mail'] === 'sales@example.com');
    }

    public function test_revision_cannot_be_restored_into_another_page(): void
    {
        $this->admin();
        $page = $this->page();
        $revision = PageRevision::firstOrFail();
        $other = $this->postJson('/admin/api/pages', ['title' => 'Other', 'slug' => 'other', 'locale' => 'ar'])->json('data');
        $this->postJson("/admin/api/pages/{$other['id']}/revisions/{$revision->id}/restore", ['version' => $other['version']])->assertNotFound();
        $this->assertDatabaseHas('pages', ['id' => $other['id'], 'title' => 'Other']);
    }

    public function test_dynamic_pricing_features_and_section_order_are_saved(): void
    {
        $this->admin();
        $page = $this->page();
        $document = $this->document($page);
        $document['sections'][] = ['type' => 'pricing', 'name' => 'Plans', 'position' => 0, 'is_visible' => true,
            'settings' => ['alignment' => 'center', 'background' => '#ffffff'], 'content' => ['items' => [[
                'name' => 'Pro', 'price' => 'Contact sales', 'features' => [['text' => 'Feature one']],
                'highlighted' => true, 'button_label' => 'Talk to us', 'button_url' => '/contact',
            ]]]];
        $document['sections'][0]['position'] = 2;
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $document)->assertOk()->json('data');
        $this->assertSame('pricing', $page['sections'][0]['type']);
        $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->assertOk();
        $this->getJson('/api/v1/pages/ar/home')->assertJsonPath('data.sections.0.content.items.0.features.0.text', 'Feature one');
    }

    public function test_page_templates_and_empty_page_save(): void
    {
        $this->admin();
        $page = $this->postJson('/admin/api/pages', ['title' => 'Campaign', 'slug' => 'campaign', 'locale' => 'ar', 'template' => 'landing'])
            ->assertCreated()->assertJsonCount(7, 'data.sections')->assertJsonPath('data.sections.0.type', 'hero')->json('data');
        $this->putJson('/admin/api/pages/'.$page['id'], [
            'title' => $page['title'], 'slug' => $page['slug'], 'locale' => 'ar', 'version' => $page['version'], 'sections' => [],
        ])->assertOk()->assertJsonCount(0, 'data.sections');
        $this->postJson('/admin/api/pages', ['title' => 'Bad template', 'slug' => 'bad', 'locale' => 'ar', 'template' => 'unknown'])->assertUnprocessable();
    }

    public function test_page_duplication_creates_independent_draft_and_checks_version(): void
    {
        $this->admin();
        $page = $this->page();
        $page = $this->putJson('/admin/api/pages/'.$page['id'], $this->document($page))->json('data');
        $page = $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->json('data');
        $copy = $this->postJson('/admin/api/pages/'.$page['id'].'/duplicate', [
            'title' => 'Campaign', 'slug' => 'campaign', 'locale' => 'en', 'version' => $page['version'],
        ])->assertCreated()->assertJsonCount(2, 'data.sections')->assertJsonPath('data.published_at', null)->json('data');
        $this->assertNotEquals($page['sections'][0]['id'], $copy['sections'][0]['id']);
        $copy = $this->putJson('/admin/api/pages/'.$copy['id'], $this->document($copy, 'Independent copy'))->assertOk()->json('data');
        $this->getJson('/api/v1/pages/ar/home')->assertJsonPath('data.title', 'First version');
        $this->postJson('/admin/api/pages/'.$page['id'].'/duplicate', [
            'title' => 'Stale', 'slug' => 'stale', 'locale' => 'ar', 'version' => 1,
        ])->assertConflict();
    }

    public function test_page_library_identifies_unpublished_changes_and_section_counts(): void
    {
        $this->admin();
        $page = $this->page();
        $this->getJson('/admin/api/pages')->assertJsonPath('data.0.sections_count', 0)->assertJsonPath('data.0.has_unpublished_changes', true);
        $page = $this->postJson('/admin/api/pages/'.$page['id'].'/publish', ['version' => $page['version']])->json('data');
        $this->getJson('/admin/api/pages')->assertJsonPath('data.0.has_unpublished_changes', false);
        $this->putJson('/admin/api/pages/'.$page['id'], $this->document($page))->assertOk();
        $this->getJson('/admin/api/pages')->assertJsonPath('data.0.sections_count', 2)->assertJsonPath('data.0.has_unpublished_changes', true);
    }

    public function test_image_picker_does_not_return_documents(): void
    {
        $this->admin();
        Media::create(['path' => 'media/logo.png', 'original_name' => 'logo.png', 'mime_type' => 'image/png', 'size' => 1]);
        Media::create(['path' => 'media/brochure.pdf', 'original_name' => 'brochure.pdf', 'mime_type' => 'application/pdf', 'size' => 1]);
        $this->getJson('/admin/api/media?kind=image')->assertOk()->assertJsonCount(1, 'data.data')->assertJsonPath('data.data.0.mime_type', 'image/png');
        $this->getJson('/admin/api/media?kind=unknown')->assertUnprocessable();
    }
}
