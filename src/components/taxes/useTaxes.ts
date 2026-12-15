import { useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getTaxMeta, type CalcInput, type Quote } from "@/config/taxes";

const STATES_KEY = "dcaa.taxes.states";
const CALC_KEY = "dcaa.taxes.calc";

function readSession<T>(key: string): T | null {
  try {
    const v = window.sessionStorage.getItem(key);
    return v == null ? null : (JSON.parse(v) as T);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: the query string still carries the states */
  }
}

export const parseStates = (v: string | null) =>
  (v || "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s, i, all) => /^[A-Z]{2}$/.test(s) && s !== "US" && all.indexOf(s) === i)
    .sort();

/**
 * Replaces the query string of the current page (no new history entry),
 * keeping commas readable: ?states=CO,GA instead of ?states=CO%2CGA.
 */
export function useReplaceQuery() {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  return useCallback(
    (mutate: (p: URLSearchParams) => void) => {
      const p = new URLSearchParams(search);
      mutate(p);
      const s = p.toString().replace(/%2C/gi, ",");
      navigate({ pathname, search: s ? `?${s}` : "", hash }, { replace: true });
    },
    [navigate, pathname, search, hash],
  );
}

/**
 * States the person lived or worked in during the tax year. The query string
 * (?states=CO,GA) wins; otherwise the value kept in sessionStorage, so the
 * choice follows the person across the directory, the profiles and the
 * calculator. `chosen` is false until the person answered (an empty answer
 * means "show me every preparer").
 */
export function useChosenStates() {
  const [params] = useSearchParams();
  const replaceQuery = useReplaceQuery();
  const raw = params.get("states");
  const stored = readSession<string[]>(STATES_KEY);
  const storedText = Array.isArray(stored) ? stored.join(",") : null;
  const fromUrl = raw != null;
  const states = useMemo(() => parseStates(fromUrl ? raw : storedText), [fromUrl, raw, storedText]);
  const chosen = fromUrl || storedText != null;

  useEffect(() => {
    if (fromUrl) writeSession(STATES_KEY, parseStates(raw));
  }, [fromUrl, raw]);

  const setStates = useCallback(
    (next: string[]) => {
      const clean = parseStates(next.join(","));
      writeSession(STATES_KEY, clean);
      replaceQuery((p) => p.set("states", clean.join(",")));
    },
    [replaceQuery],
  );

  return { states, chosen, setStates };
}

/** Query string to keep the chosen states when linking between pages. */
export const statesQuery = (states: string[]) => `?states=${states.join(",")}`;

/** Calculator answers and the last quote, kept for the session. */
export type SavedCalc = {
  answers: Omit<CalcInput, "states">;
  /** State returns of the calculator and the chosen states they started from. */
  stateReturns: string[];
  basedOn: string;
  quote: Quote | null;
  sig: string;
};
export const readSavedCalc = () => readSession<SavedCalc>(CALC_KEY);
export const writeSavedCalc = (v: SavedCalc) => writeSession(CALC_KEY, v);

/** Public metadata of the module (shared cache). */
export function useTaxMeta() {
  return useQuery({ queryKey: ["taxassist-meta"], queryFn: getTaxMeta, staleTime: 10 * 60_000, retry: 1 });
}

/** Page title and description (restored when leaving the page). */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const prevTitle = document.title;
    const tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = tag?.getAttribute("content") ?? null;
    document.title = `${title} | Defensores del CAA`;
    tag?.setAttribute("content", description);
    return () => {
      document.title = prevTitle;
      if (tag && prevDesc != null) tag.setAttribute("content", prevDesc);
    };
  }, [title, description]);
}
