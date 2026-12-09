
FROM php:8.1-apache

# Dependências do sistema
RUN apt-get update && apt-get install -y \
    zip \
    unzip \
    git \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copia o Composer da imagem oficial, sem precisar baixar o instalador via curl
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Copia o projeto
COPY . /var/www/html

WORKDIR /var/www/html

# Instala as dependências PHP
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Ativa o mod_rewrite do Apache
RUN a2enmod rewrite

EXPOSE 80
