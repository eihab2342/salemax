<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contact_forms', function (Blueprint $table) {
            $table->string('submit_label')->default('إرسال');
            $table->string('notification_email')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('contact_forms', fn (Blueprint $table) => $table->dropColumn(['submit_label', 'notification_email']));
    }
};
