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

## Run locally (optional for contributors)

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Hosting

The app is designed for static hosting. GitHub Pages deployment workflow is included; enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository to publish it.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md) for planned milestones.

## Architecture principles

- Keep catalogue data independent from the visual renderer.
- Prefer browser-native storage and static hosting.
- Avoid backend services and account systems unless a clear requirement emerges.
- Keep the interface responsive and accessible.
