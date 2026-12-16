<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BudgetController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\HabitCheckInController;
use App\Http\Controllers\Api\HabitController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\MilestoneController;
use App\Http\Controllers\Api\NoteController;
use App\Http\Controllers\Api\PushSubscriptionController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\TransactionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('health', HealthController::class)->middleware('throttle:30,1')->name('health');

Route::middleware('web')->prefix('auth')->group(function (): void {
    Route::get('csrf', fn (Request $request) => response()->json(['csrf_token' => $request->session()->token()]));
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('forgot-password', [AuthController::class, 'sendPasswordResetLink'])->middleware('throttle:5,1');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
    Route::post('logout', [AuthController::class, 'logout'])->middleware('auth');
    Route::delete('account', [AuthController::class, 'deleteAccount'])->middleware(['auth', 'throttle:3,1']);
    Route::get('user', [AuthController::class, 'user'])->middleware('auth');
    Route::post('email/verification-notification', [AuthController::class, 'resendVerification'])->middleware(['auth', 'throttle:5,1']);
});

Route::middleware(['web', 'auth', 'verified'])->group(function (): void {
    Route::get('push/vapid-public-key', [PushSubscriptionController::class, 'publicKey']);
    Route::post('push/subscriptions', [PushSubscriptionController::class, 'store'])->middleware('throttle:10,1');
    Route::delete('push/subscriptions', [PushSubscriptionController::class, 'destroy'])->middleware('throttle:10,1');
    Route::post('push/test', [PushSubscriptionController::class, 'sendTest'])->middleware('throttle:3,1');
    Route::apiResource('tasks', TaskController::class)->except('show');
    Route::patch('tasks/{task}/schedule', [TaskController::class, 'moveSchedule']);
    Route::apiResource('habits', HabitController::class)->except('show');
    Route::post('habits/{habit}/check-ins', [HabitCheckInController::class, 'store']);
    Route::delete('habits/{habit}/check-ins/{date}', [HabitCheckInController::class, 'destroy'])->where('date', '\\d{4}-\\d{2}-\\d{2}');
    Route::apiResource('notes', NoteController::class)->except('show');
    Route::apiResource('goals', GoalController::class)->except('show');
    Route::post('goals/{goal}/milestones', [MilestoneController::class, 'store']);
    Route::put('goals/{goal}/milestones/{milestone}', [MilestoneController::class, 'update'])->scopeBindings();
    Route::delete('goals/{goal}/milestones/{milestone}', [MilestoneController::class, 'destroy'])->scopeBindings();
    Route::apiResource('transactions', TransactionController::class)->except('show');
    Route::apiResource('budgets', BudgetController::class)->except('show');
});
