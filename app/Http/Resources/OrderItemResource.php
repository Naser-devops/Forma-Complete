<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_id' => $this->order_id,
            'customer_name' => $this->whenLoaded('order', fn () => $this->order->user->name),
            'product_id' => $this->product_id,
            'product_name' => $this->product->name,
            'image_url' => $this->product->image ? url('storage/'.$this->product->image) : null,
            'price' => (float) $this->price,
            'quantity' => $this->quantity,
            'subtotal' => $this->subtotalCents() / 100,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
