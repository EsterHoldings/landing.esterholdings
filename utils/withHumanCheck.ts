type Challenge = { code: string; site: string; action: string };
type Widget = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
let loading: Promise<Widget> | undefined;

function loadWidget(): Promise<Widget> {
  const current = () => (window as Window & { turnstile?: Widget }).turnstile;
  const api = current();
  if (api) return Promise.resolve(api);
  if (loading) return loading;
  loading = new Promise<Widget>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = undefined;
      reject(new Error("Verification unavailable"));
    };
    const timer = window.setTimeout(fail, 15000);
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timer);
      const widget = current();
      if (widget) resolve(widget);
      else fail();
    };
    document.head.append(script);
  });
  return loading;
}

async function verify(challenge: Challenge): Promise<string> {
  const widget = await loadWidget();
  const dialog = document.createElement("dialog");
  const container = document.createElement("div");
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "Close");
  close.style.cssText = "display:block;margin-left:auto;font-size:24px;cursor:pointer";
  dialog.style.cssText = "margin:auto;padding:12px;border-radius:6px;max-width:98vw;background:#fff;color:#111";
  dialog.append(close, container);
  document.body.append(dialog);
  let id: string | undefined;
  let timeout: number | undefined;
  try {
    dialog.showModal();
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("Verification interrupted"));
      timeout = window.setTimeout(fail, 120000);
      dialog.oncancel = fail;
      close.onclick = fail;
      id = widget.render(container, {
        sitekey: challenge.site,
        action: challenge.action,
        size: window.innerWidth < 350 ? "compact" : "normal",
        callback: resolve,
        "error-callback": fail,
        "expired-callback": fail,
        "timeout-callback": fail,
      });
    });
  } finally {
    clearTimeout(timeout);
    dialog.remove();
    if (id) widget.remove(id);
  }
}

export async function withHumanCheck<T>(send: (token?: string) => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (error) {
    const failure = error as {
      response?: { status?: number; data?: Challenge };
      statusCode?: number;
      data?: Challenge;
    };
    const challenge = failure.response?.data ?? failure.data;
    if (
      (failure.response?.status ?? failure.statusCode) !== 428 ||
      challenge?.code !== "human_check" ||
      !challenge.site ||
      !challenge.action
    )
      throw error;
    return send(await verify(challenge));
  }
}
