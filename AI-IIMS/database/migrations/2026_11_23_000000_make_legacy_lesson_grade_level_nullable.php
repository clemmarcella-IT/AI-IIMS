<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('lessons', 'grade_level')) {
            return;
        }

        Schema::table('lessons', function (Blueprint $table): void {
            $table->bigInteger('grade_level')->nullable()->change();
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('lessons', 'grade_level')) {
            return;
        }

        if (DB::table('lessons')->whereNull('grade_level')->exists()) {
            throw new \RuntimeException(
                'Cannot make lessons.grade_level required while lessons have no grade level.',
            );
        }

        Schema::table('lessons', function (Blueprint $table): void {
            $table->bigInteger('grade_level')->nullable(false)->change();
        });
    }
};
