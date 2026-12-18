/**
 * Google Analytics 4 (Google tag) for defensorescaa.org.
 *
 * The measurement id belongs to the "Sitio web defensorescaa.org" web app of the
 * Firebase project ong-app-members (a public value, like any GA id).
 * VITE_GA_MEASUREMENT_ID overrides it; an empty value turns analytics off.
 *
 * Page views are sent by hand on every route change (send_page_view: false),
 * with the address cleaned first: some pages carry access tokens or payment
 * ids in the query string (/entradas/:code?t=…, /cursos/inscripcion/:code?t=…,
 * Stripe's session_id), so only the campaign parameters (utm_*) are kept.
 * The stream's enhanced measurement option "Page changes based on browser
 * history events" must be off, or GA would also send the raw addresses.
 */

const DEFAULT_ID = "G-SKX764CVWH";
const envId = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;
const GA_ID = envId === undefined ? DEFAULT_ID : envId.trim();

// Only the public site counts: not local builds nor Vercel preview URLs.
const PRODUCTION_HOSTS = new Set(["defensorescaa.org", "www.defensorescaa.org"]);

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let started = false;
let lastLocation = "";

/** The address without private query parameters (only utm_* survive) or hash. */
export function cleanUrl(href: string): string {
  try {
    const url = new URL(href);
    for (const key of [...url.searchParams.keys()]) {
      if (!key.toLowerCase().startsWith("utm_")) url.searchParams.delete(key);
    }
    url.hash = "";
    return url.toString();
  } catch {
    return "";
  }
}

function enabled(): boolean {
  return Boolean(GA_ID) && typeof window !== "undefined" && PRODUCTION_HOSTS.has(window.location.hostname);
}

function start(): void {
  if (started) return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  // The Google tag expects the arguments object itself, not an array.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { send_page_view: false, page_location: cleanUrl(window.location.href) });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

/** Records a page view for the current address. Call it after each route change. */
export function trackPageView(): void {
  if (!enabled()) return;
  start();
  const location = cleanUrl(window.location.href);
  if (!location || location === lastLocation) return;
  const referrer = lastLocation || (document.referrer ? cleanUrl(document.referrer) : "");
  lastLocation = location;
  // Later events (scrolls, clicks) report this clean address too.
  window.gtag!("set", { page_location: location, page_referrer: referrer });
  window.gtag!("event", "page_view", {
    page_location: location,
    page_referrer: referrer,
    page_title: document.title,
  });
}
