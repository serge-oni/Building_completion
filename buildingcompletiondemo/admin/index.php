<?php
/**
 * Building Completion : back-office privé.
 * Visites, pages vues, fiches les plus consultées, journal des contacts (WhatsApp, appel, e-mail) et gestion du catalogue.
 * Une seule page PHP, sans dépendance, compatible avec l'hébergement LWS (PHP 8 + SQLite).
 */
require __DIR__ . '/../api/_db.php';

$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('bcadmin');
session_set_cookie_params(['lifetime' => 0, 'path' => rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'])), '/') . '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => $https]);
session_start();
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");

$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
$csrf = $_SESSION['csrf'];
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post && !hash_equals($csrf, $_POST['csrf'] ?? '')) { http_response_code(400); exit('Session expirée, rechargez la page.'); }
$flash = $_SESSION['flash'] ?? ''; unset($_SESSION['flash']);
function go(string $q = '', string $msg = ''): never { if ($msg) $_SESSION['flash'] = $msg; header('Location: ./' . ($q ? '?' . $q : '')); exit; }

$hash = bc_get('admin_hash');
$view = $_GET['v'] ?? 'tableau';

/* ---------------------------------------------------------------- connexion et première installation */
$ipKey = 'echecs_' . substr(hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''), 0, 12);
$fails = array_filter(json_decode(bc_get($ipKey) ?? '[]', true) ?: [], fn($t) => $t > time() - 900);
$err = '';
if (!$hash && $post && ($_POST['a'] ?? '') === 'setup') {
  if ((string)$BC['setup_code'] === '' || !hash_equals((string)$BC['setup_code'], trim($_POST['code'] ?? ''))) $err = "Code d'installation incorrect.";
  elseif (mb_strlen($_POST['pass'] ?? '') < 10) $err = 'Le mot de passe doit contenir au moins 10 caractères.';
  elseif (($_POST['pass'] ?? '') !== ($_POST['pass2'] ?? '')) $err = 'Les deux mots de passe ne correspondent pas.';
  else {
    bc_set('admin_user', mb_substr(trim($_POST['user'] ?? 'direction'), 0, 40) ?: 'direction');
    bc_set('admin_hash', password_hash($_POST['pass'], PASSWORD_DEFAULT));
    session_regenerate_id(true); $_SESSION['admin'] = bc_get('admin_user');
    go('', 'Compte créé. Bienvenue dans votre tableau de bord.');
  }
}
if ($hash && $post && ($_POST['a'] ?? '') === 'login') {
  if (count($fails) >= 5) $err = 'Trop de tentatives. Réessayez dans 15 minutes.';
  elseif (hash_equals((string)bc_get('admin_user'), trim($_POST['user'] ?? '')) && password_verify($_POST['pass'] ?? '', $hash)) {
    bc_set($ipKey, '[]'); session_regenerate_id(true); $_SESSION['admin'] = bc_get('admin_user'); go();
  } else { $fails[] = time(); bc_set($ipKey, json_encode(array_values($fails))); usleep(400000); $err = 'Identifiant ou mot de passe incorrect.'; }
}
if (($_GET['a'] ?? '') === 'logout' && hash_equals($csrf, $_GET['t'] ?? '')) { $_SESSION = []; session_destroy(); header('Location: ./'); exit; }

$LOGO = '<svg viewBox="0 0 904 880" aria-hidden="true"><rect class="lf" x="14" y="14" width="876" height="852" stroke-width="28" fill="none"/><path class="lt" d="M260 62 L445 246 L260 434 Z M260 447 L443 631 L257 820 Z"/><path class="lc" d="M693 103 L351 443 L691 785 L495 436 Z"/></svg>';
function page_open(string $title, string $LOGO, bool $bare = false): void { ?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= htmlspecialchars($title) ?> · Building Completion</title><meta name="robots" content="noindex">
<link rel="icon" href="../assets/monogramme.png">
<script>try{var t=localStorage.getItem('bc-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=JetBrains+Mono:wght@400;500&family=Source+Sans+3:wght@400;600;700&display=swap">
<link rel="stylesheet" href="admin.css"></head><body class="<?= $bare ? 'bare' : '' ?>">
<?php }
$THEME_BTN = '<button class="theme" type="button" aria-label="Changer de thème" onclick="var d=document.documentElement,n=(d.dataset.theme||(matchMedia(\'(prefers-color-scheme: dark)\').matches?\'dark\':\'light\'))===\'dark\'?\'light\':\'dark\';d.dataset.theme=n;try{localStorage.setItem(\'bc-theme\',n)}catch(e){}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4.5"/><path d="M12 7.5v9" /><path d="M12 7.5a4.5 4.5 0 0 1 0 9z" fill="currentColor"/></svg></button>';

if (empty($_SESSION['admin'])) {
  page_open($hash ? 'Connexion' : 'Installation', $LOGO, true); ?>
  <main class="login"><div class="login-card">
    <div class="brand big"><?= $LOGO ?><span>BUILDING COMPLETION<small>Espace direction</small></span></div>
    <?php if ($hash): ?>
      <h1>Connexion</h1>
      <form method="post" class="stack"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="login">
        <label>Identifiant<input name="user" autocomplete="username" required></label>
        <label>Mot de passe<input name="pass" type="password" autocomplete="current-password" required></label>
        <?php if ($err): ?><p class="err"><?= $e($err) ?></p><?php endif; ?>
        <button class="btn primary">Se connecter</button></form>
    <?php else: ?>
      <h1>Créer le compte direction</h1>
      <p class="dim">Première connexion : choisissez votre identifiant et votre mot de passe. Le code d'installation se trouve dans <code>data/config.php</code>.</p>
      <form method="post" class="stack"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="setup">
        <label>Code d'installation<input name="code" required autocomplete="off"></label>
        <label>Identifiant<input name="user" value="direction" required autocomplete="username"></label>
        <label>Mot de passe (10 caractères minimum)<input name="pass" type="password" minlength="10" required autocomplete="new-password"></label>
        <label>Confirmer le mot de passe<input name="pass2" type="password" minlength="10" required autocomplete="new-password"></label>
        <?php if ($err): ?><p class="err"><?= $e($err) ?></p><?php endif; ?>
        <button class="btn primary">Créer mon accès</button></form>
    <?php endif; ?>
    <p class="mono dim foot">Accès réservé · <a href="../">Retour au site</a></p>
  </div><?= $THEME_BTN ?></main></body></html>
<?php exit; }

/* ---------------------------------------------------------------- actions (connecté) */
$db = bc_db();
$CANAUX = ['whatsapp' => 'WhatsApp', 'appel' => 'Appel', 'mail' => 'E-mail', 'autre' => 'Autre'];
$STATUTS = ['nouveau' => 'Nouveau', 'rappele' => 'Rappelé', 'devis' => 'Devis envoyé', 'client' => 'Client', 'sans_suite' => 'Sans suite'];
$CATS = ['prestation' => 'Prestations', 'article' => 'Mobilier et ouvrages', 'formation' => 'Formations'];
$PAGES = ['ACC' => 'Accueil', 'SRV' => 'Services', 'DIA' => 'Diaspora', 'REA' => 'Réalisations', 'MKT' => 'Catalogue', 'APR' => 'À propos', 'CTC' => 'Contact', 'LEG' => 'Mentions légales', '404' => 'Page 404'];
$SERVICES = ['construction' => 'Construction neuve', 'renovation' => 'Rénovation', 'design' => 'Finitions et décoration', 'architecture' => 'Plans et architecture', 'site-planning' => 'Étude de terrain', 'fournitures' => 'Mobilier et fournitures', 'diaspora' => "Projet depuis l'étranger", 'formation' => 'Formation'];

if ($post) {
  $a = $_POST['a'] ?? '';
  if ($a === 'statut' && isset($STATUTS[$_POST['statut'] ?? ''])) { $db->prepare('UPDATE contacts SET statut=?, note=? WHERE id=?')->execute([$_POST['statut'], mb_substr(trim($_POST['note'] ?? ''), 0, 300), (int)$_POST['id']]); go('v=contacts&' . ($_POST['q'] ?? ''), 'Contact mis à jour.'); }
  if ($a === 'suppr_contact') { $db->prepare('DELETE FROM contacts WHERE id=?')->execute([(int)$_POST['id']]); go('v=contacts', 'Contact supprimé définitivement.'); }
  if ($a === 'article') {
    $id = preg_replace('/[^a-z0-9-]/', '', strtolower($_POST['id'] ?: iconv('UTF-8', 'ASCII//TRANSLIT', str_replace(' ', '-', trim($_POST['titre'] ?? '')))));
    $id = trim(preg_replace('/-+/', '-', $id), '-') ?: 'article-' . time();
    $image = preg_replace('/[^a-z0-9_\/.-]/i', '', $_POST['image'] ?? '');
    if (!empty($_FILES['upload']['tmp_name']) && is_uploaded_file($_FILES['upload']['tmp_name'])) {
      $info = @getimagesize($_FILES['upload']['tmp_name']);
      $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$info[2] ?? 0] ?? null;
      if (!$ext || $_FILES['upload']['size'] > 4 * 1024 * 1024) go('v=catalogue&edit=' . $id, 'Image refusée : JPG, PNG ou WebP de 4 Mo maximum.');
      $dir = __DIR__ . '/../uploads/catalogue'; if (!is_dir($dir)) mkdir($dir, 0755, true);
      $name = $id . '-' . substr(bin2hex(random_bytes(4)), 0, 6) . '.' . $ext;
      move_uploaded_file($_FILES['upload']['tmp_name'], "$dir/$name");
      $image = 'uploads/catalogue/' . $name;
    }
    $details = json_encode(array_values(array_filter(array_map('trim', explode("\n", $_POST['details'] ?? '')))), JSON_UNESCAPED_UNICODE);
    $prix = preg_replace('/\D/', '', $_POST['prix'] ?? ''); $prix = $prix === '' ? null : (int)$prix;
    $db->prepare('INSERT INTO articles (id,cat,titre,accroche,description,details,prefixe,prix,unite,image,actif,ordre,maj) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET cat=excluded.cat,titre=excluded.titre,accroche=excluded.accroche,description=excluded.description,details=excluded.details,
      prefixe=excluded.prefixe,prix=excluded.prix,unite=excluded.unite,image=excluded.image,actif=excluded.actif,ordre=excluded.ordre,maj=excluded.maj')
      ->execute([$id, isset($CATS[$_POST['cat'] ?? '']) ? $_POST['cat'] : 'prestation', mb_substr(trim($_POST['titre'] ?? ''), 0, 90), mb_substr(trim($_POST['accroche'] ?? ''), 0, 160),
        mb_substr(trim($_POST['description'] ?? ''), 0, 1200), $details, mb_substr(trim($_POST['prefixe'] ?? ''), 0, 30), $prix, mb_substr(trim($_POST['unite'] ?? ''), 0, 30),
        $image, isset($_POST['actif']) ? 1 : 0, (int)($_POST['ordre'] ?? 0), time()]);
    go('v=catalogue', '« ' . trim($_POST['titre']) . ' » est enregistré. Il apparaît tout de suite sur le site.');
  }
  if ($a === 'suppr_article') { $db->prepare('DELETE FROM articles WHERE id=?')->execute([$_POST['id']]); go('v=catalogue', 'Article supprimé du catalogue.'); }
  if ($a === 'actif') { $db->prepare('UPDATE articles SET actif=1-actif, maj=? WHERE id=?')->execute([time(), $_POST['id']]); go('v=catalogue'); }
  if ($a === 'mdp') {
    if (!password_verify($_POST['old'] ?? '', $hash)) go('v=compte', 'Mot de passe actuel incorrect.');
    if (mb_strlen($_POST['new'] ?? '') < 10 || $_POST['new'] !== ($_POST['new2'] ?? '')) go('v=compte', 'Nouveau mot de passe trop court ou différent de la confirmation.');
    bc_set('admin_hash', password_hash($_POST['new'], PASSWORD_DEFAULT)); go('v=compte', 'Mot de passe modifié.');
  }
}

/* ---------------------------------------------------------------- période */
$jours = in_array((int)($_GET['p'] ?? 30), [1, 7, 30, 90, 365], true) ? (int)($_GET['p'] ?? 30) : 30;
$t0 = strtotime('today') - ($jours - 1) * 86400; $d0 = date('Y-m-d', $t0);
$q = fn($sql, $p = []) => (function () use ($db, $sql, $p) { $s = $db->prepare($sql); $s->execute($p); return $s; })();
$interet = fn($r) => $r['article_titre'] ?: ($SERVICES[$r['service']] ?? ($r['service'] ?: '—'));

/* export CSV du journal */
if ($view === 'contacts' && ($_GET['csv'] ?? '') === '1') {
  header('Content-Type: text/csv; charset=utf-8'); header('Content-Disposition: attachment; filename="contacts-building-completion-' . date('Y-m-d') . '.csv"');
  $o = fopen('php://output', 'w'); fwrite($o, "\xEF\xBB\xBF");
  fputcsv($o, ['Date', 'Heure', 'Nom', 'Téléphone', 'Canal', 'Intérêt', 'Page', 'Emplacement', 'Entrée', 'Source', 'Statut', 'Note'], ';');
  foreach ($q('SELECT * FROM contacts WHERE ts>=? ORDER BY ts DESC', [$t0]) as $r)
    fputcsv($o, [date('d/m/Y', $r['ts']), date('H:i', $r['ts']), $r['nom'], $r['tel'], $CANAUX[$r['canal']] ?? $r['canal'], $interet($r), $PAGES[$r['page']] ?? $r['page'], $r['emplacement'], $PAGES[$r['entree']] ?? $r['entree'], $r['source'], $STATUTS[$r['statut']] ?? $r['statut'], $r['note']], ';');
  exit;
}

$nouveaux = (int)$q("SELECT COUNT(*) FROM contacts WHERE statut='nouveau'")->fetchColumn();
page_open(['tableau' => 'Tableau de bord', 'contacts' => 'Contacts', 'catalogue' => 'Catalogue', 'compte' => 'Compte'][$view] ?? 'Tableau de bord', $LOGO);
$nav = fn($k, $label, $badge = 0) => '<a href="?v=' . $k . '"' . ($view === $k ? ' aria-current="page"' : '') . '>' . $label . ($badge ? ' <b class="badge">' . $badge . '</b>' : '') . '</a>';
$periode = function () use ($jours, $view, $e) {
  $h = '<div class="periode" role="group" aria-label="Période">';
  foreach ([1 => "Aujourd'hui", 7 => '7 jours', 30 => '30 jours', 90 => '90 jours', 365 => '12 mois'] as $k => $l)
    $h .= '<a href="?v=' . $view . '&p=' . $k . '"' . ($k === $jours ? ' aria-current="true"' : '') . '>' . $l . '</a>';
  return $h . '</div>';
};
?>
<header class="top">
  <a class="brand" href="./"><?= $LOGO ?><span>BUILDING COMPLETION<small>Espace direction</small></span></a>
  <nav><?= $nav('tableau', 'Tableau de bord') . $nav('contacts', 'Contacts', $nouveaux) . $nav('catalogue', 'Catalogue') . $nav('compte', 'Compte') ?></nav>
  <div class="tools"><a class="mono dim" href="../" target="_blank">Voir le site ↗</a><?= $THEME_BTN ?><a class="mono" href="?a=logout&t=<?= $csrf ?>">Déconnexion</a></div>
</header>
<main class="wrap">
<?php if ($flash): ?><p class="flash"><?= $e($flash) ?></p><?php endif; ?>

<?php if ($view === 'tableau'):
  $visites = (int)$q("SELECT COUNT(*) FROM (SELECT DISTINCT jour, visiteur FROM visites WHERE jour>=?)", [$d0])->fetchColumn();
  $vues = (int)$q("SELECT COUNT(*) FROM visites WHERE type='vue' AND jour>=?", [$d0])->fetchColumn();
  $fiches = (int)$q("SELECT COUNT(*) FROM visites WHERE type='article' AND jour>=?", [$d0])->fetchColumn();
  $contacts = (int)$q('SELECT COUNT(*) FROM contacts WHERE ts>=?', [$t0])->fetchColumn();
  $ident = (int)$q("SELECT COUNT(*) FROM contacts WHERE ts>=? AND nom<>''", [$t0])->fetchColumn();
  // séries par jour
  $serieV = $serieC = [];
  for ($t = $t0; $t <= strtotime('today'); $t += 86400) { $serieV[date('Y-m-d', $t)] = 0; $serieC[date('Y-m-d', $t)] = 0; }
  foreach ($q("SELECT jour, COUNT(DISTINCT visiteur) n FROM visites WHERE jour>=? GROUP BY jour", [$d0]) as $r) $serieV[$r['jour']] = (int)$r['n'];
  foreach ($q("SELECT ts FROM contacts WHERE ts>=?", [$t0]) as $r) $serieC[date('Y-m-d', $r['ts'])]++;
  $topPages = $q("SELECT page, COUNT(*) n FROM visites WHERE type='vue' AND jour>=? GROUP BY page ORDER BY n DESC LIMIT 8", [$d0])->fetchAll();
  $topArt = $q("SELECT a.id, a.titre, a.image, a.prix, a.prefixe, a.unite,
      (SELECT COUNT(*) FROM visites v WHERE v.type='article' AND v.article=a.id AND v.jour>=?) vues,
      (SELECT COUNT(*) FROM contacts c WHERE c.article=a.id AND c.ts>=?) contacts
    FROM articles a ORDER BY vues DESC, contacts DESC LIMIT 6", [$d0, $t0])->fetchAll();
  $canaux = $q('SELECT canal, COUNT(*) n FROM contacts WHERE ts>=? GROUP BY canal ORDER BY n DESC', [$t0])->fetchAll();
  $origines = $q("SELECT CASE WHEN source<>'' AND source<>'site' THEN source WHEN origine<>'' THEN origine ELSE 'Accès direct' END o, COUNT(DISTINCT jour||visiteur) n FROM visites WHERE type='vue' AND jour>=? GROUP BY o ORDER BY n DESC LIMIT 6", [$d0])->fetchAll();
  $appareils = $q("SELECT appareil, COUNT(DISTINCT jour||visiteur) n FROM visites WHERE jour>=? GROUP BY appareil ORDER BY n DESC", [$d0])->fetchAll();
  $derniers = $q('SELECT * FROM contacts ORDER BY ts DESC LIMIT 6')->fetchAll();
  $bars = function (array $serie, string $cls, string $label) use ($e) {
    $max = max(1, max($serie)); $n = count($serie); $w = 100 / max(1, $n);
    $h = '<svg class="bars ' . $cls . '" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="' . $e($label) . '">';
    $i = 0; foreach ($serie as $jour => $v) { $bh = $v ? max(1.2, 38 * $v / $max) : 0; $h .= '<rect x="' . round($i * $w + $w * .14, 3) . '" y="' . round(40 - $bh, 3) . '" width="' . round($w * .72, 3) . '" height="' . round($bh, 3) . '"><title>' . date('d/m', strtotime($jour)) . ' : ' . $v . '</title></rect>'; $i++; }
    return $h . '</svg><div class="axis mono"><span>' . date('d/m', strtotime(array_key_first($serie))) . '</span><span>max ' . $max . ' / jour</span><span>' . date('d/m', strtotime(array_key_last($serie))) . '</span></div>';
  };
  $list = function (array $rows, callable $label, string $unit = '') use ($e) {
    if (!$rows) return '<p class="empty">Pas encore de données sur cette période.</p>';
    $max = max(array_column($rows, 'n')) ?: 1; $h = '<ul class="rank">';
    foreach ($rows as $r) $h .= '<li><span class="l">' . $e($label($r)) . '</span><span class="v">' . $r['n'] . $unit . '</span><i style="--w:' . round(100 * $r['n'] / $max) . '%"></i></li>';
    return $h . '</ul>';
  };
?>
  <div class="head"><div><p class="mono eyebrow">Tableau de bord</p><h1>Bonjour<?= $_SESSION['admin'] ? ', ' . $e(ucfirst($_SESSION['admin'])) : '' ?>.</h1></div><?= $periode() ?></div>
  <section class="kpis">
    <div class="kpi"><span class="mono">Visites</span><b><?= number_format($visites, 0, ',', ' ') ?></b><small>visiteurs distincts par jour</small></div>
    <div class="kpi"><span class="mono">Pages vues</span><b><?= number_format($vues, 0, ',', ' ') ?></b><small><?= $visites ? number_format($vues / $visites, 1, ',', ' ') : '0' ?> pages par visite</small></div>
    <div class="kpi"><span class="mono">Fiches catalogue ouvertes</span><b><?= number_format($fiches, 0, ',', ' ') ?></b><small>détail d'un article ou d'une prestation</small></div>
    <div class="kpi accent"><span class="mono">Contacts</span><b><?= $contacts ?></b><small><?= $ident ?> avec nom et numéro · <?= $visites ? number_format(100 * $contacts / $visites, 1, ',', ' ') : '0' ?> % des visites</small></div>
  </section>
  <section class="grid2">
    <div class="card"><h2>Visites par jour</h2><?= $bars($serieV, 'neutral', 'Visites par jour') ?></div>
    <div class="card"><h2>Contacts par jour</h2><?= $bars($serieC, 'accent', 'Contacts par jour') ?></div>
  </section>
  <section class="grid3">
    <div class="card span2"><h2>Articles les plus consultés</h2>
      <?php if (!$topArt || !max(array_column($topArt, 'vues') + [0])): ?><p class="empty">Aucune fiche ouverte sur cette période.</p><?php else: ?>
      <table class="tbl"><thead><tr><th>Article</th><th class="r">Fiches vues</th><th class="r">Contacts</th><th class="r">Conversion</th></tr></thead><tbody>
      <?php foreach ($topArt as $r): if (!$r['vues'] && !$r['contacts']) continue; ?><tr><td><span class="thumb" style="background-image:url('<?= $e(str_starts_with($r['image'], 'uploads/') ? '../' . $r['image'] : '../assets/' . $r['image'] . '.webp') ?>')"></span><?= $e($r['titre']) ?></td><td class="r"><?= $r['vues'] ?></td><td class="r"><?= $r['contacts'] ?></td><td class="r"><?= $r['vues'] ? round(100 * $r['contacts'] / $r['vues']) . ' %' : '—' ?></td></tr><?php endforeach; ?>
      </tbody></table><?php endif; ?></div>
    <div class="card"><h2>Canaux de contact</h2><?= $list($canaux, fn($r) => $CANAUX[$r['canal']] ?? $r['canal']) ?></div>
    <div class="card"><h2>Pages consultées</h2><?= $list($topPages, fn($r) => $PAGES[$r['page']] ?? $r['page']) ?></div>
    <div class="card"><h2>Provenance</h2><?= $list($origines, fn($r) => $r['o']) ?></div>
    <div class="card"><h2>Appareils</h2><?= $list($appareils, fn($r) => ucfirst($r['appareil'] ?: 'inconnu')) ?></div>
  </section>
  <section class="card"><div class="head-row"><h2>Derniers contacts</h2><a class="more" href="?v=contacts">Tout le journal →</a></div>
    <?php if (!$derniers): ?><p class="empty">Aucun contact pour l'instant. Chaque clic sur WhatsApp, Appeler ou E-mail apparaîtra ici.</p><?php else: ?>
    <table class="tbl"><thead><tr><th>Date et heure</th><th>Personne</th><th>Canal</th><th>Intérêt</th></tr></thead><tbody>
    <?php foreach ($derniers as $r): ?><tr><td class="mono"><?= date('d/m/Y · H:i', $r['ts']) ?></td><td><?= $r['nom'] ? '<b>' . $e($r['nom']) . '</b><br><a href="tel:' . $e(preg_replace('/[^0-9+]/', '', $r['tel'])) . '">' . $e($r['tel']) . '</a>' : '<span class="dim">Anonyme</span>' ?></td><td><span class="ch ch-<?= $e($r['canal']) ?>"><?= $CANAUX[$r['canal']] ?? $e($r['canal']) ?></span></td><td><?= $e($interet($r)) ?></td></tr><?php endforeach; ?>
    </tbody></table><?php endif; ?></section>

<?php elseif ($view === 'contacts'):
  $canal = isset($CANAUX[$_GET['c'] ?? '']) ? $_GET['c'] : '';
  $seulsId = !empty($_GET['id']);
  $sql = 'SELECT * FROM contacts WHERE ts>=?' . ($canal ? ' AND canal=?' : '') . ($seulsId ? " AND nom<>''" : '') . ' ORDER BY ts DESC LIMIT 500';
  $rows = $q($sql, array_merge([$t0], $canal ? [$canal] : []))->fetchAll();
  $qs = 'p=' . $jours . ($canal ? '&c=' . $canal : '') . ($seulsId ? '&id=1' : '');
?>
  <div class="head"><div><p class="mono eyebrow">Journal des contacts</p><h1>Qui vous a contacté.</h1></div><?= $periode() ?></div>
  <form class="filters" method="get"><input type="hidden" name="v" value="contacts"><input type="hidden" name="p" value="<?= $jours ?>">
    <select name="c" onchange="this.form.submit()"><option value="">Tous les canaux</option><?php foreach ($CANAUX as $k => $l): ?><option value="<?= $k ?>"<?= $k === $canal ? ' selected' : '' ?>><?= $l ?></option><?php endforeach; ?></select>
    <label class="check"><input type="checkbox" name="id" value="1"<?= $seulsId ? ' checked' : '' ?> onchange="this.form.submit()"> Seulement avec nom et numéro</label>
    <a class="btn ghost" href="?v=contacts&csv=1&p=<?= $jours ?>">Exporter (Excel / CSV)</a></form>
  <p class="dim small">Un clic sur WhatsApp, Appeler ou E-mail ne transmet pas l'identité du visiteur. Le nom et le numéro apparaissent quand la personne les a donnés (fenêtre avant contact ou formulaire de devis), avec son accord. Supprimez une ligne si la personne vous le demande.</p>
  <?php if (!$rows): ?><div class="card"><p class="empty">Aucun contact sur cette période.</p></div><?php else: ?>
  <div class="card flush"><table class="tbl contacts"><thead><tr><th>Date et heure</th><th>Personne</th><th>Canal</th><th>Intérêt</th><th>Depuis</th><th>Suivi</th><th></th></tr></thead><tbody>
  <?php foreach ($rows as $r): $tel = preg_replace('/[^0-9+]/', '', $r['tel']); $wa = ltrim(preg_replace('/\D/', '', $r['tel']), '0'); if ($wa && strlen($wa) === 9) $wa = '237' . $wa; ?>
    <tr class="st-<?= $e($r['statut']) ?>">
      <td class="mono"><?= date('d/m/Y', $r['ts']) ?><br><?= date('H:i', $r['ts']) ?></td>
      <td><?php if ($r['nom']): ?><b><?= $e($r['nom']) ?></b><br><a href="tel:<?= $e($tel) ?>"><?= $e($r['tel']) ?></a><?php if ($wa): ?> · <a href="https://wa.me/<?= $e($wa) ?>" target="_blank" rel="noopener">WhatsApp</a><?php endif; else: ?><span class="dim">Anonyme</span><?php endif; ?></td>
      <td><span class="ch ch-<?= $e($r['canal']) ?>"><?= $CANAUX[$r['canal']] ?? $e($r['canal']) ?></span></td>
      <td><?= $e($interet($r)) ?></td>
      <td class="small"><?= $e($PAGES[$r['page']] ?? $r['page']) ?><br><span class="dim"><?= $e(str_replace('_', ' ', $r['emplacement'])) ?><?= $r['source'] && $r['source'] !== 'site' ? ' · ' . $e($r['source']) : '' ?></span></td>
      <td><form method="post" class="suivi"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="statut"><input type="hidden" name="id" value="<?= $r['id'] ?>"><input type="hidden" name="q" value="<?= $e($qs) ?>">
        <select name="statut" onchange="this.form.submit()"><?php foreach ($STATUTS as $k => $l): ?><option value="<?= $k ?>"<?= $k === $r['statut'] ? ' selected' : '' ?>><?= $l ?></option><?php endforeach; ?></select>
        <input name="note" value="<?= $e($r['note']) ?>" placeholder="Note" onchange="this.form.submit()"></form></td>
      <td><form method="post" onsubmit="return confirm('Supprimer définitivement ce contact ?')"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="suppr_contact"><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="icon" title="Supprimer" aria-label="Supprimer">×</button></form></td>
    </tr><?php endforeach; ?>
  </tbody></table></div><?php endif; ?>

<?php elseif ($view === 'catalogue'):
  $items = bc_catalogue(true);
  $edit = null;
  if (isset($_GET['edit'])) { foreach ($items as $it) if ($it['id'] === $_GET['edit']) $edit = $it; if (!$edit) $edit = ['id' => '', 'cat' => 'prestation', 'titre' => '', 'accroche' => '', 'description' => '', 'details' => [], 'prefixe' => 'À partir de', 'prix' => null, 'unite' => '', 'image' => '', 'actif' => 1, 'ordre' => count($items) + 1]; }
  $assets = array_map(fn($f) => basename($f, '.webp'), glob(__DIR__ . '/../assets/*.webp') ?: []);
  $img = fn($i) => str_starts_with($i, 'uploads/') ? '../' . $i : '../assets/' . $i . '.webp';
?>
  <div class="head"><div><p class="mono eyebrow">Catalogue</p><h1><?= $edit ? ($edit['id'] ? 'Modifier un article.' : 'Nouvel article.') : 'Vos articles et prestations.' ?></h1></div>
    <?php if (!$edit): ?><a class="btn primary" href="?v=catalogue&edit=">+ Ajouter un article</a><?php endif; ?></div>
  <?php if ($edit): ?>
  <form class="card editor" method="post" enctype="multipart/form-data"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="article"><input type="hidden" name="id" value="<?= $e($edit['id']) ?>">
    <div class="ed-grid">
      <div class="stack">
        <label>Titre<input name="titre" value="<?= $e($edit['titre']) ?>" required maxlength="90"></label>
        <label>Catégorie<select name="cat"><?php foreach ($CATS as $k => $l): ?><option value="<?= $k ?>"<?= $k === $edit['cat'] ? ' selected' : '' ?>><?= $l ?></option><?php endforeach; ?></select></label>
        <label>Accroche (une phrase, visible sur la carte)<input name="accroche" value="<?= $e($edit['accroche']) ?>" maxlength="160"></label>
        <label>Description (visible dans la fiche)<textarea name="description" rows="4" maxlength="1200"><?= $e($edit['description']) ?></textarea></label>
        <label>Points forts (un par ligne)<textarea name="details" rows="3"><?= $e(implode("\n", $edit['details'])) ?></textarea></label>
        <div class="row3"><label>Avant le prix<input name="prefixe" value="<?= $e($edit['prefixe']) ?>" placeholder="À partir de"></label>
          <label>Prix en FCFA (vide = sur devis)<input name="prix" inputmode="numeric" value="<?= $edit['prix'] === null ? '' : (int)$edit['prix'] ?>"></label>
          <label>Unité<input name="unite" value="<?= $e($edit['unite']) ?>" placeholder="le m², pièce, forfait…"></label></div>
        <div class="row3"><label>Ordre d'affichage<input name="ordre" type="number" value="<?= (int)$edit['ordre'] ?>"></label>
          <label class="check" style="align-self:end"><input type="checkbox" name="actif"<?= $edit['actif'] ? ' checked' : '' ?>> Visible sur le site</label></div>
      </div>
      <div class="stack">
        <div class="preview" id="pv" style="background-image:url('<?= $edit['image'] ? $e($img($edit['image'])) : '' ?>')"></div>
        <label>Photo de la bibliothèque<select name="image" onchange="document.getElementById('pv').style.backgroundImage='url(../assets/'+this.value+'.webp)'"><option value="">—</option>
          <?php if (str_starts_with($edit['image'], 'uploads/')): ?><option value="<?= $e($edit['image']) ?>" selected>Photo envoyée</option><?php endif; ?>
          <?php foreach ($assets as $a): if ($a === 'monogramme') continue; ?><option value="<?= $e($a) ?>"<?= $a === $edit['image'] ? ' selected' : '' ?>><?= $e($a) ?></option><?php endforeach; ?></select></label>
        <label>Ou envoyer une photo (JPG, PNG, WebP, 4 Mo max)<input type="file" name="upload" accept="image/jpeg,image/png,image/webp"></label>
      </div>
    </div>
    <div class="actions"><button class="btn primary">Enregistrer</button><a class="btn ghost" href="?v=catalogue">Annuler</a></div>
  </form>
  <?php if ($edit['id']): ?><form method="post" onsubmit="return confirm('Supprimer cet article du catalogue ?')" class="danger"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="suppr_article"><input type="hidden" name="id" value="<?= $e($edit['id']) ?>"><button class="btn-link">Supprimer cet article</button></form><?php endif; ?>
  <?php else: ?>
  <div class="cat-grid">
  <?php foreach ($items as $it): ?>
    <article class="cat-card<?= $it['actif'] ? '' : ' off' ?>"><div class="ph" style="background-image:url('<?= $e($img($it['image'])) ?>')"></div>
      <div class="b"><span class="mono tag"><?= $CATS[$it['cat']] ?? '' ?></span><h3><?= $e($it['titre']) ?></h3>
        <p class="pr"><?= $it['prix'] ? $e($it['prefixe']) . ' <b>' . number_format($it['prix'], 0, ',', ' ') . ' FCFA</b> ' . $e($it['unite']) : '<b>Sur devis</b>' ?></p>
        <div class="acts"><a class="btn ghost sm" href="?v=catalogue&edit=<?= $e($it['id']) ?>">Modifier</a>
          <form method="post"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="actif"><input type="hidden" name="id" value="<?= $e($it['id']) ?>"><button class="btn-link"><?= $it['actif'] ? 'Masquer' : 'Afficher' ?></button></form></div></div></article>
  <?php endforeach; ?></div>
  <?php endif; ?>

<?php else: ?>
  <div class="head"><div><p class="mono eyebrow">Compte</p><h1>Sécurité de l'accès.</h1></div></div>
  <form class="card stack narrow" method="post"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="a" value="mdp">
    <p class="dim">Identifiant : <b><?= $e(bc_get('admin_user')) ?></b></p>
    <label>Mot de passe actuel<input type="password" name="old" required autocomplete="current-password"></label>
    <label>Nouveau mot de passe (10 caractères minimum)<input type="password" name="new" minlength="10" required autocomplete="new-password"></label>
    <label>Confirmer<input type="password" name="new2" minlength="10" required autocomplete="new-password"></label>
    <button class="btn primary">Changer le mot de passe</button></form>
  <div class="card narrow"><h2>Données personnelles</h2><p class="dim">Contacts conservés <?= (int)$BC['keep_contacts_months'] ?> mois, statistiques <?= (int)$BC['keep_visits_months'] ?> mois, puis supprimés automatiquement. Les adresses IP ne sont jamais enregistrées. Réglages dans <code>data/config.php</code>.</p></div>
<?php endif; ?>
</main>
<footer class="foot mono dim"><span>Building Completion · Construire autrement</span><span>Heure de Yaoundé · <?= date('d/m/Y H:i') ?></span></footer>
</body></html>
