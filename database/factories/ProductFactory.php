<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;

class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'category_id' => Category::factory(),
            'name' => fake()->randomElement(['Oak', 'Linen', 'Clay', 'Brass']).' '.fake()->randomElement(['Table', 'Lamp', 'Tray', 'Bowl']),
            'price' => fake()->randomFloat(2, 9, 199),
            'description' => fake()->sentence(),
        ];
    }
}
