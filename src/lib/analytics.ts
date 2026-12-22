/**
 * Google Analytics 4 (Google tag) for defensorescaa.org.
 *
 * The measurement id belongs to the "Sitio web defensorescaa.org" web app of the
 * Firebase project ong-app-members (a public value, like any GA id).
 * VITE_GA_MEASUREMENT_ID overrides it; an empty value turns analytics off.
 *
 * Some pages carry access tokens or payment ids in the query string
 * (/entradas/:code?t=…, /cursos/inscripcion/:code?t=…, Stripe's session_id), and
 * /verificar/:number (the QR of a certificate) names one person's document.
 * The Google tag sends a page view of the raw address as soon as it loads,
 * whatever send_page_view or page_location say, so cleaning the address is not
 * enough: while the address has any query parameter other than utm_*, GA is
 * switched off with its own flag (window["ga-disable-<id>"]), which stops every
 * hit, page views and enhanced-measurement events alike.
 *
 * The first page view is the one the tag sends when it loads (only when the
 * address is clean); later route changes are sent from here. The stream's
 * enhanced measurement option "Page changes based on browser history events"
 * must stay off, or route changes would be counted twice.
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
let pageViewSent = false; // the tag's own page view on load, or one sent from here
let lastHref = "";
let previous = ""; // last address seen, cleaned, used as the referrer

function isTrackingParam(key: string): boolean {
  return key.toLowerCase().startsWith("utm_");
}

/** True when the address carries query parameters that must not reach GA. */
export function hasPrivateParams(href: string): boolean {
  try {
    return [...new URL(href).searchParams.keys()].some((key) => !isTrackingParam(key));
  } catch {
    return true;
  }
}

/**
 * Pages whose address names one person's document (/verificar/:number):
 * GA never sees them, and as a referrer the number is replaced.
 */
const PRIVATE_PATH = /^\/verificar\/[^/]+/;

export function hasPrivatePath(href: string): boolean {
  try {
    return PRIVATE_PATH.test(new URL(href).pathname);
  } catch {
    return true;
  }
}

/** The address without private query parameters (only utm_* survive), hash or document number. */
export function cleanUrl(href: string): string {
  try {
    const url = new URL(href);
    for (const key of [...url.searchParams.keys()]) {
      if (!isTrackingParam(key)) url.searchParams.delete(key);
    }
    url.hash = "";
    if (PRIVATE_PATH.test(url.pathname)) url.pathname = "/verificar/documento";
    return url.toString();
  } catch {
    return "";
  }
}

function enabled(): boolean {
  return Boolean(GA_ID) && typeof window !== "undefined" && PRODUCTION_HOSTS.has(window.location.hostname);
}

function setDisabled(disabled: boolean): void {
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = disabled;
}

function start(): void {
  started = true;
  window.dataLayer = window.dataLayer || [];
  // The Google tag expects the arguments object itself, not an array.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

/** Records a page view for the current address. Call it after each route change. */
export function trackPageView(): void {
  if (!enabled()) return;
  const href = window.location.href;
  if (href === lastHref) return;
  lastHref = href;

  const location = cleanUrl(href);
  const isPrivate = hasPrivateParams(href) || hasPrivatePath(href);
  // Set before anything can be sent for this address.
  setDisabled(isPrivate);

  if (!started) {
    start();
    // On a clean address the tag counts this first page view by itself.
    if (!isPrivate) pageViewSent = true;
  } else if (!isPrivate) {
    window.gtag!("event", "page_view", {
      page_location: location,
      page_referrer: pageViewSent ? previous : previous || cleanUrl(document.referrer),
      page_title: document.title,
    });
    pageViewSent = true;
  }
  previous = location;
}
