<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $size = $this->pageSize($request);
        $term = '%'.$request->input('search').'%';

        return UserResource::collection(User::withCount('orders')
            ->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('email', 'like', $term))
            ->latest('id')->paginate($size)->withQueryString());
    }

    private function validated(Request $request, ?User $user = null): array
    {
        $required = $user ? 'sometimes' : 'bail';

        return $request->validate([
            'name' => [$required, 'required', 'string', 'max:120'],
            'email' => [$required, 'required', 'email', 'max:255', Rule::unique('users')->ignore($user)],
            'password' => [$required, 'required', 'string', 'min:8', 'max:72'],
        ]);
    }

    public function store(Request $request)
    {
        return new UserResource(User::create($this->validated($request)));
    }

    public function show(User $user)
    {
        return new UserResource($user->loadCount('orders')->load([
            'orders' => fn ($q) => $q->latest()->latest('id'),
            'orders.orderItems.product',
        ]));
    }

    public function update(Request $request, User $user)
    {
        $user->update($this->validated($request, $user));

        return new UserResource($user);
    }

    public function destroy(User $user)
    {
        if ($user->orders()->exists()) {
            return $this->conflict('This customer has orders. Reassign or delete them first.');
        }
        $user->delete();

        return response()->noContent();
    }
}
