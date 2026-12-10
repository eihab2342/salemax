<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pages', function (Blueprint $table) {
            $table->id();
            $table->string('slug');
            $table->string('locale', 10)->default('ar');
            $table->string('title');
            $table->json('seo')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->unique(['slug', 'locale']);
        });

        Schema::create('sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('page_id')->constrained()->cascadeOnDelete();
            $table->string('type');
            $table->string('name');
            $table->unsignedInteger('position')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->json('content');
            $table->json('settings')->nullable();
            $table->timestamps();
            $table->index(['page_id', 'position']);
        });

        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key');
            $table->string('locale', 10)->default('ar');
            $table->json('value')->nullable();
            $table->timestamps();
            $table->unique(['key', 'locale']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_settings');
        Schema::dropIfExists('sections');
        Schema::dropIfExists('pages');
    }
};
