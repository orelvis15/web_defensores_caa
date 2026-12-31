import { MEMBERS_URL, membersApi } from "@/config/members";
import { rules2027Active } from "@/lib/eastern-time";

// Citas y Clínica Migratoria Virtual: the members backend serves the public
// options (is a clinic day published?), the published clinic day with its
// catalog, and the active legal texts. Booking itself happens in the members
// portal. Collaborator fees are never part of these responses (nor shown).

export type BookingKind = "consulta" | "servicio" | "ayuda";

export const bookingUrl = (tipo: BookingKind) => `${MEMBERS_URL}/citas?tipo=${tipo}`;
export const clinicBookingUrl = (slug: string) => `${MEMBERS_URL}/citas?jornada=${encodeURIComponent(slug)}`;
export const waiverUrl = `${MEMBERS_URL}/exoneracion`;

export type MemberPrice = { tier: string; label: string; percent: number; cents: number };
export type Tier = { key: string; label: string; percent: number };

export type ClinicService = {
  code: string;
  name: string;
  description: string;
  professional: string; // attorney | preparer
  priceCents: number;
  additionalCents: number;
  memberPrices: MemberPrice[];
  documents: string[];
};

export type Clinic = {
  slug: string;
  name: string;
  dates: string[];
  dailyStart: string;
  dailyEnd: string;
  timezone: string;
  languages: string[];
  enrollmentDeadline: string;
  tiers: Tier[];
  appointmentCents: number;
  appointmentMemberPrices: MemberPrice[];
  services: ClinicService[];
  notices: string[];
};

export type LegalText = { code: string; version: string; lang: string; title: string; body: string };

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (...vals: unknown[]) => {
  for (const v of vals) if (typeof v === "number" && !Number.isNaN(v)) return v;
  return null;
};
const list = (v: unknown): Raw[] => {
  if (Array.isArray(v)) return v.map(obj);
  const o = obj(v);
  return Array.isArray(o.items) ? (o.items as unknown[]).map(obj) : [];
};

/** Initial legal consultation when the API does not send its price: $75 from 2027, $50 before. */
const defaultConsultCents = () => (rules2027Active() ? 7500 : 5000);

const TIER_LABELS: Record<string, string> = { standard: "Membresía", plus: "Membresía Plus" };
const DEFAULT_TIERS: Tier[] = [
  { key: "standard", label: "Membresía", percent: 5 },
  { key: "plus", label: "Membresía Plus", percent: 10 },
];

function tiersOf(raw: unknown): Tier[] {
  const l = list(raw);
  if (!l.length) return DEFAULT_TIERS;
  return l.map((t) => {
    const key = str(t.key) || str(t.tier);
    return { key, label: str(t.label) || TIER_LABELS[key] || key, percent: num(t.percent) ?? 0 };
  });
}

/** Member prices: array, `{tier: cents}` or computed from the tier percents. */
function memberPrices(raw: unknown, price: number | null, tiers: Tier[]): MemberPrice[] {
  if (Array.isArray(raw) && raw.length) {
    return raw.map(obj).map((m) => {
      const tier = str(m.tier) || str(m.key);
      return { tier, label: str(m.label) || TIER_LABELS[tier] || tier, percent: num(m.percent) ?? 0, cents: num(m.cents, m.price_cents) ?? 0 };
    });
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return Object.entries(raw as Raw).map(([tier, v]) => {
      const t = tiers.find((x) => x.key === tier);
      return { tier, label: t?.label || TIER_LABELS[tier] || tier, percent: t?.percent ?? 0, cents: typeof v === "number" ? v : num(obj(v).cents) ?? 0 };
    });
  }
  if (price == null) return [];
  return tiers.map((t) => ({ tier: t.key, label: t.label, percent: t.percent, cents: price - Math.round((price * t.percent) / 100) }));
}

/** GET /api/appointments/public/options → is a clinic day published, and its slug. */
export async function getBookingOptions(): Promise<{ clinicPublished: boolean; clinicSlug: string; clinicName: string }> {
  const r = obj(await membersApi<unknown>("/api/appointments/public/options"));
  const c = obj(r.clinic);
  const slug = str(c.slug) || str(r.clinic_slug);
  const published = c.published ?? r.clinic_published ?? !!slug;
  return { clinicPublished: !!published, clinicSlug: slug, clinicName: str(c.name) || str(r.clinic_name) };
}

/** GET /api/appointments/public/clinic → the published clinic day, or null when none is published. */
export async function getPublicClinic(): Promise<Clinic | null> {
  let r: Raw;
  try {
    r = obj(await membersApi<unknown>("/api/appointments/public/clinic"));
  } catch (e) {
    if (e instanceof Error && e.message === "HTTP 404") return null;
    throw e;
  }
  if (r.published === false) return null;
  const day = obj(r.day ?? r.jornada ?? r.clinic_day ?? r);
  if (!str(day.slug) && !str(day.name)) return null;
  const tiers = tiersOf(r.tiers ?? r.member_tiers ?? day.tiers);
  const catalog = obj(r.catalog);
  const appt = obj(r.appointment ?? catalog.appointment);
  const apptCents = num(appt.price_cents, r.appointment_cents) ?? defaultConsultCents();
  const lines = list(r.lines ?? catalog.lines ?? r.services);
  return {
    slug: str(day.slug),
    name: str(day.name) || "Clínica Migratoria Virtual",
    dates: Array.isArray(day.dates) ? (day.dates as string[]) : [],
    dailyStart: str(day.daily_start),
    dailyEnd: str(day.daily_end),
    timezone: str(day.timezone) || "America/New_York",
    languages: Array.isArray(day.languages) ? (day.languages as string[]) : [],
    enrollmentDeadline: str(day.enrollment_deadline),
    tiers,
    appointmentCents: apptCents,
    appointmentMemberPrices: memberPrices(appt.member_prices, apptCents, tiers),
    services: lines.map((s) => {
      const price = num(s.price_cents, s.list_cents);
      return {
        code: str(s.code),
        name: str(s.name) || str(s.code),
        description: str(s.description),
        professional: str(s.professional) || str(s.served_by),
        priceCents: price ?? 0,
        additionalCents: num(s.additional_price_cents, s.additional_cents) ?? price ?? 0,
        memberPrices: memberPrices(s.member_prices, price, tiers),
        documents: Array.isArray(s.documents) ? (s.documents as string[]) : [],
      };
    }),
    notices: (Array.isArray(r.notices) ? r.notices : []).map((n) => (typeof n === "string" ? n : str(obj(n).text))).filter(Boolean),
  };
}

/** GET /api/appointments/public/legal-texts/{code}?lang= → the active version. */
export async function getLegalText(code: string, lang: "es" | "en"): Promise<LegalText> {
  const r = obj(await membersApi<unknown>(`/api/appointments/public/legal-texts/${encodeURIComponent(code)}?lang=${lang}`));
  return { code: str(r.code) || code, version: str(r.version), lang: str(r.lang) || lang, title: str(r.title), body: str(r.body) };
}

export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((cents || 0) / 100);
