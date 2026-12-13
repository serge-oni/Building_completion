# Building Completion : démo guidée

Démo du nouveau site Building Completion (8 pages, guide de visite en bulles, catalogue, back-office), servie sous `hotelons.com/buildingcompletiondemo`.

- `Dockerfile` : PHP 8.3 + Apache, port 80. Accepte les requêtes avec ou sans le préfixe `/buildingcompletiondemo`.
- `buildingcompletiondemo/` : le site.
- Volumes persistants conseillés : `/var/www/html/buildingcompletiondemo/data` et `/var/www/html/buildingcompletiondemo/uploads`.

Détails : `LISEZMOI-DEPLOIEMENT.txt`.
- Variable d'environnement `BC_SETUP_CODE` : code de création du compte admin (jamais dans Git).
