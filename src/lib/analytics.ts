import { DEVELOPER_CREDIT, GOOGLE_ANALYTICS_ID } from "@/lib/site-config";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  familiaAnalyticsInitialized?: boolean;
};

const PORTFOLIO_ORIGIN = new URL(DEVELOPER_CREDIT.url).origin;
const PUBLIC_PATH = /^\/(?:$|quem-somos\/?$|ministerios\/?$|agenda(?:\/|$)|avisos\/?$|galeria(?:\/|$)|contribua\/?$|visite-nos\/?$)/;

export function isAnalyticsPage(pathname: string): boolean {
  return PUBLIC_PATH.test(pathname);
}

function analyticsWindow() {
  return window as AnalyticsWindow;
}

/** Os parâmetros dos eventos próprios são fixos: nunca texto de formulário ou conversa. */
export function trackEvent(name: string, parameters: Record<string, string | number> = {}) {
  if (typeof window === "undefined" || !isAnalyticsPage(window.location.pathname)) return;
  analyticsWindow().gtag?.("event", name, {
    ...parameters,
    page_path: window.location.pathname,
    send_to: GOOGLE_ANALYTICS_ID,
    transport_type: "beacon",
  });
}

export function classifyAnalyticsLink(href: string, origin: string): { name: string; parameters: Record<string, string | number> } | null {
  let url: URL;
  try { url = new URL(href, origin); } catch { return null; }
  if (url.protocol === "mailto:") return { name: "email_click", parameters: {} };
  if (url.protocol === "tel:") return { name: "phone_click", parameters: {} };
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.origin === origin) {
    if (!isAnalyticsPage(url.pathname)) return null;
    const name = /\/inscricao\/?$/.test(url.pathname) ? "registration_click"
      : /\/ics\/?$/.test(url.pathname) ? "calendar_click" : "navigation_click";
    return { name, parameters: { destination_path: url.pathname } };
  }
  const host = url.hostname;
  const name = url.origin === PORTFOLIO_ORIGIN ? "portfolio_click"
    : /(^|\.)(wa\.me|whatsapp\.com)$/.test(host) ? "whatsapp_click"
    : /(^|\.)(google\.[a-z.]+|maps\.app\.goo\.gl)$/.test(host) && /maps/i.test(url.href) ? "map_click"
    : /(^|\.)(instagram\.com|youtube\.com|youtu\.be|spotify\.com)$/.test(host) ? "social_click"
    : "outbound_click";
  return { name, parameters: { destination_domain: host } };
}

/** O contêiner já mede page_view no carregamento e no histórico. Não enviamos outro. */
export function installPublicAnalytics() {
  const target = analyticsWindow();
  target.dataLayer ??= [];
  target.gtag ??= function () {
    // O protocolo do Google usa a fila de comandos com o objeto arguments.
    // eslint-disable-next-line prefer-rest-params -- Formato oficial de comandos gtag na dataLayer.
    target.dataLayer!.push(arguments);
  };

  function syncLocation(href: string | URL = window.location.href) {
    const url = new URL(href, window.location.href);
    const enabled = isAnalyticsPage(url.pathname);
    (window as unknown as Record<string, unknown>)[`ga-disable-${GOOGLE_ANALYTICS_ID}`] = !enabled;
    // Localização inicial sem query/fragmento; mudanças de página são medidas pelo Google.
    target.gtag!("set", "page_location", `${url.origin}${url.pathname}`);
    return enabled;
  }

  syncLocation();
  if (!target.familiaAnalyticsInitialized) {
    target.familiaAnalyticsInitialized = true;
    target.gtag("js", new Date());
    target.gtag("set", "allow_ad_personalization_signals", false);
    target.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  }

  // Executa antes do observador de histórico do Google, também ao sair para o painel.
  const history = window.history;
  const previousPush = history.pushState;
  const previousReplace = history.replaceState;
  const push: History["pushState"] = function (data, unused, url) {
    if (url != null) syncLocation(url);
    return previousPush.call(history, data, unused, url);
  };
  const replace: History["replaceState"] = function (data, unused, url) {
    if (url != null) syncLocation(url);
    return previousReplace.call(history, data, unused, url);
  };
  history.pushState = push;
  history.replaceState = replace;
  const onPop = () => { syncLocation(); };
  window.addEventListener("popstate", onPop);

  function onClick(event: MouseEvent) {
    if (!isAnalyticsPage(window.location.pathname) || !(event.target instanceof Element)) return;
    const element = event.target.closest<HTMLElement>("a[href],button,[data-analytics]");
    if (!element || element.hasAttribute("disabled") || element.getAttribute("aria-disabled") === "true") return;
    const location = element.closest("header") ? "header" : element.closest("footer") ? "footer" : "content";
    const action = element.dataset.analytics;
    if (action === "pix_copy") return; // Só conta após o clipboard confirmar o sucesso.
    const link = element.closest<HTMLAnchorElement>("a[href]");
    if (link) {
      const classified = classifyAnalyticsLink(link.href, window.location.origin);
      if (classified) trackEvent(action === "registration_click" ? action : classified.name, { ...classified.parameters, location });
    } else {
      trackEvent("button_click", { action: action ?? "button", location });
    }
  }
  document.addEventListener("click", onClick, true);

  const depths = new Set<number>();
  let scrollPath = window.location.pathname;
  function onScroll() {
    if (scrollPath !== window.location.pathname) { depths.clear(); scrollPath = window.location.pathname; }
    const height = document.documentElement.scrollHeight - window.innerHeight;
    if (height <= 0) return;
    const percent = Math.round(window.scrollY / height * 100);
    for (const depth of [25, 50, 75, 90]) {
      if (percent >= depth && !depths.has(depth)) {
        depths.add(depth);
        trackEvent("scroll_depth", { percent_scrolled: depth });
      }
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    document.removeEventListener("click", onClick, true);
    window.removeEventListener("popstate", onPop);
    window.removeEventListener("scroll", onScroll);
    if (history.pushState === push) history.pushState = previousPush;
    if (history.replaceState === replace) history.replaceState = previousReplace;
  };
}
