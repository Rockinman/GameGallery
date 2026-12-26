# Architecture

## Current state

The initial prototype is a small Vite application using vanilla JavaScript and CSS. UI behavior is in `src/main.js`; styling is in `src/style.css`. The current shelf is a CSS-based visual mock-up, not yet a Three.js scene.

## Target architecture

Separate the project into four concerns:

- **Catalogue:** game metadata, validation, and collection operations.
- **Storage:** IndexedDB persistence and data migrations.
- **Gallery:** shelf layout, game-case rendering, camera, and scene.
- **Interface:** search, filters, navigation, and game detail panels.

The catalogue must not depend on Three.js. The gallery consumes catalogue data and turns it into a visual representation.

## Storage

Use IndexedDB for persistent records and locally managed artwork. Provide JSON import/export for portability and backup. Browser storage is local to that browser profile and is not cross-device sync.

## Dependency management and supply-chain controls

- Keep `package-lock.json` committed and use `npm ci` in CI.
- Pin the npm CLI version used in CI through `packageManager` and the workflow.
- `.npmrc` enforces a three-day npm `min-release-age` window.
- Dependabot uses a three-day cooldown for npm version-update pull requests. Its cooldown does not delay security update pull requests.
- CI checks known vulnerabilities with `npm audit --audit-level=high` and validates npm registry signatures/provenance with `npm audit signatures`.
- Keep npm audit and signature checks in the pull-request build so dependency updates are evaluated before merge.

A release-age delay is a risk-reduction measure, not proof that a package is benign. Keep dependency review, security alerts, and lockfile integrity checks enabled.

Dependabot's cooldown applies to version-update PRs, not Dependabot security-update PRs. The npm `min-release-age` rule is independent and can still block a security-fix version that is less than three days old. For a reviewed emergency fix, a maintainer can override the rule for one install using `NPM_CONFIG_MIN_RELEASE_AGE=0 npm ci --no-fund`; do not commit that override.

## Rendering

Start with a polished, fixed-camera gallery. Introduce free camera movement only after shelf layout and case interactions feel good. Evaluate Three.js for 3D objects where it materially improves the experience; use standard DOM elements for menus and details.

## Static deployment

The production build must be deployable to static hosting. Do not introduce server-side runtime requirements. The Vite base path is configured for the GitHub Pages project URL.
