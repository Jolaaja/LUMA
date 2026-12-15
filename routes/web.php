<?php

use App\Http\Controllers\LegalPageController;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\URL;

Route::get('/', function () {
    $appEntry = public_path('app/index.html');

    abort_unless(file_exists($appEntry), 503, 'LUMA frontend build is missing.');

    return response()->file($appEntry);
});

Route::get('/reset-password/{token}', function () {
    $appEntry = public_path('app/index.html');

    abort_unless(file_exists($appEntry), 503, 'LUMA frontend build is missing.');

    return response()->file($appEntry);
})->middleware('guest')->name('password.reset');

Route::get('/email/verify/{id}/{hash}', function (string $id, string $hash) {
    if (! URL::hasValidSignature(request())) {
        return redirect('/?verification=invalid');
    }

    $user = User::query()->findOrFail($id);

    abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);

    if (! $user->hasVerifiedEmail() && $user->markEmailAsVerified()) {
        event(new Verified($user));
    }

    if ((int) Auth::id() === (int) $user->getKey()) {
        Auth::logout();
        request()->session()->invalidate();
        request()->session()->regenerateToken();
    }

    return redirect('/?verified=1&email='.urlencode($user->getEmailForVerification()));
})->middleware('throttle:6,1')->name('verification.verify');

Route::get('/privacy', LegalPageController::class)->defaults('page', 'privacy')->name('legal.privacy');
Route::get('/terms', LegalPageController::class)->defaults('page', 'terms')->name('legal.terms');
