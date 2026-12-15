<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (User::exists() || Category::exists()) {
            $this->command?->info('Existing data found. Demo seed skipped.');

            return;
        }

        DB::transaction(function () {
            $users = User::factory(36)->create();
            $catalog = [
                'Lighting' => ['Orbit Table Lamp', 'Arc Floor Lamp', 'Halo Pendant', 'Dome Light'],
                'Furniture' => ['Curve Chair', 'Birch Stool', 'Cove Side Table', 'Oak Bench'],
                'Textiles' => ['Linen Throw', 'Knit Cushion', 'Cotton Blanket', 'Woven Rug'],
                'Tableware' => ['Stoneware Mug', 'Ripple Glass', 'Glazed Bowl', 'Serving Plate'],
                'Decor' => ['Bud Vase', 'Wall Clock', 'Round Mirror', 'Cedar Candle'],
                'Workspace' => ['Desk Organizer', 'Felt Desk Mat', 'Book Stand', 'Pencil Cup'],
            ];
            foreach ($catalog as $name => $names) {
                $category = Category::factory()->create([
                    'name' => $name,
                    'description' => fake()->randomElement(['Everyday', 'Modern', 'Classic']).' '.strtolower($name).' for the home.',
                ]);
                foreach ($names as $title) {
                    Product::factory()->for($category)->create([
                        'name' => $title,
                        'description' => $title.' in '.fake()->randomElement(['charcoal', 'sand', 'sage', 'terracotta', 'ivory']).'.',
                    ]);
                }
            }

            $products = Product::all();
            foreach (range(29, 0) as $daysAgo) {
                $count = fake()->numberBetween(1, 5);
                for ($i = 0; $i < $count; $i++) {
                    $date = now()->subDays($daysAgo)->subMinutes($i * 4);
                    $dates = ['created_at' => $date, 'updated_at' => $date];
                    $order = Order::factory()->for($users->random())->create($dates + [
                        'status' => $daysAgo > 5 ? 'completed' : fake()->randomElement(Order::STATUSES),
                    ]);
                    foreach ($products->random(fake()->numberBetween(1, 4)) as $product) {
                        OrderItem::factory()->for($order)->for($product)->create($dates + ['price' => $product->price]);
                    }
                }
            }
        });
    }
}
