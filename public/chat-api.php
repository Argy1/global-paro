<?php
// Chat proxy for the Global PARO assistant. Keeps the AI API key on the server.
//
// The key is NOT in the repository. Create this file once on the server, outside public_html:
//   /domains/globalparo.com/chat-config.php   (i.e. one level above public_html)
//
//   <?php
//   return [
//     'provider' => 'anthropic',            // 'anthropic' or 'openai' (any OpenAI-compatible API, e.g. Gemini)
//     'api_key'  => 'PASTE_KEY_HERE',
//     'model'    => 'claude-haiku-5-5',     // e.g. 'gemini-2.5-flash' for Gemini
//     'base_url' => '',                     // openai only. Gemini: https://generativelanguage.googleapis.com/v1beta/openai
//   ];
//
// Request:  POST { "messages": [{ "role": "user", "content": "..." }], "lang": "en" | "id" }
// Response: text/event-stream in the OpenAI chunk format the widget already parses.

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: content-type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function fail(int $status, string $message, ?string $detail = null): void {
    http_response_code($status);
    header('Content-Type: application/json');
    // `detail` is the AI provider's own error text (never the API key); the widget only shows `error`.
    echo json_encode($detail === null ? ['error' => $message] : ['error' => $message, 'detail' => $detail]);
    exit;
}

function provider_detail(string $raw): string {
    $d = json_decode($raw, true);
    $msg = $d['error']['message'] ?? ($d[0]['error']['message'] ?? $raw);
    return mb_substr((string) $msg, 0, 300);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    fail(405, 'Method not allowed');
}

$configPath = __DIR__ . '/../chat-config.php';
if (!is_file($configPath)) {
    fail(503, 'Layanan AI belum dikonfigurasi. Silakan hubungi support.');
}
$config = require $configPath;
if (empty($config['api_key']) || empty($config['provider'])) {
    fail(503, 'Layanan AI belum dikonfigurasi. Silakan hubungi support.');
}

// Rate limit: 20 requests per minute per IP.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = sys_get_temp_dir() . '/gp_chat_' . md5($ip);
$now = time();
$hits = is_file($bucket) ? array_filter(array_map('intval', explode(',', (string) file_get_contents($bucket))), fn($t) => $t > $now - 60) : [];
if (count($hits) >= 20) {
    fail(429, 'Terlalu banyak permintaan, coba lagi nanti.');
}
$hits[] = $now;
@file_put_contents($bucket, implode(',', $hits));

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body) || !isset($body['messages']) || !is_array($body['messages'])) {
    fail(400, 'Invalid request');
}

$messages = [];
foreach (array_slice($body['messages'], -20) as $m) {
    $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
    $content = is_string($m['content'] ?? null) ? mb_substr($m['content'], 0, 2000) : '';
    if ($content !== '') {
        $messages[] = ['role' => $role, 'content' => $content];
    }
}
if (!$messages || $messages[0]['role'] !== 'user') {
    fail(400, 'Invalid request');
}

$system = (string) file_get_contents(__DIR__ . '/chat/system-prompt.txt');
$system .= (($body['lang'] ?? 'en') === 'id')
    ? "\n\nIMPORTANT: The user has selected Indonesian. You MUST respond ONLY in Bahasa Indonesia, regardless of what language the user writes in. Use natural, professional, and friendly Indonesian."
    : "\n\nIMPORTANT: The user has selected English. You MUST respond ONLY in English, regardless of what language the user writes in. Use natural, professional, and friendly English.";

if ($config['provider'] === 'anthropic') {
    $url = 'https://api.anthropic.com/v1/messages';
    $headers = ['x-api-key: ' . $config['api_key'], 'anthropic-version: 2023-06-01', 'content-type: application/json'];
    $payload = ['model' => $config['model'] ?? 'claude-haiku-5-5', 'max_tokens' => 1024, 'system' => $system, 'messages' => $messages];
} else {
    $url = rtrim($config['base_url'] ?: 'https://api.openai.com/v1', '/') . '/chat/completions';
    $headers = ['Authorization: Bearer ' . $config['api_key'], 'content-type: application/json'];
    $payload = ['model' => $config['model'] ?? 'gpt-4o-mini', 'messages' => array_merge([['role' => 'system', 'content' => $system]], $messages)];
}

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 45,
]);
$raw = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($raw === false) {
    fail(502, 'Gagal menghubungi AI', 'curl: ' . $curlError);
}
if ($status === 429) {
    fail(429, 'Terlalu banyak permintaan, coba lagi nanti.', provider_detail($raw));
}
if ($status === 401 || $status === 402 || $status === 403) {
    error_log('chat-api: provider auth/billing error ' . $status . ' ' . substr($raw, 0, 300));
    fail(402, 'Layanan AI sedang tidak tersedia. Silakan hubungi support.', 'HTTP ' . $status . ': ' . provider_detail($raw));
}
if ($status < 200 || $status >= 300) {
    error_log('chat-api: provider error ' . $status . ' ' . substr($raw, 0, 300));
    fail(500, 'Gagal menghubungi AI', 'HTTP ' . $status . ': ' . provider_detail($raw));
}

$data = json_decode($raw, true);
$text = $config['provider'] === 'anthropic'
    ? ($data['content'][0]['text'] ?? '')
    : ($data['choices'][0]['message']['content'] ?? '');
if ($text === '') {
    fail(500, 'Gagal menghubungi AI', 'Empty answer: ' . mb_substr($raw, 0, 300));
}

header('Content-Type: text/event-stream');
header('X-Accel-Buffering: no');
echo 'data: ' . json_encode(['choices' => [['delta' => ['content' => $text]]]], JSON_UNESCAPED_UNICODE) . "\n\n";
echo "data: [DONE]\n\n";
