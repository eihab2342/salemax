<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('site_visits', function (Blueprint $table) {
            $table->id();
            $table->uuid('event_id')->unique();
            $table->string('visitor_hash', 64);
            $table->string('path', 180);
            $table->string('source', 253);
            $table->string('device', 12);
            $table->date('visited_on')->index();
            $table->timestamp('created_at')->index();
            $table->index(['visited_on', 'visitor_hash']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_visits');
    }
};
