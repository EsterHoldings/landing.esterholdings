# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.

## Public support form

Public support starts paused. The FAQ section directs visitors to the client cabinet while the form is paused.

To reopen intake, configure a Cloudflare Turnstile widget for the landing hostnames. Set
`NUXT_PUBLIC_SUPPORT_TURNSTILE_SITE_KEY` in the landing deployment environment and
`ESTER_PUBLIC_SUPPORT_TURNSTILE_SECRET_KEY` in the API deployment's secret store. Enable
`ESTER_PUBLIC_SUPPORT_ENABLED=true` on the API before enabling
`NUXT_PUBLIC_LANDING_SUPPORT_ENABLED=true` on the landing. The form sends the `landing_support`
challenge token with each request.
