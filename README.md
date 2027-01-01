# Afiq, portfolio

Next.js 16, OGL for the aurora and materials, Motion for the project panels.

## Edit the content

Everything is in `src/content/site.ts`: intro, projects, skills, experience,
About text, email and links. Projects are shown in order, in a row for each company, four at most. Links set to `null` are hidden. Put a portrait and
résumé in `public/` and set their paths in the same file.

## Commands

    npm run dev        # development, http://localhost:3000
    npm test           # builds, then tests in a real browser
    npm run typecheck
    npm run lint
    npm run build
    npm start          # runs the built site

On Ubuntu 20.04, install the test browser with:

    PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu22.04-x64 npx playwright install chromium

## Open the dev server from another device

Add the address you use, without `http://` or the port, to `.env.local`:

    DEV_ORIGINS=203.0.113.10

Without it Next.js blocks that address, and the page shows only a still gradient.

## Publish to afiqnrzm.com

    ./deploy.sh

Builds the site, starts the new version and checks that it answers, going back to
the previous version if it does not. The site runs as the user service
`afiqnrzm-site` on 127.0.0.1:3200, and `afiqnrzm-tunnel` connects it to Cloudflare.

## Run it on your own server

    NEXT_PUBLIC_SITE_URL=https://your-domain npm run build

Copy `.next/standalone` to the server (Node only, no `npm install`) and run:

    PORT=3000 HOSTNAME=127.0.0.1 node server.js

Put nginx or Caddy in front for HTTPS. The copy button needs HTTPS to reach the
clipboard; without it, the button selects the address instead.

## How the backgrounds work

`src/components/surface/engine.ts` draws every surface with one WebGL context,
only while it is on screen, at up to 30 fps, and lowers the resolution on slow
devices. Without WebGL 2 a CSS gradient stays in place. The scene values
(`--horizon`, `--glow`, `--flutes`, `--veil`) are set in the CSS modules.

The headline is a moving blend of cream, lime and coral, based on Bleed's "Grain
Gradient". The colours are in `letterColor` in `src/components/surface/shaders.ts`.
Keep all of them light: the sky is dimmed behind the headline, and `NIGHT` in the
same file sets how much. `GRAIN` sets how strong the grain is. For plain letters, remove `<Surface shader="letters" />`
from `src/app/page.tsx`.

`src/components/smooth-scroll.tsx` eases mouse wheel and trackpad scrolling with
Lenis. `lerp` sets the feel: lower glides longer, higher follows the wheel more
closely. Touch screens and reduced motion keep the browser's own scrolling.

Project materials slide behind their panels with the scroll. `--drift` in
`src/components/project-panels.module.css` is how far, each way. 0px stops it.

`src/components/shoreline.tsx` makes the headline set and the email rise with
the scroll. `--travel` is how far the text moves, in em (its font size), and
`--lag` is how much the sky moves against the page. Set them to 0em and 0 to stop it.
