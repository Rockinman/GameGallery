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

The repository includes a curated list of 100 recognizable Xbox 360 games in `data/xbox-360-top-100.json`. Once the one-time download is run, their front covers are stored in `public/artwork/xbox-360/` and searched locally before any online lookup.

### Download the Xbox 360 starter artwork

1. Obtain a TheGamesDB API key.
2. From the repository root, set it as an environment variable and run:

```bash
THEGAMESDB_API_KEY=your_key npm run artwork:download:xbox360
```

On PowerShell:

```powershell
$env:THEGAMESDB_API_KEY="your_key"
npm run artwork:download:xbox360
```

The script downloads front-cover images, writes a local manifest, and creates `download-report.json` for titles that need manual review. It deliberately requires exact game-title matches to avoid silently attaching the wrong cover. Review the report and inspect the downloaded files before committing them.

**Artwork rights:** TheGamesDB's API specification is published under GPL-3.0, but that does not automatically license game-cover images contributed by publishers or other rights holders. Confirm the applicable image-use terms before committing copyrighted covers to a public repository or publishing them through GitHub Pages.

### Online artwork lookup

Game Gallery can also search TheGamesDB for front-cover artwork when adding a game. To enable online lookup:

1. Create an account at [TheGamesDB](https://thegamesdb.net/).
2. Request API access from the [TheGamesDB API access forum](https://forums.thegamesdb.net/viewforum.php?f=10) (or use the API access link in the site footer).
3. Paste the issued API key into the optional artwork key field in the Add Game dialog. The key is stored in this browser's local storage and sent directly to TheGamesDB; it is not a server-side secret and should not be treated as private on a shared device.

Artwork URLs and TheGamesDB game identifiers are attached to each newly added game record in the current session. The current prototype still keeps game records in memory and resets them on page refresh. You can also supply a direct image URL if no matching cover is available. API search has not been verified against a live key in this development change.

## Hosting

The app is designed for static hosting. GitHub Pages deployment is configured through GitHub Actions. Pull requests run the same install, security, and build checks but do not deploy.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for planned milestones.

## Architecture principles

- Keep catalogue data independent from the visual renderer.
- Prefer browser-native storage and static hosting.
- Avoid backend services and account systems unless a clear requirement emerges.
- Keep the interface responsive and accessible.
