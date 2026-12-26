const DATABASE_NAME = "game-gallery";
const DATABASE_VERSION = 1;
const STATE_STORE = "galleryState";
const STATE_KEY = "collection";
let databasePromise;

function openDatabase() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB is not supported by this browser."));
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STATE_STORE)) database.createObjectStore(STATE_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => { const database = request.result; database.onversionchange = () => database.close(); resolve(database); };
    request.onerror = () => reject(request.error || new Error("Could not open the game collection database."));
    request.onblocked = () => reject(new Error("The game collection database upgrade is blocked by another open tab."));
  }).catch(error => { databasePromise = null; throw error; });
  return databasePromise;
}

export async function loadGalleryState() {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STATE_STORE, "readonly");
    const request = transaction.objectStore(STATE_STORE).get(STATE_KEY);
    request.onsuccess = () => resolve(request.result?.value ?? null);
    request.onerror = () => reject(request.error || new Error("Could not read the saved game collection."));
    transaction.onabort = () => reject(transaction.error || new Error("Reading the game collection was aborted."));
  });
}

export async function saveGalleryState(state) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STATE_STORE, "readwrite");
    transaction.objectStore(STATE_STORE).put({ id: STATE_KEY, value: { games: state.games, activeDevices: state.activeDevices, updatedAt: new Date().toISOString() } });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not save the game collection."));
    transaction.onabort = () => reject(transaction.error || new Error("Saving the game collection was aborted."));
  });
}