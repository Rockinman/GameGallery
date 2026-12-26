import { defineConfig } from "vite";

// GitHub Pages hosts this project under /GameGallery/.
// Local development and other static hosts use the site root.
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/GameGallery/" : "/"
});
