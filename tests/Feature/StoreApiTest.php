<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StoreApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_full_crud_and_connected_resources(): void
    {
        $customer = ['name' => 'Aya Saleh', 'email' => 'aya@example.test', 'password' => 'demo-12345'];
        $user = $this->postJson('/api/users', $customer)->assertCreated()->assertJsonMissingPath('data.password')->json('data.id');
        $this->assertTrue(Hash::check($customer['password'], User::find($user)->password));
        $this->putJson("/api/users/$user", ['name' => 'Aya'])->assertOk()->assertJsonPath('data.name', 'Aya');
        $cat = $this->postJson('/api/categories', ['name' => 'Home'])->assertCreated()->json('data.id');
        $this->putJson("/api/categories/$cat", ['name' => 'Lighting'])->assertOk();
        $product = $this->postJson('/api/products', ['category_id' => $cat, 'name' => 'Lamp', 'price' => 5.25])
            ->assertCreated()->assertJsonPath('data.category.name', 'Lighting')->json('data.id');
        $this->getJson("/api/categories/$cat")->assertJsonPath('data.products_count', 1);
        $this->getJson("/api/products/$product")->assertJsonPath('data.name', 'Lamp');
        $order = $this->postJson('/api/orders', ['user_id' => $user])->assertCreated()->assertJsonPath('data.total', 0)->json('data.id');
        $this->patchJson("/api/orders/$order", ['status' => 'completed'])->assertJsonPath('data.status', 'completed');
        $data = ['order_id' => $order, 'product_id' => $product, 'quantity' => 2, 'price' => 0.01];
        $item = $this->postJson('/api/order-items', $data)->assertCreated()->assertJsonPath('data.subtotal', 10.5)->json('data.id');
        $this->getJson("/api/order-items/$item")->assertJsonPath('data.customer_name', 'Aya');
        $this->postJson('/api/order-items', $data)->assertUnprocessable();
        $this->patchJson("/api/products/$product", ['price' => 19.10])->assertOk();
        $this->putJson("/api/order-items/$item", ['quantity' => 3, 'product_id' => (string) $product])
            ->assertOk()->assertJsonPath('data.price', 5.25)->assertJsonPath('data.subtotal', 15.75);
        $this->getJson("/api/orders/$order")->assertJsonPath('data.customer.name', 'Aya')
            ->assertJsonPath('data.items.0.product_name', 'Lamp')->assertJsonPath('data.total', 15.75);
        $this->getJson("/api/users/$user")->assertJsonPath('data.orders.0.total', 15.75);
        $this->getJson('/api/dashboard')->assertJsonPath('total_revenue', 15.75);

        foreach (["users/$user", "categories/$cat", "products/$product"] as $path) {
            $this->deleteJson("/api/$path")->assertConflict();
        }
        foreach (["order-items/$item", "orders/$order", "products/$product", "categories/$cat", "users/$user"] as $path) {
            $this->deleteJson("/api/$path")->assertNoContent();
            $this->getJson("/api/$path")->assertNotFound();
        }
        $this->getJson('/api/dashboard')->assertJsonPath('total_revenue', 0);
    }

    public function test_order_creation_uses_product_prices_and_cascades_on_delete(): void
    {
        $user = User::factory()->create();
        $one = Product::factory()->create(['price' => 0.10]);
        $two = Product::factory()->create(['price' => 0.20]);
        $data = ['user_id' => $user->id, 'items' => [
            ['product_id' => $one->id, 'quantity' => 1],
            ['product_id' => $two->id, 'quantity' => 1],
        ]];
        $id = $this->postJson('/api/orders', $data)->assertCreated()->assertJsonPath('data.total', 0.3)->json('data.id');
        $this->assertCount(2, Order::find($id)->products);
        $this->assertCount(1, $two->orders);
        $data['items'][1]['product_id'] = $one->id;
        $this->postJson('/api/orders', $data)->assertUnprocessable();
        $this->assertDatabaseCount('orders', 1);
        $this->deleteJson("/api/orders/$id")->assertNoContent();
        $this->assertDatabaseCount('order_items', 0);
    }

    public function test_images_for_both_catalog_resources(): void
    {
        Storage::fake('public');
        foreach (['categories' => Category::class, 'products' => Product::class] as $route => $class) {
            $fields = ['name' => 'Sample', 'image' => UploadedFile::fake()->image('one.png')];
            if ($route === 'products') {
                $fields += ['price' => '3.50', 'category_id' => Category::factory()->create()->id];
            }
            $id = $this->post("/api/$route", $fields)->assertCreated()->json('data.id');
            $path = "/api/$route/$id";
            $old = $class::find($id)->image;
            Storage::disk('public')->assertExists($old);
            $this->patchJson($path, ['name' => 'New'])->assertJsonPath('data.image_url', url('storage/'.$old));
            $this->post($path, ['_method' => 'PUT', 'image' => UploadedFile::fake()->create('bad.pdf')])->assertUnprocessable();
            Storage::disk('public')->assertExists($old);
            $this->post($path, ['_method' => 'PATCH', 'image' => UploadedFile::fake()->image('two.jpg')])->assertOk();
            $new = $class::find($id)->image;
            Storage::disk('public')->assertMissing($old)->assertExists($new);
            $this->deleteJson($path)->assertNoContent();
            Storage::disk('public')->assertMissing($new);
        }
    }

    public function test_validation_missing_records_and_pagination(): void
    {
        foreach (['users', 'products', 'categories', 'orders', 'order-items'] as $route) {
            $this->postJson("/api/$route", [])->assertUnprocessable()->assertJsonStructure(['errors']);
            $this->get("/api/$route/888")->assertNotFound()->assertJsonStructure(['message']);
            $this->getJson("/api/$route?per_page=0")->assertUnprocessable();
        }
        $this->postJson('/api/products', ['price' => -1, 'category_id' => 12])->assertJsonValidationErrors(['price', 'category_id']);
        $this->postJson('/api/order-items', ['quantity' => 0])->assertJsonValidationErrors(['quantity']);
        User::factory(4)->create();
        $this->getJson('/api/users?per_page=3&page=2')->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 4);
    }

    public function test_dashboard_latest_five_and_seed_relationships(): void
    {
        $this->seed();
        $last = Order::latest()->latest('id')->first();
        $expected = OrderItem::all()->sum(fn ($item) => $item->subtotalCents()) / 100;
        $this->getJson('/api/dashboard')->assertOk()
            ->assertJsonPath('total_users', 36)->assertJsonPath('total_categories', 6)
            ->assertJsonPath('total_products', 24)->assertJsonPath('total_orders', Order::count())
            ->assertJsonCount(5, 'latest_orders')->assertJsonCount(30, 'daily_revenue')
            ->assertJsonPath('latest_orders.0.customer.name', $last->user->name)
            ->assertJsonPath('latest_orders.0.id', $last->id)
            ->assertJsonPath('total_revenue', $expected);
        $this->assertFalse(OrderItem::doesntHave('order')->orDoesntHave('product')->exists());
        $this->assertFalse(Order::doesntHave('user')->orDoesntHave('orderItems')->exists());
    }
}
