import { afterEach, describe, expect, it, vi } from "vitest";
import {
  __resetStaleChunkRecoveryForTests,
  installStaleChunkRecovery,
  isStaleChunkReloadInProgress,
  shouldReloadForStaleChunk,
} from "./staleChunkRecovery";

const fakeWindow = (stored = null) => {
  const listeners = {};
  const storage = new Map(
    stored ? [["zanvrox.web.stale_chunk_reload_at", stored]] : [],
  );
  return {
    listeners,
    addEventListener: (type, fn) => (listeners[type] = fn),
    sessionStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, v),
    },
    location: { reload: vi.fn() },
  };
};

describe("stale chunk recovery after a deploy", () => {
  afterEach(() => __resetStaleChunkRecoveryForTests());

  it("reloads once when a chunk of the previous build is missing", () => {
    const win = fakeWindow();
    installStaleChunkRecovery(win);
    const event = { preventDefault: vi.fn() };
    win.listeners["vite:preloadError"](event);
    expect(win.location.reload).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(
      isStaleChunkReloadInProgress(
        "Failed to fetch dynamically imported module: https://www.zanvrox.com/assets/Home-x.js",
      ),
    ).toBe(true);
    expect(isStaleChunkReloadInProgress("x is undefined")).toBe(false);
  });

  it("does not loop: a second failure within a minute is left to surface", () => {
    const win = fakeWindow(String(Date.now() - 10_000));
    installStaleChunkRecovery(win);
    win.listeners["vite:preloadError"]({ preventDefault: vi.fn() });
    expect(win.location.reload).not.toHaveBeenCalled();
    expect(shouldReloadForStaleChunk(Date.now() - 120_000)).toBe(true);
  });

  it("does nothing without session storage", () => {
    const win = fakeWindow();
    win.sessionStorage.getItem = () => {
      throw new Error("blocked");
    };
    installStaleChunkRecovery(win);
    win.listeners["vite:preloadError"]({ preventDefault: vi.fn() });
    expect(win.location.reload).not.toHaveBeenCalled();
  });
});
