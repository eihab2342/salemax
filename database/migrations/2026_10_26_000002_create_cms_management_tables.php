<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('viewer');
            $table->boolean('is_active')->default(true);
        });
        Schema::table('pages', function (Blueprint $table) {
            $table->json('published_snapshot')->nullable();
            $table->unsignedInteger('version')->default(1);
        });
        Schema::create('page_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('page_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action');
            $table->json('snapshot');
            $table->timestamps();
        });
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('path')->unique();
            $table->string('original_name');
            $table->string('mime_type');
            $table->unsignedBigInteger('size');
            $table->string('alt')->default('');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });
        Schema::create('contact_forms', function (Blueprint $table) {
            $table->id();
            $table->string('slug');
            $table->string('locale', 10)->default('ar');
            $table->string('title');
            $table->text('success_message');
            $table->json('fields');
            $table->boolean('is_active')->default(false);
            $table->timestamps();
            $table->unique(['slug', 'locale']);
        });
        Schema::create('form_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('contact_form_id')->constrained()->restrictOnDelete();
            $table->json('data');
            $table->json('form_snapshot');
            $table->string('status')->default('new');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action');
            $table->string('subject_type');
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->json('details')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['audit_logs', 'form_submissions', 'contact_forms', 'media', 'page_revisions'] as $table) {
            Schema::dropIfExists($table);
        }
        Schema::table('pages', fn (Blueprint $table) => $table->dropColumn(['published_snapshot', 'version']));
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['role', 'is_active']));
    }
};
