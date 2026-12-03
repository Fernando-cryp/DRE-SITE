# Instalação no Windows (sem Docker)

## 1. Conferir o servidor
No PowerShell, dentro da pasta do projeto (somente consulta):

    powershell -ExecutionPolicy Bypass -File scripts\windows\verificar.ps1

Se a política da rede bloquear scripts, fale com o responsável antes de contorná-la.

## 2. Instalar
- Node.js LTS (linha 24), instalador .msi: https://nodejs.org/en/download
- PostgreSQL, instalador para Windows: https://www.postgresql.org/download/windows/
  Versão 18 no Windows Server 2022/2025; versão 17 no Server 2019.

O `psql` pode não aparecer no PATH mesmo com o PostgreSQL instalado.

## 3. Criar o banco
Abra o "SQL Shell (psql)" como usuário postgres:

    CREATE ROLE portal LOGIN;
    \password portal
    CREATE DATABASE portal_dre OWNER portal;

## 4. Configurar e executar
    copy .env.example .env
    notepad .env
    npm install
    npm run db:migrar
    npm test
    npm run typecheck
    npm run build
    npm start

Abra no próprio servidor:
- http://localhost:3000
- http://localhost:3000/api/saude  (deve mostrar banco "ok")

Se a senha tiver caracteres como @ : / #, codifique-os na DATABASE_URL (ex.: @ vira %40).
O `npm install` precisa de acesso à internet (registry.npmjs.org) ou ao proxy da rede.
Guarde o arquivo package-lock.json gerado; depois use `npm ci`.

## Login (primeiro administrador)
Com o banco configurado:

    npm run db:migrar
    npm run admin:criar -- seu.email@sme.prefeitura.sp.gov.br "Seu Nome" "Seu Setor"
    npm run dev

Abra o link mostrado, crie a senha e entre. Os demais usuários são cadastrados no menu Usuários.
Se o domínio do e-mail for outro, ajuste DOMINIOS_EMAIL no .env.
O link usa APP_URL; troque pelo endereço do servidor quando o portal for para a rede.

## 5. Acesso pela rede e HTTPS
A aplicação escuta só no próprio servidor (127.0.0.1). Para outros computadores,
use um proxy reverso, como o Caddy para Windows (exemplo em deploy/Caddyfile.exemplo)
ou o IIS já existente. Libere apenas a porta 443 no firewall; nunca a 5432.
Antes de ativar o login, o HTTPS precisa estar funcionando.

## 6. Iniciar junto com o Windows
Será configurado como serviço depois que a execução manual funcionar.

## E o Docker?
Não é necessário para este projeto. Para saber se existe: `docker --version`.
O Docker Desktop não é suportado em Windows Server e pode exigir licença paga em
órgãos públicos; por isso não recomendamos instalá-lo.

## Backup
Guarde o banco (pg_dump) e a pasta `uploads` (PDFs). Um sem o outro não recupera o portal.

    pg_dump -U portal -Fc -f portal.backup portal_dre
