<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('student_lesson_step_progress')) {
            return;
        }

        Schema::table('student_lesson_step_progress', function (Blueprint $table) {
            $table->unsignedInteger('position_seconds')->nullable()->default(null)->change();
        });
    }

    public function down(): void
    {
        // The later repair migration owns the final position_seconds constraint.
    }
};