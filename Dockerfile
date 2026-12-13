# Démo Building Completion : PHP 8.3 + Apache, servie sous /buildingcompletiondemo/
FROM php:8.3-apache
# correctifs de sécurité Debian (le scan du PaaS bloque les failles critiques corrigeables)
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*
RUN a2enmod rewrite headers expires deflate \
 && sed -i 's#AllowOverride None#AllowOverride All#g' /etc/apache2/apache2.conf
COPY --chown=www-data:www-data . /var/www/html/
# data/ (base SQLite) et uploads/ doivent rester inscriptibles ; montez-les en volume persistant
VOLUME ["/var/www/html/buildingcompletiondemo/data", "/var/www/html/buildingcompletiondemo/uploads"]
EXPOSE 80
