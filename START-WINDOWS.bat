@echo off
setlocal
cd /d "%~dp0"
set "PHP_EXE=php"
where php >nul 2>nul
if errorlevel 1 (
    if not exist "C:\xampp\php\php.exe" (
        echo Install PHP 8.2 or later or add PHP to PATH.
        goto failed
    )
    set "PHP_EXE=C:\xampp\php\php.exe"
)
if not exist "vendor\autoload.php" (
    call composer install --no-interaction --prefer-dist
    if errorlevel 1 goto failed
)
"%PHP_EXE%" setup.php
if errorlevel 1 goto failed
echo Open http://127.0.0.1:8000 in your browser. Keep this window open.
"%PHP_EXE%" artisan serve --host=127.0.0.1 --port=8000
if errorlevel 1 goto failed
exit /b 0
:failed
echo Setup stopped. See the message above and README-AR.md
pause
exit /b 1
