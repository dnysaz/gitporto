<?php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Jika file asli ada (seperti api.php, user.js, gambar), layani langsung
if (file_exists(__DIR__ . $uri) && !is_dir(__DIR__ . $uri)) {
    return false;
}

// Jika URL adalah root, tampilkan landing page
if ($uri == '/' || $uri == '/index.html') {
    include 'index.html';
} 
// Jika URL adalah path (misal /dnysaz), arahkan ke user.html
else {
    $_GET['user'] = ltrim($uri, '/');
    include 'user.html';
}