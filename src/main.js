import "./style.css";

const colors = [
  ["#a85f43", "#e4b17e"], ["#345c70", "#9cb9bd"], ["#6d526f", "#d4a5b8"],
  ["#60704e", "#c4c18e"], ["#9a7547", "#e4c48e"], ["#4c536f", "#9aa9cd"],
  ["#8e4b43", "#d89b7d"], ["#536d69", "#b1c2ad"], ["#78634a", "#d2b48c"],
  ["#52617c", "#a9b7cd"], ["#8b6655", "#d6b09a"], ["#66784f", "#b9c48b"]
];

const initialGames = [
  { id: 1, title: "The Legend of Zelda: Tears of the Kingdom", short: "TEARS OF THE KINGDOM", platform: "NINTENDO SWITCH", year: "2023", genre: "Adventure", description: "An expansive journey through the skies and lands of Hyrule.", colors: colors[0] },
  { id: 2, title: "Red Dead Redemption 2", short: "RED DEAD REDEMPTION II", platform: "PLAYSTATION 4", year: "2018", genre: "Action Adventure", description: "A sweeping western epic about an outlaw gang and the end of an era.", colors: colors[1] },
  { id: 3, title: "Hades", short: "HADES", platform: "PC", year: "2020", genre: "Roguelike", description: "Fight your way out of the Underworld in this fast-paced mythic adventure.", colors: colors[2] },
  { id: 4, title: "Hollow Knight", short: "HOLLOW KNIGHT", platform: "PC", year: "2017", genre: "Metroidvania", description: "Explore a beautifully haunting, interconnected underground kingdom.", colors: colors[3] },
  { id: 5, title: "Elden Ring", short: "ELDEN RING", platform: "PLAYSTATION 5", year: "2022", genre: "Action RPG", description: "Discover the mysteries of the Lands Between in a vast fantasy world.", colors: colors[4] },
  { id: 6, title: "The Last of Us Part II", short: "THE LAST OF US PART II", platform: "PLAYSTATION 4", year: "2020", genre: "Action Adventure", description: "A story of survival, loss, and the consequences of violence.", colors: colors[5] },
  { id: 7, title: "Stardew Valley", short: "STARDEW VALLEY", platform: "PC", year: "2016", genre: "Simulation", description: "Build a new life, one season at a time, in a little country town.", colors: colors[6] },
  { id: 8, title: "Metroid Dread", short: "METROID DREAD", platform: "NINTENDO SWITCH", year: "2021", genre: "Action", description: "Samus faces an unstoppable threat on a mysterious alien planet.", colors: colors[7] },
  { id: 9, title: "Ghost of Tsushima", short: "GHOST OF TSUSHIMA", platform: "PLAYSTATION 4", year: "2020", genre: "Action Adventure", description: "Become the Ghost and defend Tsushima in a beautiful open world.", colors: colors[8] },
  { id: 10, title: "Disco Elysium", short: "DISCO ELYSIUM", platform: "PC", year: "2019", genre: "RPG", description: "A detective RPG where your mind is your greatest tool.", colors: colors[9] },
  { id: 11, title: "Celeste", short: "CELESTE", platform: "NINTENDO SWITCH", year: "2018", genre: "Platformer", description: "Help Madeline climb a mountain and face her inner struggles.", colors: colors[10] },
  { id: 12, title: "Control", short: "CONTROL", platform: "PC", year: "2019", genre: "Action Adventure", description: "Explore a shifting, mysterious government building in this supernatural thriller.", colors: colors[11] }
];

let games = [...initialGames];
let selectedGame = null;
let compactView = false;

const shelf = document.querySelector("#games-row");
const gameCount = document.querySelector("#game-count");
const search = document.querySelector("#search");
const gameDialog = document.querySelector("#game-dialog");
const addDialog = document.querySelector("#add-dialog");

function makeCase(game, index) {
  const [base, highlight] = game.colors || colors[index % colors.length];
  const article = document.createElement("button");
  article.className = "game-case";
  article.type = "button";
  article.style.setProperty("--case-color", base);
  article.style.setProperty("--case-light", highlight);
  article.style.setProperty("--case-index", index);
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

function render(filter = "") {
  const filtered = games.filter(game => game.title.toLowerCase().includes(filter.toLowerCase()));
  shelf.replaceChildren(...filtered.map(makeCase));
  shelf.classList.toggle("compact", compactView);
  gameCount.textContent = String(games.length).padStart(2, "0");
  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No games found. Try another search.";
    shelf.append(empty);
  }
}

function openGame(game) {
  selectedGame = game;
  document.querySelector("#dialog-title").textContent = game.title;
  document.querySelector("#dialog-platform").textContent = game.platform || "YOUR COLLECTION";
  document.querySelector("#dialog-description").textContent = game.description || "A favorite from your personal game collection.";
  document.querySelector("#dialog-year").textContent = game.year || "Release year unknown";
  document.querySelector("#dialog-genre").textContent = game.genre || "Genre not specified";
  const art = document.querySelector("#dialog-art");
  art.style.setProperty("--case-color", game.colors?.[0] || colors[0][0]);
  art.style.setProperty("--case-light", game.colors?.[1] || colors[0][1]);
  art.textContent = game.short || game.title.toUpperCase();
  gameDialog.showModal();
}

search.addEventListener("input", event => render(event.target.value));
document.querySelector("#view-button").addEventListener("click", () => {
  compactView = !compactView;
  render(search.value);
});
document.querySelector("#add-game").addEventListener("click", () => addDialog.showModal());
document.querySelector("#close-dialog").addEventListener("click", () => gameDialog.close());
document.querySelector("#close-add").addEventListener("click", () => addDialog.close());
document.querySelector("#about-button").addEventListener("click", () => document.querySelector("#about-dialog").showModal());
document.querySelector("#close-about").addEventListener("click", () => document.querySelector("#about-dialog").close());

document.querySelector("#add-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const title = String(form.get("title")).trim();
  if (!title) return;
  const palette = colors[games.length % colors.length];
  games.push({
    id: Date.now(),
    title,
    short: title.toUpperCase(),
    platform: String(form.get("platform") || "YOUR COLLECTION").toUpperCase(),
    year: String(form.get("year") || ""),
    genre: String(form.get("genre") || ""),
    description: "A new addition to your personal game gallery.",
    colors: palette
  });
  event.currentTarget.reset();
  addDialog.close();
  render(search.value);
});

render();
