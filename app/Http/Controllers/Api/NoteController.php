<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Note;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NoteController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): JsonResponse
    {
        return response()->json(Note::query()->orderByDesc('pinned')->orderByDesc('updated_at')->get());
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request): JsonResponse
    {
        return response()->json(Note::create($this->validated($request)), 201);
    }

    /**
     * Display the specified resource.
     */
    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Note $note): JsonResponse
    {
        $note->update($this->validated($request));

        return response()->json($note->fresh());
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Note $note): JsonResponse
    {
        $note->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'content' => ['nullable', 'string', 'max:100000'],
            'content_format' => ['sometimes', 'in:plain,markdown'],
            'category' => ['nullable', 'string', 'max:60'],
            'tags' => ['nullable', 'array', 'max:12'],
            'tags.*' => ['string', 'max:32'],
            'pinned' => ['sometimes', 'boolean'],
            'favorite' => ['sometimes', 'boolean'],
            'archived' => ['sometimes', 'boolean'],
        ]);
    }
}
