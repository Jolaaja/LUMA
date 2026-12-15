<?php

use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    $appEntry = public_path('app/index.html');

    if (file_exists($appEntry)) {
        return response()->file($appEntry);
    }

    return view('welcome');
});

Route::get('/reset-password/{token}', function () {
    return response()->file(public_path('app/index.html'));
})->middleware('guest')->name('password.reset');

Route::get('/email/verify/{id}/{hash}', function (EmailVerificationRequest $request) {
    if ($request->user()->hasVerifiedEmail()) {
        return redirect('/?verified=1');
    }

    if ($request->user()->markEmailAsVerified()) {
        event(new Verified($request->user()));
    }

    return redirect('/?verified=1');
})->middleware(['auth', 'signed', 'throttle:6,1'])->name('verification.verify');
