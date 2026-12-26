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

**Prototype note:** Game additions currently live only in memory and reset on page refresh. Persistent browser storage, real cover artwork, and a fully 3D environment are planned follow-on steps.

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

## Artwork lookup\n\nGame Gallery can search TheGamesDB for front-cover artwork when adding a game. To enable it:\n\n1. Create an account at [TheGamesDB](https://thegamesdb.net/).\n2. Request API access from the [TheGamesDB API access forum](https://forums.thegamesdb.net/viewforum.php?f=10) (or use the API access link in the site footer).\n3. Paste the issued API key into the artwork section of the Add Game dialog. The key is stored in this browser's local storage and sent directly to TheGamesDB; it is not a server-side secret and should not be treated as private on a shared device.\n\nArtwork URLs and TheGamesDB game identifiers are saved with each game. You can also supply a direct image URL if no matching cover is available. API search has not been verified against a live key in this development change.\n\n## Artwork lookup\n\nGame Gallery can search TheGamesDB for front-cover artwork when adding a game. To enable it:\n\n1. Create an account at [TheGamesDB](https://thegamesdb.net/).\n2. Request API access from the [TheGamesDB API access forum](https://forums.thegamesdb.net/viewforum.php?f=10) (or use the API access link in the site footer).\n3. Paste the issued API key into the artwork section of the Add Game dialog. The key is stored in this browser's local storage and sent directly to TheGamesDB; it is not a server-side secret and should not be treated as private on a shared device.\n\nArtwork URLs and TheGamesDB game identifiers are saved with each game. You can also supply a direct image URL if no matching cover is available. API search has not been verified against a live key in this development change.\n\n## Hosting

The app is designed for static hosting. GitHub Pages deployment is configured through GitHub Actions. Pull requests run the same install, security, and build checks but do not deploy.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for planned milestones.

## Architecture principles

- Keep catalogue data independent from the visual renderer.
- Prefer browser-native storage and static hosting.
- Avoid backend services and account systems unless a clear requirement emerges.
- Keep the interface responsive and accessible.
