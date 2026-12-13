<?php
/**
 * Building Completion : réception du formulaire de devis (hébergement LWS, PHP 8).
 * 1. Envoie la demande à la direction avec un objet normalisé.
 * 2. Envoie au client un accusé de réception personnalisé selon le service choisi.
 * Le site fonctionne sans ce fichier : le visiteur peut toujours envoyer sa demande par WhatsApp ou par e-mail.
 */
header('Content-Type: application/json; charset=utf-8');
const DIRECTION = 'direction@buildingcompletion.com';
const EXPEDITEUR = 'direction@buildingcompletion.com';   // boîte créée dans le cPanel LWS
const WHATSAPP = 'https://wa.me/237691440001';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['ok' => false]); exit; }
if (!empty($_POST['site_web'])) { echo json_encode(['ok' => true]); exit; }          // champ piège anti-robots

// limite simple : 5 demandes par heure et par adresse IP
$f = sys_get_temp_dir() . '/bc_' . md5($_SERVER['REMOTE_ADDR'] ?? '');
$hits = array_filter(json_decode(@file_get_contents($f) ?: '[]', true), fn($t) => $t > time() - 3600);
if (count($hits) >= 5) { http_response_code(429); echo json_encode(['ok' => false]); exit; }
$hits[] = time(); @file_put_contents($f, json_encode(array_values($hits)));

$clean = fn($k, $max = 200) => trim(mb_substr(str_replace(["\r", "\n"], ' ', strip_tags($_POST[$k] ?? '')), 0, $max));
$prenom = $clean('prenom', 60);  $nom = $clean('nom', 60);  $tel = $clean('tel', 40);
$mail = filter_var($clean('mail', 120), FILTER_VALIDATE_EMAIL) ?: '';
$service = $clean('service', 40); $ville = $clean('ville', 80); $ref = preg_replace('/[^A-Z0-9-]/', '', $clean('ref', 40));
$body = trim(mb_substr(strip_tags($_POST['body'] ?? ''), 0, 4000));
if ($prenom === '' || $nom === '' || $tel === '') { http_response_code(422); echo json_encode(['ok' => false]); exit; }

$libelles = [
  'construction' => 'Construction neuve', 'renovation' => 'Rénovation', 'design' => 'Finitions et décoration',
  'architecture' => 'Plans et architecture', 'site-planning' => 'Étude de terrain', 'fournitures' => 'Mobilier et fournitures',
  'diaspora' => "Projet depuis l'étranger", 'formation' => 'Formation',
];
$libelle = $libelles[$service] ?? 'Projet';
$sujet = $clean('subject', 240) ?: "[Devis] $libelle · $ville – $prenom $nom ($ref)";

// réponses automatiques par service (textes du cahier des charges marketing, à ajuster par la direction)
$suite = [
  'construction'  => "Un de nos architectes étudie votre demande. Pour préparer un devis précis, envoyez-nous si possible des photos du terrain, sa surface et, si vous en avez, vos plans.",
  'renovation'    => "Un conseiller va vous proposer une visite du bien. Quelques photos des pièces à rénover nous aideront à préparer cette visite.",
  'design'        => "Nos finitions (staff, faux plafonds, sols 3D, faux bois, meubles TV) sont visibles dans notre galerie. Envoyez-nous des photos de la pièce et vos inspirations pour un devis rapide.",
  'architecture'  => "Notre architecte agréé à l'ONAC (n° 708) vous recontacte pour comprendre votre programme : nombre de pièces, style, budget et situation du terrain.",
  'site-planning' => "Nous vous recontactons pour organiser la visite du terrain. Préparez si possible le titre foncier ou le plan de situation.",
  'fournitures'   => "Indiquez-nous les meubles ou matériaux recherchés et les dimensions : nous revenons vers vous avec une sélection et des prix.",
  'diaspora'      => "Votre interlocuteur dédié vous propose un appel en visio à l'heure qui vous convient (nous sommes à Yaoundé, UTC+1). Vous recevrez ensuite un plan d'action et un devis détaillé.",
  'formation'     => "Vous allez recevoir le programme et les prochaines dates de nos formations (Archicad, Lumion, SketchUp, métiers du bâtiment).",
];
$texteClient = "Bonjour $prenom,\n\nMerci pour votre demande « $libelle »" . ($ville ? " à $ville" : '') . ". Elle est bien enregistrée sous la référence $ref.\n\n"
  . ($suite[$service] ?? "Un conseiller vous recontacte rapidement.") . "\n\n"
  . "Nous répondons du lundi au vendredi de 8 h à 17 h et le week-end de 8 h à 13 h (heure de Yaoundé). Pour aller plus vite, écrivez-nous sur WhatsApp : " . WHATSAPP . "\n\n"
  . "À très bientôt,\nL'équipe Building Completion\nConstruire autrement\n+237 691 440 001 · " . DIRECTION;

$entetes = fn($replyTo) => implode("\r\n", [
  'From: Building Completion <' . EXPEDITEUR . '>', 'Reply-To: ' . $replyTo,
  'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit',
]);
$enc = fn($s) => '=?UTF-8?B?' . base64_encode($s) . '?=';

$okDirection = mail(DIRECTION, $enc($sujet), $body . "\n\nTéléphone : $tel\nE-mail : " . ($mail ?: '—') . "\nIP : " . ($_SERVER['REMOTE_ADDR'] ?? ''), $entetes($mail ?: DIRECTION));
if ($mail) mail($mail, $enc("Votre demande $ref – Building Completion"), $texteClient, $entetes(DIRECTION));

echo json_encode(['ok' => (bool)$okDirection, 'ref' => $ref]);
