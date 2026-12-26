const API_ROOT = "https://api.thegamesdb.net";
const KEY_STORAGE = "game-gallery.thegamesdb.apiKey";
const PLATFORM_CACHE = "game-gallery.thegamesdb.platforms";

export function getArtworkApiKey() { return localStorage.getItem(KEY_STORAGE) || ""; }
export function saveArtworkApiKey(value) {
  const key = String(value || "").trim();
  if (key) localStorage.setItem(KEY_STORAGE, key);
  else localStorage.removeItem(KEY_STORAGE);
}
function normalize(value) { return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }

const PLATFORM_ALIASES = {
  "xbox": ["xbox", "microsoft xbox"], "xbox-360": ["xbox 360", "xbox360", "microsoft xbox 360"],
  "xbox-one": ["xbox one", "xboxone", "microsoft xbox one"], "xbox-series": ["xbox series x", "xbox series x|s", "xbox series"],
  "gamecube": ["nintendo gamecube", "gamecube"], "nes": ["nintendo entertainment system", "nes"],
  "snes": ["super nintendo entertainment system", "super nintendo", "snes"], "n64": ["nintendo 64", "n64"],
  "wii": ["nintendo wii", "wii"], "wii-u": ["nintendo wii u", "wii u"],
  "switch": ["nintendo switch", "switch"], "switch-2": ["nintendo switch 2", "switch 2"],
  "game-boy": ["game boy"], "game-boy-color": ["game boy color"], "game-boy-advance": ["game boy advance"],
  "ds": ["nintendo ds", "ds"], "3ds": ["nintendo 3ds", "3ds"],
  "playstation": ["sony playstation", "playstation"], "ps2": ["sony playstation 2", "playstation 2"],
  "ps3": ["sony playstation 3", "playstation 3"], "ps4": ["sony playstation 4", "playstation 4"],
  "ps5": ["sony playstation 5", "playstation 5"], "psp": ["sony playstation portable", "playstation portable", "psp"],
  "vita": ["playstation vita", "ps vita"]
};

async function apiRequest(path, params, apiKey) {
  const url = new URL(path, API_ROOT);
  url.search = new URLSearchParams({ apikey: apiKey, ...params });
  const response = await fetch(url);
  if (!response.ok) {
    if (response.status === 403) throw new Error("TheGamesDB rejected the API key or its request allowance has been reached.");
    throw new Error("TheGamesDB request failed (HTTP " + response.status + ").");
  }
  const data = await response.json();
  if (data.code && data.code !== 200) throw new Error(data.status || "TheGamesDB returned an error.");
  return data;
}

async function getPlatforms(apiKey) {
  const cached = localStorage.getItem(PLATFORM_CACHE);
  if (cached) {
    try { return JSON.parse(cached); } catch { localStorage.removeItem(PLATFORM_CACHE); }
  }
  const response = await apiRequest("/v1/Platforms", {}, apiKey);
  const platforms = response.data?.platforms || {};
  localStorage.setItem(PLATFORM_CACHE, JSON.stringify(platforms));
  return platforms;
}

function findPlatformId(platforms, deviceId) {
  const aliases = (PLATFORM_ALIASES[deviceId] || []).map(normalize);
  const entry = Object.values(platforms).find(platform =>
    aliases.includes(normalize(platform.name)) || aliases.includes(normalize(platform.alias))
  );
  return entry?.id || null;
}

let localArtworkManifestPromise;

async function findBundledArtwork(title, deviceId) {
  if (deviceId !== "xbox-360") return [];
  if (!localArtworkManifestPromise) {
    const manifestUrl = `${import.meta.env.BASE_URL}artwork/xbox-360/manifest.json`;
    localArtworkManifestPromise = fetch(manifestUrl)
      .then(response => response.ok ? response.json() : null)
      .catch(() => null);
  }
  const manifest = await localArtworkManifestPromise;
  const match = manifest?.games?.find(game => normalize(game.title) === normalize(title));
  if (!match?.file) return [];
  return [{
    title: match.title,
    releaseDate: match.year ? String(match.year) : "",
    region: match.region || "Local library",
    url: `${import.meta.env.BASE_URL}artwork/xbox-360/${encodeURIComponent(match.file)}`,
    source: "Game Gallery",
    sourceGameId: match.gameId || null
  }];
}

export async function searchGameArtwork({ title, deviceId, apiKey }) {
  const bundledResults = await findBundledArtwork(title, deviceId);
  if (bundledResults.length) return bundledResults;

  const key = String(apiKey || "").trim();
  if (!key) throw new Error("No bundled cover was found. Enter a TheGamesDB API key for online search, or use an image URL.");
  const platforms = await getPlatforms(key);
  const platformId = findPlatformId(platforms, deviceId);
  if (!platformId) throw new Error("This console could not be matched to a TheGamesDB platform. Use a direct image URL instead.");
  const response = await apiRequest("/v1.1/Games/ByGameName", {
    name: title, "filter[platform]": String(platformId), include: "boxart,platform"
  }, key);
  const games = response.data?.games || [];
  const imageData = response.include?.boxart?.data || {};
  const baseUrl = response.include?.boxart?.base_url?.medium ||
    response.include?.boxart?.base_url?.original || "https://cdn.thegamesdb.net/images/medium/";
  return games.flatMap(game => (imageData[String(game.id)] || [])
    .filter(image => String(image.type || "").toLowerCase() === "boxart" &&
      String(image.side || "").toLowerCase() === "front" && image.filename)
    .map(image => ({
      gameId: game.id, title: game.game_title, releaseDate: game.release_date || "",
      platformId: game.platform, region: image.region || "Cover",
      url: baseUrl + image.filename, source: "TheGamesDB", sourceGameId: game.id
    })));
}
