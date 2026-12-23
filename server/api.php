<?php
// Netbuster weekly league. Keeps a scrambled Google ID, a manager name and weekly points. No email, no photo.
error_reporting(0); ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8'); header('Access-Control-Allow-Origin: *'); header('Cache-Control: no-store');
date_default_timezone_set('Europe/London');
$cfg = require __DIR__ . '/config.php';
function out($d, $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['error' => 'post only'], 405);
$raw = file_get_contents('php://input', false, null, 0, 8192); $in = json_decode($raw, true); if (!is_array($in)) out(['error' => 'bad request'], 400);

try {
  $db = new PDO(getenv('NB_DB') ?: $cfg['db'], $cfg['db_user'], $cfg['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $lite = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite'; if ($lite) $db->exec('PRAGMA busy_timeout=4000');
  $auto = $lite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT AUTO_INCREMENT PRIMARY KEY';
  $db->exec("CREATE TABLE IF NOT EXISTS nb_users (id $auto, gid VARCHAR(64) UNIQUE, name VARCHAR(12), token VARCHAR(64), made INT)");
  $db->exec("CREATE TABLE IF NOT EXISTS nb_scores (id $auto, user INT, week INT, pts INT, pack VARCHAR(1), at INT)");
  if ($lite) $db->exec('CREATE INDEX IF NOT EXISTS nb_wk ON nb_scores (week, user)');
} catch (Throwable $e) { out(['error' => 'database not ready'], 500); }
function q($sql, $p = []) { global $db; $s = $db->prepare($sql); $s->execute($p); return $s; }

$week = intdiv(intdiv(gmmktime(0, 0, 0, (int)date('n'), (int)date('j'), (int)date('Y')), 86400) + 3, 7); // Monday to Sunday, UK time
function name_($n) {
  $n = trim(substr(preg_replace('/[^A-Za-z0-9 ]/', '', (string)$n), 0, 12)); $flat = strtolower(strtr(str_replace(' ', '', $n), '013457', 'oieast'));
  foreach (['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'rape', 'nazi', 'hitler', 'paki', 'wank', 'slut', 'whore', 'penis', 'pussy', 'porn', 'kike', 'spastic', 'retard', 'admin', 'netbuster'] as $b) if (str_contains($flat, $b)) return 'Manager';
  return $n === '' ? 'Manager' : $n;
}
function b64($s) { return base64_decode(strtr($s, '-_', '+/')); }
// Checks the sign-in token really came from Google, was made for this app, and hasn't expired.
function google($jwt, $aud) {
  $p = explode('.', (string)$jwt); if (count($p) !== 3 || !$aud) return null;
  $h = json_decode(b64($p[0]), true); $c = json_decode(b64($p[1]), true); if (($h['alg'] ?? '') !== 'RS256') return null;
  $f = __DIR__ . '/data/google-keys.json'; $keys = is_file($f) && time() - filemtime($f) < 3600 * 6 ? json_decode(file_get_contents($f), true) : null;
  if (!isset($keys[$h['kid'] ?? ''])) {
    $ch = curl_init(getenv('NB_CERTS') ?: 'https://www.googleapis.com/oauth2/v1/certs'); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8]);
    $k = json_decode((string)curl_exec($ch), true); if (is_array($k)) { $keys = $k; file_put_contents($f, json_encode($k)); }
  }
  $pem = $keys[$h['kid'] ?? ''] ?? null; if (!$pem || openssl_verify("$p[0].$p[1]", b64($p[2]), $pem, OPENSSL_ALGO_SHA256) !== 1) return null;
  if (($c['aud'] ?? '') !== $aud || !in_array($c['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true) || ($c['exp'] ?? 0) < time() || empty($c['sub'])) return null;
  return $c['sub'];
}

$a = $in['a'] ?? '';
if ($a === 'login') {
  $aud = getenv('NB_AUD') ?: $cfg['google_client_id']; $sub = google($in['cred'] ?? '', $aud); if (!$sub) out(['error' => 'sign-in not accepted'], 401);
  $gid = hash('sha256', $aud . '|' . $sub); $tok = bin2hex(random_bytes(24)); $name = name_($in['name'] ?? '');
  $u = q('SELECT id FROM nb_users WHERE gid=?', [$gid])->fetch();
  if ($u) q('UPDATE nb_users SET token=?, name=? WHERE id=?', [hash('sha256', $tok), $name, $u['id']]); else q('INSERT INTO nb_users (gid,name,token,made) VALUES (?,?,?,?)', [$gid, $name, hash('sha256', $tok), time()]);
  out(['t' => $tok, 'name' => $name]);
}
$u = q('SELECT id,name FROM nb_users WHERE token=?', [hash('sha256', (string)($in['t'] ?? ''))])->fetch(); if (!$u) out(['error' => 'signed out'], 401); $id = (int)$u['id'];
switch ($a) {
  case 'score':
    $pts = filter_var($in['pts'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 1200]]); $k = $in['k'] ?? '';
    if ($pts === false || !is_string($k) || !preg_match('/^[A-Z]$/', $k)) out(['error' => 'bad score'], 400);
    if (($in['w'] ?? 0) !== $week) out(['error' => 'old week'], 409);
    if (q('SELECT COUNT(*) c FROM nb_scores WHERE user=? AND at>?', [$id, time() - 86400])->fetch()['c'] >= 100) out(['error' => 'limit reached'], 429);
    q('INSERT INTO nb_scores (user,week,pts,pack,at) VALUES (?,?,?,?,?)', [$id, $week, $pts, $k, time()]); out(['ok' => 1]);
  case 'table':
    $by = []; foreach (q('SELECT s.user,s.pts,u.name FROM nb_scores s JOIN nb_users u ON u.id=s.user WHERE s.week=? ORDER BY s.pts DESC, s.id', [$week]) as $r) { $x = &$by[$r['user']]; $x ??= ['n' => $r['name'], 's' => 0, 'pts' => 0]; if ($x['s'] < 3) $x['pts'] += (int)$r['pts']; $x['s']++; unset($x); }
    uasort($by, fn($x, $y) => $y['pts'] - $x['pts'] ?: $x['s'] - $y['s']); $rows = []; $p = 0;
    foreach ($by as $uid => $x) { $p++; if ($p <= 100 || $uid === $id) $rows[] = ['p' => $p] + $x + ['me' => $uid === $id]; }
    out(['rows' => $rows, 'total' => count($by), 'week' => $week]);
  case 'name': q('UPDATE nb_users SET name=? WHERE id=?', [name_($in['name'] ?? ''), $id]); out(['ok' => 1]);
  case 'delete': q('DELETE FROM nb_scores WHERE user=?', [$id]); q('DELETE FROM nb_users WHERE id=?', [$id]); out(['ok' => 1]);
}
out(['error' => 'unknown request'], 400);
