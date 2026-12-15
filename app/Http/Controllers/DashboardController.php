<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;

class DashboardController extends Controller
{
    public function __invoke()
    {
        $start = today()->subDays(29);
        $daily = OrderItem::join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.created_at', '>=', $start)
            ->selectRaw('DATE(orders.created_at) AS day, SUM(price * quantity) AS amount')
            ->groupByRaw('DATE(orders.created_at)')->pluck('amount', 'day');

        $series = collect(range(0, 29))->map(function ($index) use ($daily, $start) {
            $date = $start->copy()->addDays($index)->toDateString();

            return ['date' => $date, 'amount' => round((float) $daily->get($date, 0), 2)];
        });

        $popular = OrderItem::with('product')->selectRaw('product_id, SUM(quantity) AS units, SUM(price * quantity) AS sales')
            ->groupBy('product_id')->orderByDesc('units')->orderBy('product_id')->limit(4)
            ->get()->map(fn ($item) => [
                'id' => $item->product_id, 'name' => $item->product->name,
                'image_url' => $item->product->image ? url('storage/'.$item->product->image) : null,
                'units' => (int) $item->units, 'sales' => round($item->sales, 2),
            ]);

        return response()->json([
            'total_users' => User::count(),
            'total_categories' => Category::count(),
            'total_products' => Product::count(),
            'total_orders' => Order::count(),
            'total_revenue' => round((float) OrderItem::selectRaw('SUM(price * quantity) AS revenue')->value('revenue'), 2),
            'latest_orders' => OrderResource::collection(Order::with(['user', 'orderItems.product'])->latest()->latest('id')->limit(5)->get()),
            'daily_revenue' => $series,
            'top_products' => $popular,
        ]);
    }
}
