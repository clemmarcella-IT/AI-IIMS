<?php

use App\Enums\Role as RoleEnum;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

uses(RefreshDatabase::class);

function createQuarterlyGradeTeacherAndStudent(): array
{
    app(PermissionRegistrar::class)->forgetCachedPermissions();
    Role::firstOrCreate(['name' => RoleEnum::TEACHER->value]);

    $user = User::factory()->create();
    $user->assignRole(RoleEnum::TEACHER->value);
    Teacher::query()->create([
        'user_id' => $user->id,
        'employee_no' => 'QG-'.str_pad((string) $user->id, 4, '0', STR_PAD_LEFT),
        'first_name' => 'Ada',
        'last_name' => 'Lovelace',
    ]);

    $studentUser = User::factory()->create();
    $student = Student::query()->create([
        'user_id' => $studentUser->id,
        'student_code' => 'QG-S-'.str_pad((string) $studentUser->id, 4, '0', STR_PAD_LEFT),
        'first_name' => 'Grace',
        'last_name' => 'Hopper',
        'grade_level' => '10',
        'section' => 'A',
        'consent_status' => true,
    ]);

    return [$user, $student];
}

it('saves quarterly grades for a listed school year within one to one hundred percent', function () {
    [$user, $student] = createQuarterlyGradeTeacherAndStudent();

    $this->actingAs($user)
        ->put(route('teacher.quarterly-grades.update', $student), [
            'subject' => 'Mathematics',
            'school_year' => '2027-2028',
            'quarter_1' => 1,
            'quarter_2' => 100,
            'quarter_3' => 75.5,
            'quarter_4' => null,
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('student_quarterly_grades', [
        'student_id' => $student->id,
        'subject' => 'Mathematics',
        'school_year' => '2027-2028',
        'quarter_1' => 1,
        'quarter_2' => 100,
        'quarter_3' => 75.5,
    ]);
});

it('rejects school years outside the dropdown and quarterly percentages outside one to one hundred', function () {
    [$user, $student] = createQuarterlyGradeTeacherAndStudent();

    $this->actingAs($user)
        ->from(route('teacher.quarterly-grades.index'))
        ->put(route('teacher.quarterly-grades.update', $student), [
            'subject' => 'Mathematics',
            'school_year' => '2101-2102',
            'quarter_1' => 0,
            'quarter_2' => 101,
            'quarter_3' => null,
            'quarter_4' => null,
        ])
        ->assertSessionHasErrors(['school_year', 'quarter_1', 'quarter_2']);

    $this->assertDatabaseCount('student_quarterly_grades', 0);
});
