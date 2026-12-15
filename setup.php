<?php

// Initialize the local demo without overwriting an existing key or resetting data.
if (PHP_SAPI !== 'cli') {
    exit(1);
}

chdir(__DIR__);
if (PHP_VERSION_ID < 80200) {
    fwrite(STDERR, "PHP 8.2 or newer is required.\n");
    exit(1);
}
if (! is_file('vendor/autoload.php')) {
    fwrite(STDERR, "Run composer install in this directory first.\n");
    exit(1);
}
if (! file_exists('.env') && ! copy('.env.example', '.env')) {
    fwrite(STDERR, "Could not create .env. Check folder permissions.\n");
    exit(1);
}

require 'vendor/autoload.php';

$settings = Dotenv\Dotenv::parse(file_get_contents('.env'));
$driver = $settings['DB_CONNECTION'] ?? 'sqlite';
$extensions = ['fileinfo', 'mbstring', 'openssl', 'pdo_'.$driver, 'dom', 'xml'];
foreach ($extensions as $extension) {
    if (! extension_loaded($extension)) {
        fwrite(STDERR, "Enable {$extension} in ".php_ini_loaded_file()." and try again.\n");
        exit(1);
    }
}
if ($driver === 'sqlite' && ! file_exists('database/database.sqlite')) {
    touch('database/database.sqlite');
}

function artisan(string $command): void
{
    passthru(escapeshellarg(PHP_BINARY).' artisan '.$command, $status);
    if ($status !== 0) {
        exit($status);
    }
}

if (empty($settings['APP_KEY'])) {
    artisan('key:generate');
}
artisan('migrate --seed --no-interaction');
echo "Ready. Start the app with php artisan serve.\n";
