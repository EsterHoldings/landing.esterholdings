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

The support form sends a one-time email code before submitting a ticket. Deploy the API revision
that supports email verification and enable `ESTER_PUBLIC_SUPPORT_ENABLED=true` before directing
traffic to the new landing build. Set `NUXT_PUBLIC_LANDING_SUPPORT_ENABLED=false` to pause the
landing form. The FAQ section directs visitors to the client cabinet while the form is paused.

For the optional Cloudflare Turnstile check on ticket submission, configure a widget for the
landing hostnames. Set `NUXT_PUBLIC_SUPPORT_TURNSTILE_SITE_KEY` on the landing and
`ESTER_PUBLIC_SUPPORT_TURNSTILE_SECRET_KEY` in the API deployment's secret store. The form
sends a `landing_support` challenge token when the site key is configured.
