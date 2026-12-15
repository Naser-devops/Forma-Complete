<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

// Local fallback on Windows when symbolic links are unavailable.
Route::get('/storage/{folder}/{filename}', function (string $folder, string $filename) {
    $path = $folder.'/'.$filename;
    $disk = Storage::disk('public');
    abort_unless($disk->exists($path), 404);

    return $disk->response($path);
})->whereIn('folder', ['categories', 'products'])->where('filename', '[a-zA-Z0-9]+\.(jpg|jpeg|png|webp)');

Route::view('/{path?}', 'app')->where('path', '(?!api(?:/|$)|storage/|build/).*');
