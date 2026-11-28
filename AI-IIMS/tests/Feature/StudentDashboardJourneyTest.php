<?php

use App\Enums\Role as RoleEnum;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Student;
use App\Models\Survey;
use App\Models\SurveyResponse;
use App\Models\Teacher;
use App\Models\Test;
use App\Models\TestQuestion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

uses(RefreshDatabase::class);

it('chooses the next student action from the learning journey state', function () {
    app(PermissionRegistrar::class)->forgetCachedPermissions();
    Role::firstOrCreate(['name' => RoleEnum::STUDENT->value]);

    $user = User::factory()->create();
    $user->assignRole(RoleEnum::STUDENT->value);
    $student = Student::query()->create([
        'user_id' => $user->id,
        'student_code' => 'JOURNEY-1',
        'first_name' => 'Grace',
        'last_name' => 'Hopper',
        'grade_level' => '11',
        'section' => 'A',
        'consent_status' => true,
    ]);
    $teacherUser = User::factory()->create();
    $teacher = Teacher::query()->create([
        'user_id' => $teacherUser->id,
        'employee_no' => 'JOURNEY-T1',
        'first_name' => 'Ada',
        'last_name' => 'Lovelace',
    ]);
    $lesson = Lesson::query()->create([
        'teacher_id' => $teacher->id,
        'title' => 'Energy in Motion',
        'subject' => 'Physical Science',
        'difficulty_level' => 'beginner',
        'is_published' => true,
    ]);

    $this->actingAs($user)
        ->get(route('student.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('next_action.type', 'pretest')
            ->where('journey.pretest', 'current')
            ->where('journey.lessons', 'locked'));

    $this->get(route('student.pretest'))
        ->assertRedirect(route('student.dashboard'))
        ->assertSessionHas('warning', 'The pretest is not available yet. Please contact your teacher.');

    $genericPretest = Test::query()->create([
        'title' => 'Pretest: Core Media Literacy',
        'test_type' => 'pretest',
        'subject' => 'Media and Information Literacy',
        'topic' => 'Core Concepts',
        'is_active' => true,
    ]);
    $genericPretest->update(['updated_at' => now()->subMinute()]);

    $pretest = Test::query()->create([
        'title' => 'Pretest',
        'test_type' => 'pretest',
        'subject' => 'Media and Information Literacy',
        'topic' => 'Public Opinion',
        'is_active' => true,
    ]);
    $pretestQuestion = TestQuestion::query()->create([
        'test_id' => $pretest->id,
        'question' => 'Which message is most reliable?',
        'choices' => ['A' => 'A verified report', 'B' => 'An anonymous rumor'],
        'correct_answer' => 'A',
        'points' => 1,
    ]);
    $this->get(route('student.pretest'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('student/tests/take')
            ->where('test.id', $pretest->id)
            ->where('test.questions.0.id', $pretestQuestion->id));
    $this->post(route('student.tests.submit', $pretest), [
        'answers' => [[
            'question_id' => $pretestQuestion->id,
            'selected_answer' => 'A',
        ]],
    ])->assertRedirect(route('student.dashboard'));

    $progress = LessonProgress::query()->create([
        'student_id' => $student->id,
        'lesson_id' => $lesson->id,
        'status' => 'in_progress',
        'progress_percentage' => 40,
        'last_activity_at' => now(),
    ]);

    $this->get(route('student.posttest'))
        ->assertRedirect(route('student.lessons.index'))
        ->assertSessionHas('warning', 'Please complete all published lessons before taking the posttest.');

    $genericPosttest = Test::query()->create([
        'title' => 'Posttest: Core Media Literacy',
        'test_type' => 'posttest',
        'subject' => 'Media and Information Literacy',
        'topic' => 'Core Concepts',
        'is_active' => true,
    ]);
    $genericPosttest->update(['updated_at' => now()->subMinute()]);

    $posttest = Test::query()->create([
        'title' => 'Posttest',
        'test_type' => 'posttest',
        'subject' => 'Media and Information Literacy',
        'topic' => 'Public Opinion',
        'is_active' => true,
    ]);
    $posttestQuestion = TestQuestion::query()->create([
        'test_id' => $posttest->id,
        'question' => 'What can media framing influence?',
        'choices' => ['A' => 'How audiences understand an issue', 'B' => 'Nothing about interpretation'],
        'correct_answer' => 'A',
        'points' => 1,
    ]);
    $this->post(route('student.tests.submit', $posttest), [
        'answers' => [[
            'question_id' => $posttestQuestion->id,
            'selected_answer' => 'A',
        ]],
    ])
        ->assertRedirect(route('student.lessons.index'))
        ->assertSessionHas('warning', 'Please complete all published lessons before taking the posttest.');

    $this->get(route('student.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('next_action.type', 'lesson')
            ->where('continue_lesson.id', $lesson->id)
            ->where('continue_lesson.progress_percentage', 40));

    $progress->update(['status' => 'completed', 'progress_percentage' => 100]);

    $this->get(route('student.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('next_action.type', 'posttest')
            ->where('journey.lessons', 'complete')
            ->where('journey.posttest', 'current'));

    $this->get(route('student.posttest'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('student/tests/take')
            ->where('test.id', $posttest->id)
            ->where('test.questions.0.id', $posttestQuestion->id));
    $this->post(route('student.tests.submit', $posttest), [
        'answers' => [[
            'question_id' => $posttestQuestion->id,
            'selected_answer' => 'A',
        ]],
    ])->assertRedirect(route('student.dashboard'));

    $this->get(route('student.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('next_action.type', 'survey')
            ->where('journey.posttest', 'complete')
            ->where('journey.survey', 'current'));

    $survey = Survey::query()->create([
        'title' => 'Learning Survey',
        'is_published' => true,
    ]);
    SurveyResponse::query()->create([
        'survey_id' => $survey->id,
        'student_id' => $student->id,
        'submitted_at' => now(),
    ]);

    $this->get(route('student.dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('next_action.type', 'results')
            ->where('journey.survey', 'complete'));
});
