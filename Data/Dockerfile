FROM php:8.5-apache
WORKDIR /var/www/html

RUN a2enmod rewrite && a2enmod actions
RUN apt-get update && apt-get install -y --no-install-recommends unzip ca-certificates libonig-dev libcurl4-openssl-dev \
    && docker-php-ext-install pdo_mysql mysqli mbstring curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY ./Data/composer.* ./
RUN composer install --no-dev --no-interaction --prefer-dist --no-progress
COPY ./Data/public ./public
COPY ./Data/src ./src
COPY ./Data/tests ./tests
COPY ./Data/bin ./bin
COPY ./db_dumb ./db_dumb
RUN sed -i 's@DocumentRoot /var/www/html@DocumentRoot /var/www/html/public@' /etc/apache2/sites-available/000-default.conf \
    && printf '<Directory /var/www/html/public>\nAllowOverride All\nRequire all granted\n</Directory>\n' > /etc/apache2/conf-available/proyecto.conf \
    && a2enconf proyecto \
    && printf 'upload_max_filesize=5M\npost_max_size=6M\ndisplay_errors=Off\n' > /usr/local/etc/php/conf.d/proyecto.ini \
    && mkdir -p /var/www/storage && chown www-data:www-data /var/www/storage

COPY ./deploy/apache-entrypoint.sh /usr/local/bin/app-entrypoint
RUN sed -i 's/\r$//' /usr/local/bin/app-entrypoint && chmod +x /usr/local/bin/app-entrypoint
ENV PORT=80
EXPOSE 80
ENTRYPOINT ["app-entrypoint"]
CMD ["apache2-foreground"]
