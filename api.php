<?php
// --- 0. LOAD ENVIRONMENT VARIABLES ---
function loadEnv($path) {
    if (!file_exists($path)) return;
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0) continue;
        list($name, $value) = explode('=', $line, 2);
        $_ENV[trim($name)] = trim($value);
    }
}
loadEnv(__DIR__ . '/.env');

// --- 1. CONFIG & HEADERS ---
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;

$apiKey = $_ENV['DEEPSEEK_API_KEY'] ?? "";
$dbFile = $_ENV['DB_NAME'] ?? "gitporto.db";
$user = isset($_GET['user']) ? trim($_GET['user']) : null;
$action = isset($_GET['action']) ? $_GET['action'] : 'fetch';

// --- 2. DATABASE ---
try {
    $db = new PDO("sqlite:$dbFile");
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec("CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, password TEXT)");
    $db->exec("CREATE TABLE IF NOT EXISTS cache (id TEXT PRIMARY KEY, content TEXT)");
} catch (Exception $e) {
    echo json_encode(['error' => 'DB Error: ' . $e->getMessage()]); exit;
}

// --- 3. HELPER FUNCTIONS ---

function getCache($key) {
    global $db;
    $stmt = $db->prepare("SELECT content FROM cache WHERE id = ?");
    $stmt->execute([$key]);
    return $stmt->fetchColumn();
}

function setCache($key, $content) {
    global $db;
    $stmt = $db->prepare("INSERT OR REPLACE INTO cache (id, content) VALUES (?, ?)");
    $stmt->execute([$key, $content]);
}

function askAI($prompt, $apiKey) {
    if (empty($apiKey)) return null;
    $ch = curl_init('https://api.deepseek.com/chat/completions');
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true, 
        CURLOPT_POST => true, 
        CURLOPT_SSL_VERIFYPEER => false,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json', 
            "Authorization: Bearer $apiKey"
        ],
        CURLOPT_POSTFIELDS => json_encode([
            "model" => "deepseek-chat",
            "messages" => [
                [
                    "role" => "system", 
                    "content" => "You are a professional developer writing your own bio. Write in the FIRST PERSON ('I', 'My'). Start with 'Hello, my name is...'. Write exactly 1 short paragraphs. Keep it professional, engaging, and based on the provided GitHub data."
                ],
                ["role" => "user", "content" => $prompt]
            ],
            "temperature" => 0.7
        ])
    ]);
    $res = curl_exec($ch);
    $json = json_decode($res, true);
    return $json['choices'][0]['message']['content'] ?? null;
}

// Ambil input JSON
$input = json_decode(file_get_contents('php://input'), true);

if (!$user) { echo json_encode(['error' => 'User required']); exit; }

switch ($action) {
    case 'create':
        $stmt = $db->prepare("SELECT username FROM users WHERE username = ?");
        $stmt->execute([$user]);
        if ($stmt->fetch()) {
            echo json_encode(['success' => false, 'error' => 'Username taken']);
        } else {
            $pass = password_hash($input['password'], PASSWORD_DEFAULT);
            $stmt = $db->prepare("INSERT INTO users (username, password) VALUES (?, ?)");
            $stmt->execute([$user, $pass]);
            echo json_encode(['success' => true]);
        }
        break;

    case 'verify':
        $stmt = $db->prepare("SELECT password FROM users WHERE username = ?");
        $stmt->execute([$user]);
        $hashed = $stmt->fetchColumn();
        $res = ($hashed && password_verify($input['password'], $hashed));
        echo json_encode(['success' => $res]);
        break;

    case 'save_edit':
        $stmt = $db->prepare("SELECT password FROM users WHERE username = ?");
        $stmt->execute([$user]);
        $hashed = $stmt->fetchColumn();
        if ($hashed && password_verify($input['password'], $hashed)) {
            $stmt = $db->prepare("INSERT OR REPLACE INTO cache (id, content) VALUES (?, ?)");
            $stmt->execute([$input['key'] . "_" . $user, $input['content']]);
            echo json_encode(['success' => true]);
        } else {
            echo json_encode(['success' => false, 'error' => 'Auth failed']);
        }
        break;

    case 'fetch':
        // GitHub Profile
        $stmt = $db->prepare("SELECT content FROM cache WHERE id = ?");
        $stmt->execute(["gh_p_" . $user]);
        $ghP = $stmt->fetchColumn();
        if (!$ghP) {
            $ch = curl_init("https://api.github.com/users/$user");
            curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_USERAGENT => 'GP', CURLOPT_SSL_VERIFYPEER => false]);
            $ghP = curl_exec($ch);
            $stmt = $db->prepare("INSERT OR REPLACE INTO cache (id, content) VALUES (?, ?)");
            $stmt->execute(["gh_p_" . $user, $ghP]);
        }
        $profile = json_decode($ghP, true);

        // GitHub Repos
        $stmt = $db->prepare("SELECT content FROM cache WHERE id = ?");
        $stmt->execute(["gh_r_" . $user]);
        $ghR = $stmt->fetchColumn();
        if (!$ghR) {
            $ch = curl_init("https://api.github.com/users/$user/repos?sort=pushed&per_page=10");
            curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_USERAGENT => 'GP', CURLOPT_SSL_VERIFYPEER => false]);
            $ghR = curl_exec($ch);
            $stmt = $db->prepare("INSERT OR REPLACE INTO cache (id, content) VALUES (?, ?)");
            $stmt->execute(["gh_r_" . $user, $ghR]);
        }
        $repos = json_decode($ghR, true);

        // --- LOGIKA AI STORY ---
        $story = getCache("hero-bio_" . $user);

        if (!$story) {
            $repoNames = implode(', ', array_column($repos, 'name'));
            $name = $profile['name'] ?: $user;
            $bio = $profile['bio'] ?? 'a passionate developer';
            
            $prompt = "My name is $name. My current bio is: $bio. Some of my projects include: $repoNames. Write a 1-paragraph introduction about me starting with 'Hello, my name is $name'.";
            
            $aiResponse = askAI($prompt, $apiKey);
            
            if ($aiResponse) {
                $story = $aiResponse;
                $stmt = $db->prepare("INSERT OR REPLACE INTO cache (id, content) VALUES (?, ?)");
                $stmt->execute(["hero-bio_" . $user, $story]);
            } else {
                $story = "Hello, my name is $name. I am a developer working on projects like $repoNames."; 
            }
        }

        // Title & Footer from cache
        $title = getCache("hero-title_" . $user) ?: "Digital Architect & Developer";
        $footer = getCache("footer-text_" . $user) ?: "Let's build the future.";

        echo json_encode([
            'profile' => $profile,
            'repos' => $repos,
            'story' => $story,
            'title' => $title,
            'footer' => $footer
        ]);
        break;
}