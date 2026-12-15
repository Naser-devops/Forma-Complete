<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\CatalogImages;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function __construct(private CatalogImages $images) {}

    public function index(Request $request)
    {
        $size = $this->pageSize($request);
        $query = Product::with('category');
        $request->validate(['category_id' => 'sometimes|integer|min:1']);
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        return ProductResource::collection($query->where('name', 'like', '%'.$request->input('search').'%')
            ->latest('id')->paginate($size)->withQueryString());
    }

    private function validated(Request $request, ?Product $record = null): array
    {
        $presence = $record ? 'sometimes' : 'bail';

        return $request->validate([
            'name' => [$presence, 'required', 'string', 'max:120'],
            'category_id' => [$presence, 'required', 'integer', 'exists:categories,id'],
            'price' => [$presence, 'required', 'numeric', 'decimal:0,2', 'between:0,99999999.99'],
            'description' => 'nullable|string|max:2000',
            'image' => 'nullable|image|mimes:jpeg,jpg,png,webp|max:2048',
        ]);
    }

    public function store(Request $request)
    {
        $product = new Product;
        $this->images->save($product, $this->validated($request));

        return $this->show($product);
    }

    public function show(Product $product)
    {
        return new ProductResource($product->load('category'));
    }

    public function update(Request $request, Product $product)
    {
        $this->images->save($product, $this->validated($request, $product));

        return $this->show($product);
    }

    public function destroy(Product $product)
    {
        if ($product->orderItems()->exists()) {
            return $this->conflict('This product is used in orders. Remove its order items first.');
        }
        $this->images->delete($product);

        return response()->noContent();
    }
}
