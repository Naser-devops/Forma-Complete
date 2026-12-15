<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

abstract class Controller
{
    protected function pageSize(Request $request): int
    {
        $request->validate([
            'per_page' => 'sometimes|integer|between:1,100',
            'page' => 'sometimes|integer|min:1',
            'search' => 'nullable|string|max:100',
        ]);

        return $request->integer('per_page', 10);
    }

    protected function conflict(string $message)
    {
        return response()->json(['message' => $message], 409);
    }
}
