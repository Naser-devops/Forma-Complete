<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'customer' => new UserResource($this->whenLoaded('user')),
            'status' => $this->status,
            'items' => OrderItemResource::collection($this->whenLoaded('orderItems')),
            'total' => $this->totalCents() / 100,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
