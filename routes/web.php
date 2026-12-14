<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    $appEntry = public_path('app/index.html');

    if (file_exists($appEntry)) {
        return response()->file($appEntry);
    }

    return view('welcome');
});
