import "./style.css";
import { getArtworkWorkerUrl, saveArtworkWorkerUrl, searchGameArtwork } from "./artwork.js";
import { loadGalleryState, saveGalleryState } from "./storage.js";

const colors = [
  ["#a85f43", "#e4b17e"], ["#345c70", "#9cb9bd"], ["#6d526f", "#d4a5b8"],
  ["#60704e", "#c4c18e"], ["#9a7547", "#e4c48e"], ["#4c536f", "#9aa9cd"],
  ["#8e4b43", "#d89b7d"], ["#536d69", "#b1c2ad"], ["#78634a", "#d2b48c"],
  ["#52617c", "#a9b7cd"], ["#8b6655", "#d6b09a"], ["#66784f", "#b9c48b"]
];

const deviceGroups = [
  {
    manufacturer: "XBOX",
    devices: [
      { id: "xbox", name: "Xbox", badge: "X", shelfName: "ORIGINAL XBOX" },
      { id: "xbox-one", name: "Xbox One", badge: "ONE", shelfName: "XBOX ONE" },
      { id: "xbox-series", name: "Xbox Series X|S", badge: "XS", shelfName: "XBOX SERIES X|S" }
    ]
  },
  {
    manufacturer: "NINTENDO",
    devices: [
      { id: "nes", name: "Nintendo Entertainment System", badge: "NES", shelfName: "NINTENDO ENTERTAINMENT SYSTEM" },
      { id: "snes", name: "Super Nintendo", badge: "SNES", shelfName: "SUPER NINTENDO" },
      { id: "n64", name: "Nintendo 64", badge: "N64", shelfName: "NINTENDO 64" },
      { id: "gamecube", name: "Nintendo GameCube", badge: "GC", shelfName: "NINTENDO GAMECUBE" },
      { id: "wii", name: "Nintendo Wii", badge: "WII", shelfName: "NINTENDO WII" },
      { id: "wii-u", name: "Nintendo Wii U", badge: "WII U", shelfName: "NINTENDO WII U" },
      { id: "switch", name: "Nintendo Switch", badge: "SW", shelfName: "NINTENDO SWITCH" },
      { id: "switch-2", name: "Nintendo Switch 2", badge: "S2", shelfName: "NINTENDO SWITCH 2" },
      { id: "game-boy", name: "Game Boy", badge: "GB", shelfName: "GAME BOY" },
      { id: "game-boy-color", name: "Game Boy Color", badge: "GBC", shelfName: "GAME BOY COLOR" },
      { id: "game-boy-advance", name: "Game Boy Advance", badge: "GBA", shelfName: "GAME BOY ADVANCE" },
      { id: "ds", name: "Nintendo DS", badge: "DS", shelfName: "NINTENDO DS" },
      { id: "3ds", name: "Nintendo 3DS", badge: "3DS", shelfName: "NINTENDO 3DS" }
    ]
  },
  {
    manufacturer: "PLAYSTATION",
    devices: [
      { id: "playstation", name: "PlayStation", badge: "PS", shelfName: "PLAYSTATION" },
      { id: "ps2", name: "PlayStation 2", badge: "PS2", shelfName: "PLAYSTATION 2" },
      { id: "ps3", name: "PlayStation 3", badge: "PS3", shelfName: "PLAYSTATION 3" },
      { id: "ps4", name: "PlayStation 4", badge: "PS4", shelfName: "PLAYSTATION 4" },
      { id: "ps5", name: "PlayStation 5", badge: "PS5", shelfName: "PLAYSTATION 5" },
      { id: "psp", name: "PlayStation Portable", badge: "PSP", shelfName: "PLAYSTATION PORTABLE" },
      { id: "vita", name: "PlayStation Vita", badge: "VITA", shelfName: "PLAYSTATION VITA" }
    ]
  }
];

const deviceCatalogue = new Map(
  deviceGroups.flatMap(group => group.devices.map(device => [device.id, { ...device, manufacturer: group.manufacturer }]))
);

let activeDevices = ["gamecube", "xbox-360"].map(id => {
  if (id === "xbox-360") {
    return { id, name: "Xbox 360", badge: "360", shelfName: "XBOX 360", manufacturer: "XBOX" };
  }
  return deviceCatalogue.get(id);
});

let games = [
  {
    id: 1,
    title: "Super Smash Bros. Melee",
    short: "SMASH BROS. MELEE",
    deviceId: "gamecube",
    platform: "NINTENDO GAMECUBE",
    year: "2001",
    genre: "Fighting",
    description: "Nintendo's fast-paced platform fighter, bringing familiar characters together for an iconic GameCube multiplayer experience.",
    colors: ["#574b80", "#c6b5dc"]
  },
  {
    id: 2,
    title: "Halo 3",
    short: "HALO 3",
    deviceId: "xbox-360",
    platform: "XBOX 360",
    year: "2007",
    genre: "First-person shooter",
    description: "The conclusion to the original Halo trilogy, following the Master Chief's fight to finish the war against the Covenant.",
    colors: ["#4d6554", "#b6c6a0"]
  }
];

let compactView = false;

const sectionsContainer = document.querySelector("#device-sections");
const search = document.querySelector("#search");
const devicePicker = document.querySelector("#device-picker");
const addDeviceButton = document.querySelector("#add-device");
const gameDialog = document.querySelector("#game-dialog");
const addDialog = document.querySelector("#add-dialog");
const gameDevicePicker = document.querySelector("#game-device");
const artworkWorkerInput = document.querySelector("#artwork-worker-url");
const artworkResults = document.querySelector("#artwork-results");
const artworkStatus = document.querySelector("#artwork-status");
const artworkTitleInput = document.querySelector("#game-title");
const manualArtworkInput = document.querySelector("#manual-artwork-url");
let selectedArtwork = null;
let artworkSearchToken = 0;
artworkWorkerInput.value = getArtworkWorkerUrl();

function getDevice(id) {
  return activeDevices.find(device => device.id === id);
}

function renderDevicePicker() {
  const activeIds = new Set(activeDevices.map(device => device.id));
  devicePicker.replaceChildren(new Option("ADD A SYSTEM...", ""));
  for (const group of deviceGroups) {
    const available = group.devices.filter(device => !activeIds.has(device.id));
    if (!available.length) continue;
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.manufacturer;
    for (const device of available) {
      optgroup.append(new Option(device.name, device.id));
    }
    devicePicker.append(optgroup);
  }
  devicePicker.value = "";
  addDeviceButton.disabled = true;
}

function renderGameDevicePicker(preferredDeviceId) {
  gameDevicePicker.replaceChildren();
  for (const device of activeDevices) {
    gameDevicePicker.append(new Option(device.name, device.id));
  }
  if (preferredDeviceId && getDevice(preferredDeviceId)) {
    gameDevicePicker.value = preferredDeviceId;
  }
}

function makeCase(game, index) {
  const [base, highlight] = game.colors || colors[index % colors.length];
  const article = document.createElement("button");
  article.className = "game-case";
  article.type = "button";
  article.style.setProperty("--case-color", base);
  article.style.setProperty("--case-light", highlight);
  article.style.setProperty("--case-index", index);
  if (game.coverUrl) article.style.setProperty("--cover-image", 'url("' + game.coverUrl + '")');
  article.setAttribute("aria-label", `View ${game.title}`);
  article.innerHTML = `
    <span class="case-spine"><span class="case-studio">GAME GALLERY</span><span class="case-title"></span><span class="case-platform"></span></span>
    <span class="case-cover"><span class="cover-orbit"></span><span class="cover-mark"></span><span class="cover-title"></span><span class="cover-edition">COLLECTOR'S EDITION</span></span>
    <span class="case-reflection"></span>`;
  article.querySelector(".case-title").textContent = game.short || game.title.toUpperCase();
  article.querySelector(".cover-title").textContent = game.short || game.title.toUpperCase();
  article.querySelector(".case-platform").textContent = game.platform || "VIDEO GAME";
  article.addEventListener("click", () => openGame(game));
  return article;
}

function makeDeviceSection(device, sectionIndex, filter) {
  const section = document.createElement("section");
  section.className = "device-section";
  section.setAttribute("aria-label", `${device.name} game shelf`);

  const matchingGames = games.filter(game =>
    game.deviceId === device.id && game.title.toLowerCase().includes(filter.toLowerCase())
  );

  const heading = document.createElement("header");
  heading.className = "device-heading";
  const headingMain = document.createElement("div");
  headingMain.className = "device-heading-main";

  const badge = document.createElement("span");
  badge.className = "device-mark";
  badge.textContent = device.badge;

  const titleGroup = document.createElement("div");
  titleGroup.className = "device-title-group";
  const manufacturer = document.createElement("p");
  manufacturer.className = "eyebrow";
  manufacturer.textContent = device.manufacturer;
  const title = document.createElement("h2");
  title.textContent = device.name;
  titleGroup.append(manufacturer, title);
  headingMain.append(badge, titleGroup);

  const headingActions = document.createElement("div");
  headingActions.className = "device-heading-actions";
  const count = document.createElement("span");
  count.className = "device-game-count";
  const total = games.filter(game => game.deviceId === device.id).length;
  count.textContent = `${String(total).padStart(2, "0")} ${total === 1 ? "GAME" : "GAMES"}`;
  const addGame = document.createElement("button");
  addGame.className = "device-add-game";
  addGame.type = "button";
  addGame.textContent = "＋ ADD GAME";
  addGame.addEventListener("click", () => openAddDialog(device.id));
  headingActions.append(count, addGame);
  heading.append(headingMain, headingActions);

  const room = document.createElement("div");
  room.className = "room device-room";
  room.setAttribute("aria-label", `${device.name} shelf`);
  room.innerHTML = `
    <div class="room-glow"></div>
    <div class="room-label"></div>
    <div class="shelf-unit">
      <div class="shelf-top"></div>
      <div class="games-row" aria-live="polite"></div>
      <div class="shelf-board"></div>
      <div class="shelf-shadow"></div>
    </div>
    <div class="room-caption"><span></span></div>`;
  room.querySelector(".room-label").textContent = device.shelfName;
  room.querySelector(".room-caption span").textContent = String(sectionIndex + 1).padStart(2, "0");
  room.querySelector(".room-caption").append(document.createTextNode(` — ${device.manufacturer} COLLECTION`));

  const gamesRow = room.querySelector(".games-row");
  gamesRow.classList.toggle("compact", compactView);
  if (matchingGames.length) {
    matchingGames.forEach((game, index) => gamesRow.append(makeCase(game, index)));
  } else {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = filter
      ? "No matching games on this shelf."
      : "This shelf is ready for your collection.";
    gamesRow.append(empty);
  }

  section.append(heading, room);
  return section;
}

function render(filter = "") {
  sectionsContainer.replaceChildren(
    ...activeDevices.map((device, index) => makeDeviceSection(device, index, filter))
  );
  renderDevicePicker();
}

function openGame(game) {
  document.querySelector("#dialog-title").textContent = game.title;
  document.querySelector("#dialog-platform").textContent = game.platform || "YOUR COLLECTION";
  document.querySelector("#dialog-description").textContent = game.description || "A favorite from your personal game collection.";
  document.querySelector("#dialog-year").textContent = game.year || "Release year unknown";
  document.querySelector("#dialog-genre").textContent = game.genre || "Genre not specified";
  const art = document.querySelector("#dialog-art");
  art.style.setProperty("--case-color", game.colors?.[0] || colors[0][0]);
  art.style.setProperty("--case-light", game.colors?.[1] || colors[0][1]);
  art.style.backgroundImage = game.coverUrl ? 'linear-gradient(180deg, #120d0866, #120d0888), url("' + game.coverUrl + '")' : "";
  art.style.backgroundSize = "cover";
  art.style.backgroundPosition = "center";
  art.textContent = game.short || game.title.toUpperCase();
  gameDialog.showModal();
}

function openAddDialog(deviceId) {
  renderGameDevicePicker(deviceId);
  selectedArtwork = null;
  artworkResults.replaceChildren();
  artworkStatus.textContent = "Select a system and enter a title.";
  manualArtworkInput.value = "";
  artworkTitleInput.value = "";
  addDialog.showModal();
}

search.addEventListener("input", event => render(event.target.value));

document.querySelector("#view-button").addEventListener("click", () => {
  compactView = !compactView;
  render(search.value);
});

devicePicker.addEventListener("change", () => {
  addDeviceButton.disabled = !devicePicker.value;
});

addDeviceButton.addEventListener("click", () => {
  const device = deviceCatalogue.get(devicePicker.value);
  if (!device || getDevice(device.id)) return;
  activeDevices.push({ ...device });
  persistState();
  render(search.value);
});

document.querySelector("#close-dialog").addEventListener("click", () => gameDialog.close());
document.querySelector("#close-add").addEventListener("click", () => addDialog.close());
document.querySelector("#about-button").addEventListener("click", () => document.querySelector("#about-dialog").showModal());
document.querySelector("#close-about").addEventListener("click", () => document.querySelector("#about-dialog").close());

artworkWorkerInput.addEventListener("change", () => saveArtworkWorkerUrl(artworkWorkerInput.value));

document.querySelector("#search-artwork").addEventListener("click", async () => {
  const title = artworkTitleInput.value.trim();
  const deviceId = gameDevicePicker.value;
  const workerUrl = artworkWorkerInput.value.trim();
  if (!title || !deviceId) {
    artworkStatus.textContent = "Enter a title and select a system first.";
    return;
  }
  if (!workerUrl) {
    artworkStatus.textContent = "Add your Cloudflare Worker URL to search.";
    artworkWorkerInput.focus();
    return;
  }
  saveArtworkWorkerUrl(workerUrl);
  const token = ++artworkSearchToken;
  artworkStatus.textContent = "Searching TheGamesDB…";
  artworkResults.replaceChildren();
  selectedArtwork = null;
  try {
    const results = await searchGameArtwork({ title, deviceId, workerUrl });
    if (token !== artworkSearchToken) return;
    if (!results.length) {
      artworkStatus.textContent = "No front covers found. Try another title or paste an image URL below.";
      return;
    }
    artworkStatus.textContent = results.length + " cover option" + (results.length === 1 ? "" : "s") + " found. Select one to use.";
    for (const result of results) {
      const choice = document.createElement("button");
      choice.type = "button";
      choice.className = "artwork-choice";
      choice.setAttribute("aria-pressed", "false");
      const image = document.createElement("img");
      image.src = result.url;
      image.alt = result.title + " box art — " + result.region;
      image.loading = "lazy";
      const caption = document.createElement("span");
      caption.textContent = result.region + " · " + result.title;
      choice.append(image, caption);
      choice.addEventListener("click", () => {
        selectedArtwork = result;
        manualArtworkInput.value = "";
        artworkResults.querySelectorAll(".artwork-choice").forEach(item => {
          item.classList.remove("selected");
          item.setAttribute("aria-pressed", "false");
        });
        choice.classList.add("selected");
        choice.setAttribute("aria-pressed", "true");
      });
      artworkResults.append(choice);
    }
  } catch (error) {
    if (token !== artworkSearchToken) return;
    artworkStatus.textContent = error.message || "Artwork search failed. Check your API key and try again.";
  }
});

manualArtworkInput.addEventListener("input", () => {
  if (manualArtworkInput.value.trim()) {
    selectedArtwork = null;
    artworkResults.querySelectorAll(".artwork-choice").forEach(item => {
      item.classList.remove("selected");
      item.setAttribute("aria-pressed", "false");
    });
  }
});

document.querySelector("#add-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const title = String(form.get("title") || "").trim();
  const deviceId = String(form.get("deviceId") || "");
  const device = getDevice(deviceId);
  if (!title || !device) return;

  games.push({
    id: Date.now(),
    title,
    short: title.toUpperCase(),
    deviceId,
    platform: device.shelfName,
    year: String(form.get("year") || ""),
    genre: String(form.get("genre") || ""),
    description: "A new addition to your personal game gallery.",
    colors: colors[games.length % colors.length],
    coverUrl: selectedArtwork?.url || manualArtworkInput.value.trim() || "",
    artworkSource: selectedArtwork?.source || (manualArtworkInput.value.trim() ? "manual" : ""),
    artworkGameId: selectedArtwork?.sourceGameId || null
  });

  await persistState();
  event.currentTarget.reset();
  addDialog.close();
  render(search.value);
});

async function persistState() {
  try { await saveGalleryState({ games, activeDevices }); }
  catch (error) { console.error("Could not save the game collection:", error); window.alert("Your collection could not be saved. Check available browser storage and try again."); }
}

async function initializeGallery() {
  try {
    const saved = await loadGalleryState();
    if (saved) { games = saved.games; activeDevices = saved.activeDevices; }
    else await persistState();
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (error) {
    console.error("Could not initialize local collection storage:", error);
    artworkStatus.textContent = "Browser storage is unavailable. Changes may not persist.";
  }
  render();
}

initializeGallery();