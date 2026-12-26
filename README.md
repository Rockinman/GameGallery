# Game Gallery

A personal video game collection manager presented as an atmospheric virtual gallery.

The vision is a warm, modern game room with wooden display shelves and individual game cases. Game Gallery is being designed as a client-side web application: your collection will live in your browser, with import/export for backup and no required account or backend.

## Current prototype

The first visual prototype includes:
- A responsive, warm wood-inspired gallery interface.
- A shelf populated with sample game cases.
- Search across displayed games.
- A detail dialog for each game.
- A basic add-game interaction.

**Storage:** Game records and active systems are saved in IndexedDB and restored automatically on page load. Data is local to the browser and device; clearing browser data can remove it. JSON backup and restore are planned follow-on steps.

## Development requirements

- Node.js 26 LTS.
- npm 12.2.3 (pinned in CI and declared in `package.json`).

Install dependencies and start the local development server:

```bash
npm install
npm run dev
```

Create and preview a production build:

```bash
npm run build
npm run preview
```

## Dependency security

- Commit `package-lock.json`; CI uses `npm ci` so installs match the reviewed lockfile.
- `.npmrc` sets `min-release-age=3`, so npm rejects package versions published less than three days ago when resolving dependencies.
- Dependabot version updates use a matching three-day cooldown. Dependabot security updates are not delayed by its cooldown setting.
- CI runs `npm audit --audit-level=high` and `npm audit signatures` before building.
- Direct dependencies are saved with exact versions when new dependencies are added.

The three-day release-age window reduces exposure to newly published malicious packages. It is not a guarantee that a package is safe: a compromised package can remain malicious beyond three days, and known-vulnerability auditing and signature checks cover different risks.

**Emergency security fix:** npm's install-time age limit also applies to freshly published security fixes. After reviewing the package and its release, a maintainer can override the limit for one install only:

```bash
NPM_CONFIG_MIN_RELEASE_AGE=0 npm ci --no-fund
```

Do not save this override in `.npmrc` or the workflow. The normal three-day rule remains active for subsequent installs.

Useful commands:

```bash
npm run security:audit
npm run security:signatures
npm run security:check
```

## Artwork lookup

TheGamesDB does not provide the CORS response headers required for browser-side requests from GitHub Pages. Game Gallery therefore uses a small Cloudflare Worker as a same-origin-policy-compatible API proxy. The Worker stores the TheGamesDB key as a server-side secret; the key is never entered into or saved by the browser app.

### One-time setup

1. Create a free Cloudflare account and open **Workers & Pages**.
2. Create a Worker named `gamegallery-thegamesdb`.
3. Replace its starter code with [`workers/thegamesdb-proxy.js`](workers/thegamesdb-proxy.js) from this repository and deploy it.
4. In the Worker settings, add a secret named `THEGAMESDB_API_KEY` containing the API key issued by TheGamesDB.
5. Copy the Worker URL (for example, `https://gamegallery-thegamesdb.<your-subdomain>.workers.dev`).
6. In Game Gallery's Add Game dialog, paste that URL into **Cloudflare Worker URL**.

The Worker only accepts the two read-only TheGamesDB endpoints used by the app and allows the published GitHub Pages origin plus local Vite development. If the GitHub Pages site uses a different custom domain, add that exact origin to `ALLOWED_ORIGINS` in the Worker and redeploy.

Artwork URLs and TheGamesDB game identifiers are attached to newly added game records in the current in-memory prototype. The current prototype still resets game records on page refresh. You can also supply a direct image URL if no matching cover is available.

## Hosting

The app is designed for static hosting. GitHub Pages deployment is configured through GitHub Actions. Pull requests run the same install, security, and build checks but do not deploy.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for planned milestones.

## Architecture principles

- Keep catalogue data independent from the visual renderer.
- Prefer browser-native storage and static hosting.
- Avoid backend services and account systems unless a clear requirement emerges.
- Keep the interface responsive and accessible.
