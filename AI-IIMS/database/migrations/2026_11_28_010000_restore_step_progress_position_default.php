<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('student_lesson_step_progress')) {
            return;
        }

        DB::table('student_lesson_step_progress')
            ->whereNull('position_seconds')
            ->update(['position_seconds' => 0]);

        Schema::table('student_lesson_step_progress', function (Blueprint $table) {
            $table->unsignedInteger('position_seconds')->default(0)->change();
        });
    }

    public function down(): void
    {
        // Keep the zero default; this is required for legacy progress backfill.
    }
};
