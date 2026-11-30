# powerdocs

Write a Markdown doc, comment on exact lines, publish it to a public page.

## Run it

You need Node 20+, pnpm and Docker.

```sh
docker compose up -d
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm --filter api db:migrate
pnpm --filter api db:seed
pnpm dev
```

Web runs on http://localhost:5273, the API on http://localhost:4300.
