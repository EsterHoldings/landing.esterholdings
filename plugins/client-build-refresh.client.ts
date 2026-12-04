import { defineNuxtPlugin, useRuntimeConfig } from "nuxt/app";

const LAST_BUILD_KEY = "ester:last-build-id";

export default defineNuxtPlugin(() => {
  const buildId = useRuntimeConfig().app.buildId;
  if (buildId) void clearPreviousBuildCache(buildId);
});

async function clearPreviousBuildCache(buildId: string): Promise<void> {
  try {
    if (localStorage.getItem(LAST_BUILD_KEY) === buildId) return;

    const scope = new URL("/", window.location.origin).href;
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.filter(registration => registration.scope === scope).map(reg => reg.unregister())
      );
    }

    if ("caches" in window) {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.filter(name => name.startsWith("workbox-") && name.endsWith(scope)).map(name => caches.delete(name))
      );
    }

    localStorage.setItem(LAST_BUILD_KEY, buildId);
  } catch {
    // Storage can be blocked in this browser. Keep rendering the page.
  }
}
