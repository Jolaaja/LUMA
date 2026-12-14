<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MoneyTransaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): JsonResponse
    {
        return response()->json(MoneyTransaction::query()->orderByDesc('transaction_date')->orderByDesc('created_at')->get());
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request): JsonResponse
    {
        return response()->json(MoneyTransaction::create($this->validated($request)), 201);
    }

    /**
     * Display the specified resource.
     */
    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, MoneyTransaction $transaction): JsonResponse
    {
        $transaction->update($this->validated($request));

        return response()->json($transaction->fresh());
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(MoneyTransaction $transaction): JsonResponse
    {
        $transaction->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'type' => ['required', 'in:income,expense'],
            'amount' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999999.99'],
            'category' => ['required', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:180'],
            'transaction_date' => ['required', 'date'],
        ]);
    }
}
