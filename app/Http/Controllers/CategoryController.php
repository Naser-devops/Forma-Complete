<?php

namespace App\Http\Controllers;

use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Services\CatalogImages;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function __construct(private CatalogImages $images) {}

    public function index(Request $request)
    {
        $size = $this->pageSize($request);
        $query = Category::withCount('products');

        return CategoryResource::collection($query->where('name', 'like', '%'.$request->input('search').'%')
            ->latest('id')->paginate($size)->withQueryString());
    }

    private function validated(Request $request, ?Category $record = null): array
    {
        $presence = $record ? 'sometimes' : 'bail';

        return $request->validate([
            'name' => [$presence, 'required', 'string', 'max:120', Rule::unique('categories')->ignore($record)],
            'description' => 'nullable|string|max:2000',
            'image' => 'nullable|image|mimes:jpeg,jpg,png,webp|max:2048',
        ]);
    }

    public function store(Request $request)
    {
        $category = new Category;
        $this->images->save($category, $this->validated($request));

        return $this->show($category);
    }

    public function show(Category $category)
    {
        return new CategoryResource($category->loadCount('products'));
    }

    public function update(Request $request, Category $category)
    {
        $this->images->save($category, $this->validated($request, $category));

        return $this->show($category);
    }

    public function destroy(Category $category)
    {
        if ($category->products()->exists()) {
            return $this->conflict('Move or remove the products in this category first.');
        }
        $this->images->delete($category);

        return response()->noContent();
    }
}
