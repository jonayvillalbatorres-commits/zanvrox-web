// After a deploy, a page that stayed open still references the previous
// build's files. Opening a section whose chunk no longer exists fails with
// "Failed to fetch dynamically imported module". Vite reports that as
// `vite:preloadError`: reload once to get the current build, on the same
// page. A second failure within a minute is a real problem and is reported
// (no reload loop).
const RELOAD_STORAGE_KEY = "zanvrox.web.stale_chunk_reload_at";
const RELOAD_GUARD_MS = 60 * 1000;
const STALE_CHUNK_MESSAGE =
  /(Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS)/i;

let reloading = false;

export function shouldReloadForStaleChunk(lastReloadAt, now = Date.now()) {
  return !lastReloadAt || now - lastReloadAt > RELOAD_GUARD_MS;
}

// True while this page is reloading because of a stale chunk: the error
// raised in the meantime is the symptom the reload fixes, not a failure.
export function isStaleChunkReloadInProgress(message = "") {
  return reloading && STALE_CHUNK_MESSAGE.test(String(message));
}

export function installStaleChunkRecovery(target = window) {
  if (!target?.addEventListener) return;
  target.addEventListener("vite:preloadError", (event) => {
    let lastReloadAt = 0;
    try {
      lastReloadAt =
        Number(target.sessionStorage.getItem(RELOAD_STORAGE_KEY)) || 0;
    } catch {
      // Without storage a loop cannot be ruled out: let the error surface.
      return;
    }
    if (!shouldReloadForStaleChunk(lastReloadAt)) return;
    try {
      target.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
    } catch {
      return;
    }
    event?.preventDefault?.();
    reloading = true;
    target.location.reload();
  });
}

export function __resetStaleChunkRecoveryForTests() {
  reloading = false;
}
