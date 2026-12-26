const KEY_STORAGE = "game-gallery.thegamesdb.workerUrl";
const PLATFORM_CACHE = "game-gallery.thegamesdb.platforms";

export function getArtworkWorkerUrl() {
  return localStorage.getItem(KEY_STORAGE) || "";
}
export function saveArtworkWorkerUrl(value) {
  const url = String(value || "").trim().replace(/\/+$/, "");
  if (url) localStorage.setItem(KEY_STORAGE, url);
  else localStorage.removeItem(KEY_STORAGE);
}
function normalize(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

const PLATFORM_ALIASES = {
  "xbox": ["xbox"], "xbox-360": ["xbox 360", "xbox360"],
  "xbox-one": ["xbox one", "xboxone"], "xbox-series": ["xbox series x", "xbox series x|s", "xbox series"],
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

async function apiRequest(path, params, workerUrl) {
  const base = String(workerUrl || "").trim().replace(/\/+$/, "");
  if (!base) throw new Error("Enter your Cloudflare Worker URL to search for artwork.");
  let url;
  try {
    url = new URL(base + path);
  } catch {
    throw new Error("Enter a valid Cloudflare Worker URL, including https://.");
  }
  if (url.protocol !== "https:") throw new Error("The artwork Worker URL must use HTTPS.");
  url.search = new URLSearchParams(params);
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Could not reach the artwork Worker. Check its URL, deployment, and CORS origin settings.");
  }
  if (!response.ok) {
    if (response.status === 403) throw new Error("The artwork Worker denied this request. Check its allowed-origin setting and API secret.");
    if (response.status === 404) throw new Error("The artwork Worker route was not found. Check that you deployed the Game Gallery proxy.");
    throw new Error("Artwork lookup failed through the Worker (HTTP " + response.status + ").");
  }
  const data = await response.json();
  if (data.code && data.code !== 200) throw new Error(data.status || "TheGamesDB returned an error.");
  return data;
}

async function getPlatforms(workerUrl) {
  const cached = localStorage.getItem(PLATFORM_CACHE);
  if (cached) {
    try { return JSON.parse(cached); } catch { localStorage.removeItem(PLATFORM_CACHE); }
  }
  const response = await apiRequest("/v1/Platforms", {}, workerUrl);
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

export async function searchGameArtwork({ title, deviceId, workerUrl }) {
  const platforms = await getPlatforms(workerUrl);
  const platformId = findPlatformId(platforms, deviceId);
  if (!platformId) throw new Error("This console could not be matched to a TheGamesDB platform. Use a direct image URL instead.");
  const response = await apiRequest("/v1.1/Games/ByGameName", {
    name: title, "filter[platform]": String(platformId), include: "boxart,platform"
  }, workerUrl);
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
