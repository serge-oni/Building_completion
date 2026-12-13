<?php
/** Building Completion : catalogue public (articles actifs), lu par la page Catalogue. */
require __DIR__ . '/_db.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=60');
$out = array_map(fn($r) => array_intersect_key($r, array_flip(['id','cat','titre','accroche','description','details','prefixe','prix','unite','image','ordre'])), bc_catalogue());
echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
