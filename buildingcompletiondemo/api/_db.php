<?php
/** Building Completion : base SQLite commune au suivi, au catalogue et au back-office (PHP 8, PDO SQLite, disponible sur LWS). */
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_db.php') { http_response_code(404); exit; }

const BC_DATA = __DIR__ . '/../data';
$BC = require BC_DATA . '/config.php';
date_default_timezone_set($BC['timezone'] ?? 'Africa/Douala');

function bc_db(): PDO {
  static $db = null;
  if ($db) return $db;
  $db = new PDO('sqlite:' . BC_DATA . '/building-completion.sqlite', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  $db->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;');
  $db->exec(<<<SQL
    CREATE TABLE IF NOT EXISTS visites (id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, jour TEXT NOT NULL, type TEXT NOT NULL,
      page TEXT, chemin TEXT, article TEXT, origine TEXT, source TEXT, visiteur TEXT, appareil TEXT);
    CREATE INDEX IF NOT EXISTS visites_jour ON visites(jour);
    CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, canal TEXT NOT NULL, article TEXT, article_titre TEXT,
      service TEXT, page TEXT, emplacement TEXT, entree TEXT, source TEXT, nom TEXT, tel TEXT, consentement INTEGER DEFAULT 0,
      origine TEXT, visiteur TEXT, statut TEXT DEFAULT 'nouveau', note TEXT);
    CREATE INDEX IF NOT EXISTS contacts_ts ON contacts(ts);
    CREATE TABLE IF NOT EXISTS articles (id TEXT PRIMARY KEY, cat TEXT NOT NULL, titre TEXT NOT NULL, accroche TEXT, description TEXT,
      details TEXT, prefixe TEXT, prix INTEGER, unite TEXT, image TEXT, actif INTEGER DEFAULT 1, ordre INTEGER DEFAULT 0, maj INTEGER);
    CREATE TABLE IF NOT EXISTS reglages (k TEXT PRIMARY KEY, v TEXT);
  SQL);
  // premier lancement : le catalogue publié (data/catalogue.json) devient le contenu de départ du back-office
  if (!(int)$db->query('SELECT COUNT(*) FROM articles')->fetchColumn() && is_file(BC_DATA . '/catalogue.json')
      && !bc_get('catalogue_init')) {
    $ins = $db->prepare('INSERT INTO articles (id,cat,titre,accroche,description,details,prefixe,prix,unite,image,actif,ordre,maj) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
    foreach (json_decode(file_get_contents(BC_DATA . '/catalogue.json'), true) ?: [] as $c)
      $ins->execute([$c['id'], $c['cat'], $c['titre'], $c['accroche'] ?? '', $c['description'] ?? '', json_encode($c['details'] ?? [], JSON_UNESCAPED_UNICODE),
        $c['prefixe'] ?? '', $c['prix'] ?? null, $c['unite'] ?? '', $c['image'] ?? '', $c['actif'] ?? 1, $c['ordre'] ?? 0, time()]);
    bc_set('catalogue_init', '1');
  }
  return $db;
}
function bc_get(string $k): ?string { $s = bc_db()->prepare('SELECT v FROM reglages WHERE k=?'); $s->execute([$k]); $v = $s->fetchColumn(); return $v === false ? null : $v; }
function bc_set(string $k, string $v): void { bc_db()->prepare('INSERT INTO reglages (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')->execute([$k, $v]); }

/** Identifiant anonyme du visiteur : empreinte de l'IP et du navigateur avec un sel qui change chaque jour. L'IP n'est jamais stockée. */
function bc_visitor(): string {
  $jour = date('Y-m-d');
  $sel = bc_get('sel_' . $jour);
  if (!$sel) {
    $sel = bin2hex(random_bytes(16));
    bc_set('sel_' . $jour, $sel);
    bc_db()->prepare("DELETE FROM reglages WHERE k LIKE 'sel_%' AND k <> ?")->execute(['sel_' . $jour]);
  }
  return substr(hash('sha256', $sel . ($_SERVER['REMOTE_ADDR'] ?? '') . ($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 16);
}
function bc_device(): string {
  $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
  if (preg_match('/iPad|Tablet/i', $ua)) return 'tablette';
  return preg_match('/Mobi|Android|iPhone/i', $ua) ? 'mobile' : 'ordinateur';
}
function bc_is_bot(): bool { return (bool)preg_match('/bot|crawl|spider|slurp|facebookexternalhit|preview|monitor|curl|wget|python|headless/i', $_SERVER['HTTP_USER_AGENT'] ?? ''); }

/** Purge automatique selon les durées de config.php (lancée au plus une fois par jour). */
function bc_purge(array $BC): void {
  if (bc_get('purge') === date('Y-m-d')) return;
  bc_set('purge', date('Y-m-d'));
  bc_db()->prepare('DELETE FROM visites WHERE ts < ?')->execute([strtotime('-' . (int)$BC['keep_visits_months'] . ' months')]);
  bc_db()->prepare('DELETE FROM contacts WHERE ts < ?')->execute([strtotime('-' . (int)$BC['keep_contacts_months'] . ' months')]);
}
function bc_catalogue(bool $all = false): array {
  $rows = bc_db()->query('SELECT * FROM articles' . ($all ? '' : ' WHERE actif=1') . ' ORDER BY ordre, titre')->fetchAll();
  foreach ($rows as &$r) { $r['details'] = json_decode($r['details'] ?: '[]', true) ?: []; $r['prix'] = $r['prix'] === null ? null : (int)$r['prix']; $r['actif'] = (int)$r['actif']; $r['ordre'] = (int)$r['ordre']; }
  return $rows;
}
