<?php
/**
 * Building Completion : réglages du suivi des visites, du journal des contacts et du back-office.
 * Ce dossier data/ est fermé au public par data/.htaccess.
 * Sur LWS, vous pouvez aussi le déplacer hors de public_html et modifier BC_DATA dans api/_db.php.
 */
return [
  // Code à saisir une seule fois pour créer le compte administrateur sur /admin/ (vide = création de compte bloquée)
  'setup_code'      => getenv('BC_SETUP_CODE') ?: '',   // défini dans les variables d'environnement du PaaS, jamais dans Git
  'timezone'        => 'Africa/Douala',
  // durées de conservation (loi n° 2024/017 : ne garder que le temps nécessaire)
  'keep_contacts_months' => 24,
  'keep_visits_months'   => 13,
  // adresse qui reçoit une alerte e-mail à chaque contact identifié (laisser vide pour désactiver)
  'alert_email'     => 'direction@buildingcompletion.com',
  // ne pas compter les visites des personnes connectées au back-office
  'ignore_admin'    => true,
];
