# powerdocs

Write a Markdown doc, comment on exact lines, publish it to a public page.

- `apps/web`: React + Vite single-page app
- `apps/api`: Express + Prisma (Postgres)

## Run it

You need Node 20+, pnpm and Docker.

```sh
docker compose up -d          # Postgres on localhost:5442
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm --filter api db:migrate  # run the migrations
pnpm --filter api db:seed     # demo user and sample docs
pnpm dev                      # web and api together
```

Web runs on http://localhost:5273, the API on http://localhost:4300.

Log in with `demo@powerdocs.local` and the password from `DEMO_PASSWORD` in `apps/api/.env.example`
(`demo-pass-2026`).

## Environment

`apps/api/.env`

| Variable         | What it is                              |
| ---------------- | --------------------------------------- |
| `DATABASE_URL`   | Postgres connection string              |
| `JWT_SECRET`     | secret for the session cookie           |
| `SESSION_SECRET` | secret for signing the cookie           |
| `PORT`           | API port, 4300 by default               |
| `CORS_ORIGIN`    | where the web app runs                  |

`apps/web/.env`

| Variable       | What it is          |
| -------------- | ------------------- |
| `VITE_API_URL` | base URL of the API |

## Scripts

- `pnpm dev`: start everything
- `pnpm build`: build both apps
- `pnpm typecheck`: run `tsc` in both apps
- `pnpm test`: run the unit tests
- `pnpm lint`: run ESLint

## Deploying

The web app is a static build (`apps/web/dist`). The API runs as a normal Node server (`pnpm --filter api start`).
