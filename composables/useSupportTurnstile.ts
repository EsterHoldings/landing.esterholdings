import { onBeforeUnmount, ref, watch } from "vue";

interface Turnstile {
  ready(callback: () => void): void;
  render(
    element: HTMLElement,
    options: {
      sitekey: string;
      action: "landing_support";
      appearance: "interaction-only";
      size: "flexible";
      "response-field": false;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "timeout-callback": () => void;
      "error-callback": () => boolean;
    }
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

const turnstileScriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let turnstileScript: Promise<Turnstile> | undefined;

function loadTurnstile() {
  if (turnstileScript) return turnstileScript;

  turnstileScript = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("Turnstile could not be loaded"));
    };
    const timeout = window.setTimeout(fail, 15000);

    script.src = turnstileScriptUrl;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      const api = (window as Window & { turnstile?: Turnstile }).turnstile;
      if (!api) {
        fail();
        return;
      }

      api.ready(() => {
        window.clearTimeout(timeout);
        resolve(api);
      });
    };
    document.head.append(script);
  }).catch(error => {
    turnstileScript = undefined;
    throw error;
  });

  return turnstileScript;
}

export function useSupportTurnstile(siteKey: string) {
  const element = ref<HTMLElement | null>(null);
  const token = ref("");
  const failed = ref(false);
  let api: Turnstile | undefined;
  let widgetId: string | undefined;

  function markFailed() {
    token.value = "";
    failed.value = true;
  }

  async function reset() {
    token.value = "";
    failed.value = false;

    try {
      if (api && widgetId) {
        api.reset(widgetId);
        return;
      }

      api = await loadTurnstile();
      if (!element.value) return;

      widgetId = api.render(element.value, {
        sitekey: siteKey,
        action: "landing_support",
        appearance: "interaction-only",
        size: "flexible",
        "response-field": false,
        callback: value => {
          token.value = value;
          failed.value = false;
        },
        "expired-callback": () => {
          token.value = "";
        },
        "timeout-callback": markFailed,
        "error-callback": () => {
          markFailed();
          return true;
        },
      });
    } catch {
      markFailed();
    }
  }

  function removeWidget() {
    if (widgetId) api?.remove(widgetId);
    widgetId = undefined;
  }

  watch(
    element,
    container => {
      if (siteKey && container) void reset();
      else removeWidget();
    },
    { flush: "post" }
  );
  onBeforeUnmount(removeWidget);

  return { element, token, failed, reset };
}
