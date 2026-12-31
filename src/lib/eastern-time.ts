import { useEffect, useState } from "react";

// The organization works on Florida time: the year and everything that starts
// on a date change at midnight America/New_York, whatever the visitor's zone.

/** Calendar year in America/New_York. */
export const easternYear = (now = new Date()) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric" }).format(now));

/** Month (1-12) in America/New_York. */
export const easternMonth = (now = new Date()) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "numeric" }).format(now));

/** 2027-01-01 00:00 America/New_York: start of the 2027 fees and membership rules. */
export const RULES_2027_START = Date.parse("2027-01-01T00:00:00-05:00");

export const rules2027Active = (now = Date.now()) => now >= RULES_2027_START;

const MAX_TIMEOUT = 2 ** 31 - 1;

/** Whether the 2027 rules apply; a page left open switches by itself at midnight. */
export function useRules2027() {
  const [active, setActive] = useState(() => rules2027Active());
  useEffect(() => {
    if (active) return;
    let timer: number;
    const check = () => {
      if (rules2027Active()) setActive(true);
      else timer = window.setTimeout(check, Math.min(RULES_2027_START - Date.now(), MAX_TIMEOUT));
    };
    check();
    return () => window.clearTimeout(timer);
  }, [active]);
  return active;
}
