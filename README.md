# Cia do Vento

Site de uma loja de ventiladores, com três partes:

- **Site**: produtos, carrinho, pedido e pedido de serviço. Quem tem o código da ordem de serviço acompanha o conserto e responde ao orçamento sem fazer login.
- **Área do cliente** (`/conta`): pedidos e ordens de serviço de cada cliente.
- **Admin** (`/admin`): produtos e estoque, pedidos, ordens de serviço, clientes e dados da loja.

Feito com Next.js, TypeScript, PostgreSQL e Drizzle.

## Rodar no computador

Precisa de Node 22 e de um PostgreSQL.

1. `npm install`
2. Copie `.env.example` para `.env` e preencha `DATABASE_URL` e `APP_URL`. O `.env` nunca vai para o GitHub.
3. `npm run db:migrate` cria as tabelas.
4. Coloque `ADMIN_EMAIL` e `ADMIN_PASSWORD` (mínimo de 10 caracteres) no `.env`, rode `npm run db:admin` e depois apague essas duas linhas.
5. `npm run dev` e abra http://localhost:3000. O admin entra pela mesma tela de login.

`npm run db:demo` cria produtos de exemplo, só para desenvolvimento.

Depois do primeiro acesso, preencha **Admin > Dados da loja** com WhatsApp, endereço, horário e chave Pix.

## Publicar na Vercel

Cada mudança que entra na `main` é publicada. No fim do build, `scripts/release.ts` cria ou atualiza as tabelas e, se ainda não houver nenhum administrador, cria o primeiro com `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Se o banco falhar, a versão anterior continua no ar.

Variáveis do projeto, só no ambiente Production: `DATABASE_URL`, `APP_URL` e, na primeira publicação, `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Apague as duas últimas depois de entrar no admin.

Para conectar o WhatsApp, inclua também `EVOLUTION_URL` e `EVOLUTION_API_KEY` (veja `.env.example`) e publique de novo. O servidor da Evolution precisa ser acessível pela internet, de preferência com HTTPS.

## Publicar em um servidor com Docker

Com o `.env` preenchido no servidor, e `APP_URL` com o endereço `https://` do site:

```
docker compose run --rm tarefas npm run db:migrate
docker compose run --rm tarefas npm run db:admin
docker compose up -d --build site
```

O site atende em `127.0.0.1:3000`. Coloque um proxy com HTTPS na frente, que repasse `Host` e `X-Forwarded-For`. `/saude` responde se o site e o banco estão de pé.

## Como funciona

- **Pagamento**: Pix para a chave da loja ou pagamento na retirada. A loja confirma o recebimento no admin; não há integração com banco ou maquininha.
- **Entrega**: o cliente faz o pedido, a loja informa o frete no admin e só então o cliente paga.
- **Estoque**: baixa quando o pedido é feito e volta quando é cancelado.
- **Orçamento**: o valor só muda enquanto a ordem está em análise, para o cliente aprovar exatamente o que viu.
- **WhatsApp**: em **Admin > WhatsApp**, o site cria a instância na Evolution e mostra o QR code. Por enquanto ele só conecta o número, sem enviar mensagens.
- **Senhas**: o site não envia e-mail. Em **Admin > Clientes**, a loja gera um link de uso único para o cliente criar ou trocar a senha.

As etapas de pedidos e ordens de serviço ficam em `src/lib/status.ts`, e as regras em `src/services`.

## Testes

Os testes apagam o banco usado, por isso exigem um banco próprio com nome terminado em `_test`:

```
TEST_DATABASE_URL=postgresql://app:app@localhost:5432/ciavento_test npm test
```

## Mudar o banco

Edite `src/db/schema.ts`, rode `npm run db:generate -- --name descricao`, revise o SQL criado em `drizzle/` e aplique com `npm run db:migrate`.
