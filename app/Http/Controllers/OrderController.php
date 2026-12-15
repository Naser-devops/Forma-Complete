<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $size = $this->pageSize($request);
        $request->validate(['user_id' => 'sometimes|integer|min:1', 'status' => ['sometimes', Rule::in(Order::STATUSES)]]);
        $query = Order::with(['user', 'orderItems.product']);

        if ($request->filled('search')) {
            $term = $request->input('search');
            $query->where(fn ($q) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%$term%"))
                ->orWhere('id', (int) ltrim($term, '#')));
        }
        foreach (['user_id', 'status'] as $field) {
            if ($request->filled($field)) {
                $query->where($field, $request->input($field));
            }
        }

        return OrderResource::collection($query->latest()->latest('id')->paginate($size)->withQueryString());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'status' => ['sometimes', Rule::in(Order::STATUSES)],
            'items' => 'sometimes|array|max:100',
            'items.*.product_id' => 'required|integer|distinct|exists:products,id',
            'items.*.quantity' => 'required|integer|between:1,9999',
        ]);

        $order = DB::transaction(function () use ($data) {
            $order = Order::create(['user_id' => $data['user_id'], 'status' => $data['status'] ?? 'pending']);
            $lines = collect($data['items'] ?? []);
            $products = Product::findMany($lines->pluck('product_id'))->keyBy('id');
            foreach ($lines as $line) {
                $product = $products->get((int) $line['product_id']);
                $order->orderItems()->create([
                    'product_id' => $product->id,
                    'quantity' => $line['quantity'],
                    'price' => $product->price,
                ]);
            }

            return $order;
        });

        return $this->show($order);
    }

    public function show(Order $order)
    {
        return new OrderResource($order->load(['user', 'orderItems.product']));
    }

    public function update(Request $request, Order $order)
    {
        $order->update($request->validate([
            'user_id' => 'sometimes|required|integer|exists:users,id',
            'status' => ['sometimes', 'required', Rule::in(Order::STATUSES)],
            'items' => 'missing',
        ], ['items.missing' => 'Edit individual items through /api/order-items.']));

        return $this->show($order);
    }

    public function destroy(Order $order)
    {
        $order->delete();

        return response()->noContent();
    }
}
