<?php
/** Building Completion : reçoit les pages vues, les fiches consultées et les clics de contact envoyés par assets/site.js. */
require __DIR__ . '/_db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{}'); }
// uniquement depuis le site lui-même
$host = $_SERVER['HTTP_HOST'] ?? '';
$orig = parse_url($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''), PHP_URL_HOST);
if ($orig && $host && strcasecmp($orig, preg_replace('/:\d+$/', '', $host)) !== 0) { http_response_code(403); exit('{}'); }
if (bc_is_bot()) exit('{}');
session_name('bcadmin'); if (!empty($_COOKIE['bcadmin'])) { session_start(['read_and_close' => true]); if (!empty($BC['ignore_admin']) && !empty($_SESSION['admin'])) exit('{}'); }

$d = json_decode(file_get_contents('php://input', false, null, 0, 8192), true);
if (!is_array($d)) { http_response_code(400); exit('{}'); }
$s = fn($k, $max = 120) => mb_substr(trim(strip_tags((string)($d[$k] ?? ''))), 0, $max);
$code = fn($k) => preg_replace('/[^A-Za-z0-9_-]/', '', $s($k, 40));

// limite anti-abus : 300 évènements par heure et par visiteur
$v = bc_visitor();
$n = bc_db()->prepare('SELECT COUNT(*) FROM visites WHERE visiteur=? AND ts>?'); $n->execute([$v, time() - 3600]);
if ($n->fetchColumn() > 300) { http_response_code(429); exit('{}'); }

$origine = parse_url($s('ref', 300), PHP_URL_HOST) ?: '';
if ($origine && strcasecmp($origine, preg_replace('/:\d+$/', '', $host)) === 0) $origine = '';   // navigation interne
$type = $s('t', 12);

if ($type === 'vue' || $type === 'article') {
  bc_db()->prepare('INSERT INTO visites (ts,jour,type,page,chemin,article,origine,source,visiteur,appareil) VALUES (?,?,?,?,?,?,?,?,?,?)')
    ->execute([time(), date('Y-m-d'), $type, $code('page'), $s('path', 160), $code('article'), $origine, $s('source', 60), $v, bc_device()]);
} elseif ($type === 'contact') {
  $canal = in_array($s('canal'), ['whatsapp', 'appel', 'mail'], true) ? $s('canal') : 'autre';
  $consent = (int)!empty($d['consentement']);
  // sans consentement, on n'enregistre ni le nom ni le numéro
  $nom = $consent ? $s('nom', 80) : ''; $tel = $consent ? preg_replace('/[^0-9+ ().-]/', '', $s('tel', 30)) : '';
  bc_db()->prepare('INSERT INTO contacts (ts,canal,article,article_titre,service,page,emplacement,entree,source,nom,tel,consentement,origine,visiteur) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([time(), $canal, $code('article'), $s('article_titre', 120), $code('service'), $code('page'), $code('emplacement'), $code('entree'), $s('source', 60), $nom, $tel, $consent, $code('origine'), $v]);
  // alerte e-mail à la direction quand la personne a laissé ses coordonnées
  if ($nom && $tel && !empty($BC['alert_email'])) {
    $quoi = $s('article_titre', 120) ?: ($code('service') ?: 'contact général');
    $txt = "Nouveau contact sur le site\n\nNom : $nom\nTéléphone : $tel\nCanal : $canal\nIntérêt : $quoi\nDate : " . date('d/m/Y H:i') . "\n\nJournal complet : https://" . $host . "/admin/?v=contacts";
    @mail($BC['alert_email'], '=?UTF-8?B?' . base64_encode("[Site] $nom · $canal · $quoi") . '?=', $txt,
      "From: Building Completion <{$BC['alert_email']}>\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8");
  }
}
bc_purge($BC);
echo '{"ok":true}';
