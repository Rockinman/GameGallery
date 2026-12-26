import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const listPath = path.join(root, "data", "xbox-360-top-100.json");
const outputDir = path.join(root, "public", "artwork", "xbox-360");
const apiRoot = "https://api.thegamesdb.net";
const apiKey = process.env.THEGAMESDB_API_KEY?.trim();

if (!apiKey) {
  console.error("Set THEGAMESDB_API_KEY before running this script.");
  process.exit(1);
}

const normalize = value => String(value || "").toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

async function apiRequest(endpoint, params = {}) {
  const url = new URL(endpoint, apiRoot);
  url.search = new URLSearchParams({ apikey: apiKey, ...params });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TheGamesDB returned HTTP ${response.status} for ${endpoint}`);
  const data = await response.json();
  if (data.code && data.code !== 200) throw new Error(data.status || "TheGamesDB returned an API error.");
  return data;
}

const list = JSON.parse(await readFile(listPath, "utf8"));
await mkdir(outputDir, { recursive: true });

console.log("Looking up the Xbox 360 platform...");
const platformResponse = await apiRequest("/v1/Platforms");
const platforms = Object.values(platformResponse.data?.platforms || {});
const platform = platforms.find(item => {
  const name = normalize(item.name);
  return name === "microsoftxbox360" || name === "xbox360";
});
if (!platform) throw new Error("Could not identify the Xbox 360 platform in TheGamesDB.");

const downloaded = [];
const missing = [];

for (const [index, target] of list.games.entries()) {
  try {
    console.log(`[${index + 1}/${list.games.length}] ${target.title}`);
    const response = await apiRequest("/v1.1/Games/ByGameName", {
      name: target.title,
      "filter[platform]": String(platform.id),
      include: "boxart,platform"
    });

    const games = response.data?.games || [];
    const exactGame = games.find(game => normalize(game.game_title) === normalize(target.title));
    if (!exactGame) {
      missing.push({ title: target.title, reason: "No exact title match on Xbox 360" });
      continue;
    }

    const imageData = response.include?.boxart?.data || {};
    const images = (imageData[String(exactGame.id)] || []).filter(image =>
      String(image.type || "").toLowerCase() === "boxart" &&
      String(image.side || "").toLowerCase() === "front" &&
      image.filename
    );
    const selected = images.find(image => /^(us|north america)$/i.test(String(image.region || ""))) ||
      images.find(image => /^world$/i.test(String(image.region || ""))) ||
      images[0];
    if (!selected) {
      missing.push({ title: target.title, reason: "No front-cover image available" });
      continue;
    }

    const baseUrl = response.include?.boxart?.base_url?.original ||
      response.include?.boxart?.base_url?.medium;
    if (!baseUrl) {
      missing.push({ title: target.title, reason: "TheGamesDB did not return an image base URL" });
      continue;
    }

    const imageUrl = new URL(selected.filename, baseUrl.endsWith("/") ? baseUrl : baseUrl + "/");
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      missing.push({ title: target.title, reason: `Image download returned HTTP ${imageResponse.status}` });
      continue;
    }

    const contentType = imageResponse.headers.get("content-type") || "";
    const extension = contentType.includes("png") ? ".png" :
      contentType.includes("webp") ? ".webp" : ".jpg";
    const file = target.id + extension;
    await writeFile(path.join(outputDir, file), Buffer.from(await imageResponse.arrayBuffer()));
    downloaded.push({
      id: target.id,
      title: target.title,
      year: target.year,
      gameId: exactGame.id,
      region: selected.region || "Unknown",
      file,
      source: "TheGamesDB"
    });
  } catch (error) {
    missing.push({ title: target.title, reason: error.message });
  }

  // Keep requests comfortably spaced within the API allowance.
  await new Promise(resolve => setTimeout(resolve, 250));
}

const manifest = {
  platform: "xbox-360",
  source: "TheGamesDB",
  generatedAt: new Date().toISOString(),
  games: downloaded
};
await writeFile(path.join(outputDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
await writeFile(path.join(outputDir, "download-report.json"), JSON.stringify({ downloaded: downloaded.length, missing }, null, 2) + "\n");

console.log(`Finished: ${downloaded.length}/${list.games.length} covers downloaded.`);
if (missing.length) {
  console.log(`${missing.length} titles need manual review. See public/artwork/xbox-360/download-report.json.`);
}
