<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderItemResource;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class OrderItemController extends Controller
{
    public function index(Request $request)
    {
        $size = $this->pageSize($request);
        $request->validate(['order_id' => 'sometimes|integer|min:1']);
        $query = OrderItem::with(['product', 'order.user']);
        if ($request->filled('order_id')) {
            $query->where('order_id', $request->integer('order_id'));
        }
        if ($request->filled('search')) {
            $term = $request->input('search');
            $query->where(fn ($q) => $q->whereHas('product', fn ($p) => $p->where('name', 'like', "%$term%"))
                ->orWhereHas('order.user', fn ($u) => $u->where('name', 'like', "%$term%"))
                ->orWhere('order_id', (int) ltrim($term, '#')));
        }

        return OrderItemResource::collection($query->latest('id')->paginate($size)->withQueryString());
    }

    private function save(Request $request, OrderItem $item)
    {
        $presence = $item->exists ? 'sometimes' : 'bail';
        $item->fill($request->validate([
            'order_id' => [$presence, 'required', 'integer', 'exists:orders,id'],
            'product_id' => [$presence, 'required', 'integer', 'exists:products,id'],
            'quantity' => [$presence, 'required', 'integer', 'between:1,9999'],
        ]));

        $duplicate = OrderItem::where('order_id', $item->order_id)->where('product_id', $item->product_id);
        if ($item->exists) {
            $duplicate->whereKeyNot($item->id);
        }
        if ($duplicate->exists()) {
            throw ValidationException::withMessages(['product_id' => 'Already in this order. Edit the existing quantity.']);
        }

        // Only a different product or a new order line receives a new price.
        if (! $item->exists || $item->isDirty('product_id')) {
            $item->price = Product::findOrFail($item->product_id)->price;
        }
        $item->save();

        return $this->show($item);
    }

    public function store(Request $request)
    {
        return $this->save($request, new OrderItem);
    }

    public function show(OrderItem $orderItem)
    {
        return new OrderItemResource($orderItem->load(['product', 'order.user']));
    }

    public function update(Request $request, OrderItem $orderItem)
    {
        return $this->save($request, $orderItem);
    }

    public function destroy(OrderItem $orderItem)
    {
        $orderItem->delete();

        return response()->noContent();
    }
}
