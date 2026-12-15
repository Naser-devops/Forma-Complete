<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class CatalogImages
{
    public function save(Product|Category $record, array $fields): void
    {
        $old = $record->image;
        $upload = $fields['image'] ?? null;
        unset($fields['image']);

        if ($upload) {
            $path = $upload->store($record->getTable(), 'public');
            if (! $path) {
                throw new RuntimeException('Image upload failed.');
            }
            $fields['image'] = $path;
        }

        try {
            $record->fill($fields)->saveOrFail();
        } catch (Throwable $error) {
            if ($upload) {
                Storage::disk('public')->delete($path);
            }
            throw $error;
        }

        if ($upload && $old) {
            Storage::disk('public')->delete($old);
        }
    }

    public function delete(Product|Category $record): void
    {
        if ($record->delete() && $record->image) {
            Storage::disk('public')->delete($record->image);
        }
    }
}
