# Forma — E-commerce management system

Laravel 12 provides the REST API and serves a React 19 dashboard. See [README-AR.md](README-AR.md) for Windows instructions, MySQL configuration and a walkthrough in Arabic.

## Local setup

Use PHP 8.2+ with the standard Laravel extensions, SQLite PDO and fileinfo. Enable GD for the upload tests. On Windows, run START-WINDOWS.bat. On other platforms, run the following in the project directory. Skip the first command if vendor is already present.

```shell
composer install
php setup.php
php artisan serve
```

Open http://127.0.0.1:8000. The local setup generates a unique key, migrates the database and seeds an empty store. The release ZIP includes compiled React assets. To rebuild after cloning from Git or editing the source, use Node 22.12+, run `npm ci` and `npm run build`. For live changes, run `npm run dev` alongside the PHP server.

## Implementation guide

| Task | Implementation |
| --- | --- |
| Tables and foreign keys | database/migrations, app/Models |
| CRUD, validation, missing records and pagination | routes/api.php, app/Http/Controllers, bootstrap/app.php |
| Product and category uploads | app/Services/CatalogImages.php, public disk, routes/web.php |
| Connected JSON and totals | app/Http/Resources, Order::totalCents, OrderItem::subtotalCents |
| Dashboard | DashboardController, resources/js/Dashboard.jsx |
| Sample records | database/factories, database/seeders/DatabaseSeeder.php |
| React Router, context and Axios | resources/js/main.jsx, ui.jsx, api.js, Records.jsx and Editor.jsx |
| API checks | tests/Feature/StoreApiTest.php and docs/Forma.postman_collection.json |

## API contract

Each collection supports GET and POST. Append /{id} for GET, PUT, PATCH and DELETE. Requests can send JSON with Accept set to application/json. Collections return data, links and meta. Single resources return data. Responses use 200 for reads and updates, 201 for creates, 204 for deletes, 404 for missing records, 409 for relational conflicts and 422 for invalid inputs.

| Collection | Create fields | Optional fields and filters |
| --- | --- | --- |
| /api/users | name, unique email, password of 8–72 characters | Omit password to keep it on update. A single user includes orders. |
| /api/categories | unique name | description, image |
| /api/products | name, category_id, price | description, image. Filter by category_id. |
| /api/orders | user_id | status, items on create. Filter by status or user_id. |
| /api/order-items | order_id, product_id, quantity from 1 to 9999 | Filter by order_id. A product appears once per order. |

All lists accept page, per_page (1–100, default 10) and search. Products and categories accept JPEG, PNG or WebP files up to 2 MB. Use multipart POST and include _method=PATCH for file replacements. Omitting the file preserves the current upload. Records with dependent data must be unlinked before deletion. Removing an order deletes its lines.

An order can start empty or include items. For example, given matching IDs, send this body to POST /api/orders.

```json
{
  "user_id": 1,
  "status": "pending",
  "items": [
    {"product_id": 1, "quantity": 2},
    {"product_id": 2, "quantity": 1}
  ]
}
```

Order creation is transactional. Update line items separately through /api/order-items. The server captures the product price and ignores client-supplied line prices. Changing the quantity keeps the stored price. Selecting a different product captures the new product’s price. The UI displays USD.

GET /api/dashboard returns total_users, total_categories, total_products, total_orders, total_revenue, latest_orders, daily_revenue and top_products. Revenue is gross order value across pending, processing and completed orders. The latest five are sorted by creation time then ID. The graph groups daily values in UTC.

## Checks and scope

Run `php artisan test` for isolated SQLite tests. Import the Postman collection and run its folders in order against a local demo. The collection stores IDs from successful requests, checks the calculated order total, then removes the records it created. The browser UI covers image uploads and previews.

This educational app has no authentication or authorization layer. Keep the server bound to localhost and use sample data.
