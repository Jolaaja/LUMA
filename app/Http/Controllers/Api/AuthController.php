<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'email' => ['required', 'string', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(10)],
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => Str::lower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
        ]);

        $user->sendEmailVerificationNotification();
        Auth::login($user);
        $request->session()->regenerate();

        return response()->json(['user' => $user, 'mail_debug' => app()->environment('local') && config('mail.default') === 'log'], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'password' => ['required', 'string', 'max:255'],
        ]);

        $credentials = [
            'email' => Str::lower(trim($validated['email'])),
            'password' => $validated['password'],
        ];

        if (! Auth::attempt($credentials)) {
            throw ValidationException::withMessages([
                'email' => ['Those credentials do not match our records.'],
            ]);
        }

        $request->session()->regenerate();

        return response()->json(['user' => $request->user(), 'mail_debug' => app()->environment('local') && config('mail.default') === 'log']);
    }

    public function user(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user(), 'mail_debug' => app()->environment('local') && config('mail.default') === 'log']);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json(['message' => 'Your email is already verified.']);
        }

        $request->user()->sendEmailVerificationNotification();

        $mailDebug = app()->environment('local') && config('mail.default') === 'log';
        $verificationUrl = $mailDebug ? URL::temporarySignedRoute(
            'verification.verify',
            now()->addDay(),
            [
                'id' => $request->user()->getKey(),
                'hash' => sha1($request->user()->getEmailForVerification()),
            ]
        ) : null;

        return response()->json([
            'message' => 'A verification link has been sent.',
            'mail_debug' => $mailDebug,
            'verification_url' => $verificationUrl,
        ]);
    }

    public function sendPasswordResetLink(Request $request): JsonResponse
    {
        $validated = $request->validate(['email' => ['required', 'email:rfc', 'max:255']]);
        $status = PasswordBroker::sendResetLink(['email' => Str::lower(trim($validated['email']))]);

        if (! in_array($status, [PasswordBroker::RESET_LINK_SENT, PasswordBroker::PASSWORD_USER_NOT_FOUND], true)) {
            throw ValidationException::withMessages(['email' => ['Could not send the password reset link. Please try again.']]);
        }

        return response()->json(['message' => 'If an account matches, a reset link will be sent shortly.']);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email:rfc', 'max:255'],
            'password' => ['required', 'confirmed', Password::min(10)],
        ]);

        $status = PasswordBroker::reset([
            'email' => Str::lower(trim($validated['email'])),
            'password' => $validated['password'],
            'password_confirmation' => $request->input('password_confirmation'),
            'token' => $validated['token'],
        ], function (User $user) use ($validated): void {
            $user->forceFill(['password' => Hash::make($validated['password']), 'remember_token' => Str::random(60)])->save();
            event(new PasswordReset($user));
        });

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => [__($status)]]);
        }

        return response()->json(['message' => __($status)]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'You have been signed out.']);
    }

    public function deleteAccount(Request $request): JsonResponse
    {
        $request->validate(['password' => ['required', 'current_password:web']]);
        $user = $request->user();

        DB::transaction(function () use ($user): void {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            Auth::logout();
            DB::table('sessions')->where('user_id', $user->getKey())->delete();
            $user->delete();
        });

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(null, 204);
    }
}
