import { MEMBERS_URL, membersApi, membersPost } from "@/config/members";
import { easternMonth, easternYear } from "@/lib/eastern-time";

// Asistencia tributaria (Programa de Profesionales Asociados): the members
// backend serves the public directory of tax preparers, the price
// calculator and the quote PDF. Booking, login and the secure portal live in
// the members portal (/impuestos/...). The ONG never charges the client: the
// contract and the payment are with the preparer. Never PTIN/EFIN here.

const BASE = "/api/taxassist/public";

export const DIRECTORY_NOTICE =
  "Los preparadores son profesionales independientes. La ONG no prepara declaraciones. El contrato y el pago son con el preparador.";
export const ESTIMATE_NOTICE = "Precio estimado. El preparador lo confirmará por escrito antes de empezar.";
export const VERIFIED_BADGE = "Credenciales verificadas por la ONG";

/** «¿Necesita ayuda gratuita?» → social case request (Casos de Ayuda comunitaria). */
export const freeHelpUrl = `${MEMBERS_URL}/solicitar-ayuda?tipo=preparacion_impuestos`;

/** «Reservar» → members portal (login with Google or a portal account). */
export function taxBookingUrl(slug: string, states: string[], quoteId?: string, need: TaxNeed = PERSONAL_NEED) {
  const qs = [`states=${states.map(encodeURIComponent).join(",")}`];
  if (need.form) qs.push(`form=${encodeURIComponent(need.form)}`);
  if (need.form && need.both) qs.push("both=1");
  if (quoteId) qs.push(`quote=${encodeURIComponent(quoteId)}`);
  return `${MEMBERS_URL}/impuestos/reservar/${encodeURIComponent(slug)}?${qs.join("&")}`;
}

export const quotePdfUrl = (id: string) => `${MEMBERS_URL}${BASE}/quotes/${encodeURIComponent(id)}/pdf`;

// ---------------------------------------------------------------- business returns

/** Forms of a business return a client can ask for. */
export const BUSINESS_FORMS = ["1065", "1120-S", "1120", "5472"] as const;
export type BusinessForm = (typeof BUSINESS_FORMS)[number];
export const isBusinessForm = (v: unknown): v is BusinessForm => BUSINESS_FORMS.includes(v as BusinessForm);

/** What the person needs: personal (form ""), the business one, or both. */
export type TaxNeed = { form: BusinessForm | ""; both: boolean };
export const PERSONAL_NEED: TaxNeed = { form: "", both: false };

/** The form depends on the owners and on the election before the IRS, so the person chooses the kind of business. */
export const BUSINESS_KINDS: { key: BusinessForm | "schedule_c"; label: string }[] = [
  { key: "schedule_c", label: "LLC de un solo dueño, sin elección especial ante el IRS" },
  { key: "1065", label: "LLC de dos o más dueños, o sociedad (Form 1065)" },
  { key: "1120-S", label: "LLC o corporación con elección S aceptada (Form 1120-S)" },
  { key: "1120", label: "Corporación C, o LLC que eligió serlo (Form 1120)" },
  { key: "5472", label: "LLC de un solo dueño extranjero no residente (Form 5472)" },
];

export const BUSINESS_CASE_LABELS: Record<string, string> = {
  "5472": "Dueño extranjero (Form 5472)",
  multi_state: "Operaciones en varios estados",
  amendments: "Enmiendas",
};

// ---------------------------------------------------------------- types

export type Option = { key: string; label: string };
export type StateOption = { code: string; name: string };
export type Chapter = { id: string; name: string };

/** One row of the fee schedule (taxdomain.FeeItem). */
export type FeeItem = {
  code: string;
  label: string;
  min_cents: number;
  max_cents: number;
  open?: boolean;
  extra_cents?: number;
  pending_board?: boolean;
};

export type TaxMeta = {
  season: number;
  taxYear: number;
  notice: string;
  estimateNotice: string;
  membershipText: string;
  states: StateOption[];
  languages: Option[];
  services: Option[];
  modalities: Option[];
  chapters: Chapter[];
  schedule: { version: number; items: FeeItem[] };
  /** The members backend already serves business returns. */
  businessReady: boolean;
  memberDiscountBp: number;
  quarterlyCents: number;
  quarterlyPlusCents: number;
  monthlyCents: number;
  monthlyPlusCents: number;
};

/** Public card of a preparer (README §6.1); the detail adds bio_en, office, schedule, accepts_ref. */
export type PreparerCard = {
  id: string;
  slug: string;
  name: string;
  photoUrl: string;
  bio: string;
  credential: string;
  credentialLabel: string;
  badge: string;
  languages: string[];
  chapterId: string;
  chapterName: string;
  city: string;
  cityState: string;
  modality: string;
  states: string[];
  statesLabel: string;
  paymentMethods: string[];
  services: string[];
  nextSlots: string[];
  coversAll: boolean;
  missingStates: string[];
  office: string;
  schedule: string;
  acceptsRef: boolean;
  /** Business returns; businessLabel is "" while the backend does not send it. */
  business: boolean;
  businessLabel: string;
  businessForms: string[];
  businessCases: string[];
  businessStates: string[];
  businessYears: number;
};

/** Calculator answers (taxdomain.CalcInput, JSON tags). Never a refund amount. */
export type CalcInput = {
  return_type: "original" | "amend_same" | "amend_other";
  corrections?: number;
  filing_joint?: boolean;
  w2: number;
  int_1099: number;
  div_1099: number;
  schedule_a: boolean;
  dependents: number;
  has_1095a: boolean;
  form_2441: number;
  form_8863: number;
  schedule_c: number;
  schedule_e: number;
  nec_1099: number;
  k_1099: number;
  schedule_d_complex: boolean;
  r_1099: number;
  g_1099: number;
  ssa_1099: number;
  b_1099: number;
  misc_1099: number;
  eic?: boolean;
  states: string[];
  /** Business return: the personal answers are ignored. */
  business?: BusinessInput;
};

export type BusinessInput = {
  form: BusinessForm;
  owners: number;
  /** Extra forms with manual data: 4562, 1125-A, 1125-E, 7004… */
  forms: number;
  form_8825: number;
  asset_sale: boolean;
};

/** A charged concept (taxdomain.Line). */
export type PriceLine = {
  code: string;
  label: string;
  qty: number;
  unit_min_cents: number;
  unit_max_cents: number;
  open?: boolean;
  min_cents: number;
  max_cents: number;
  rule?: string;
  pending_board?: boolean;
};

/** Something not charged, with the reason (taxdomain.FreeLine). */
export type FreeLine = { label: string; reason: string };

/** Calculator result (taxdomain.Pricing). */
export type Pricing = {
  schedule_version: number;
  code?: string;
  lines: PriceLine[];
  not_charged: FreeLine[];
  regular_min_cents: number;
  regular_max_cents: number;
  open?: boolean;
  discount_bp?: number;
  discount_min_cents?: number;
  discount_max_cents?: number;
  discount_label?: string;
  total_min_cents: number;
  total_max_cents: number;
  soc?: boolean;
  savings_min_cents?: number;
  savings_max_cents?: number;
  regular_text: string;
  total_text: string;
  notice: string;
};

/** Saved calculator result (taxdomain.Quote): pricing = non-member REF, member = with the member discount. */
export type Quote = {
  id: string;
  input: CalcInput;
  pricing: Pricing;
  member: Pricing;
  preparer_id?: string;
  created_at: string;
};

// ---------------------------------------------------------------- labels

export const MODALITY_LABELS: Record<string, string> = {
  in_person: "Presencial en el local de la ONG",
  remote: "Remota",
  both: "Presencial o remota",
};

/** Filter options: presencial / remota / ambas. */
export const MODALITY_FILTERS: Option[] = [
  { key: "in_person", label: "Presencial" },
  { key: "remote", label: "Remota" },
  { key: "both", label: "Ambas" },
];

const CREDENTIAL_LABELS: Record<string, string> = {
  cpa: "Contador Público Certificado (CPA)",
  ea: "Agente Inscrito ante el IRS (EA)",
  attorney: "Abogado/a",
  ptin: "Preparador/a con PTIN",
};

const LANGUAGE_NAMES: Record<string, string> = { es: "Español", en: "Inglés", pt: "Portugués", fr: "Francés", ht: "Creole haitiano" };

/** States without an individual income tax return (no state return to prepare). */
export const NO_INCOME_TAX_STATES = ["AK", "FL", "NV", "NH", "SD", "TN", "TX", "WA", "WY"];

/** 50 states + DC, used when /meta does not answer. */
export const US_STATES: StateOption[] = Object.entries({
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
}).map(([code, name]) => ({ code, name }));

export const stateName = (code: string, states: StateOption[] = US_STATES) =>
  states.find((s) => s.code === code)?.name || US_STATES.find((s) => s.code === code)?.name || code;

export const languageLabel = (key: string, meta?: TaxMeta) =>
  meta?.languages.find((l) => l.key === key)?.label || LANGUAGE_NAMES[key] || key;

export const modalityLabel = (key: string) => MODALITY_LABELS[key] || key;

/**
 * Tax year shown until /meta answers: from October on, the coming season is
 * for the current year (Dec 2026 → tax year 2026, season 2027).
 */
export function defaultTaxYear(now = new Date()) {
  return easternMonth(now) >= 10 ? easternYear(now) : easternYear(now) - 1;
}

// ---------------------------------------------------------------- money

/** "$1,234" (whole dollars) or "$1,234.50" — same as taxdomain.Dollars. */
export function dollars(cents: number) {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = abs % 100;
  return `${neg ? "−" : ""}$${whole}${frac ? `.${String(frac).padStart(2, "0")}` : ""}`;
}

/** "$320", "$280 a $320" or "desde $250" — same as taxdomain.RangeText. */
export function rangeText(min: number, max: number, open?: boolean) {
  if (open) return `desde ${dollars(min)}`;
  if (max > min) return `${dollars(min)} a ${dollars(max)}`;
  return dollars(min);
}

/** Discount shown as its own line: "−$16", "−$14 a −$16" or "−$13 o más". */
export function discountText(min: number, max: number, open?: boolean) {
  if (open) return `−${dollars(min)} o más`;
  if (max > min) return `−${dollars(min)} a −${dollars(max)}`;
  return `−${dollars(min)}`;
}

export const percentLabel = (bp: number) =>
  bp % 100 === 0 ? `${bp / 100} %` : `${String(bp / 100).replace(".", ",")} %`;

// ---------------------------------------------------------------- normalizers

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const num = (v: unknown, def = 0) => (typeof v === "number" && !Number.isNaN(v) ? v : def);
const strs = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : str(obj(x).label) || str(obj(x).key))).filter(Boolean) : [];
const options = (v: unknown, labels: Record<string, string> = {}): Option[] =>
  Array.isArray(v)
    ? v
        .map((x) => {
          if (typeof x === "string") return { key: x, label: labels[x] || x };
          const o = obj(x);
          const key = str(o.key) || str(o.code) || str(o.id) || str(o.value);
          return { key, label: str(o.label) || str(o.name) || labels[key] || key };
        })
        .filter((o) => o.key)
    : [];

function normalizeMeta(raw: unknown): TaxMeta {
  const r = obj(raw);
  const states = (Array.isArray(r.states) ? r.states : [])
    .map((x) => (typeof x === "string" ? { code: x, name: stateName(x) } : { code: str(obj(x).code), name: str(obj(x).name) }))
    .filter((s) => s.code && s.code !== "US");
  const schedule = obj(r.schedule);
  const season = num(r.season, 2027);
  return {
    season,
    taxYear: num(r.tax_year, season - 1),
    notice: str(r.notice) || DIRECTORY_NOTICE,
    estimateNotice: str(r.estimate_notice) || ESTIMATE_NOTICE,
    membershipText: str(r.membership_text),
    states: states.length ? states.map((s) => ({ ...s, name: s.name || stateName(s.code) })) : US_STATES,
    languages: options(r.languages, LANGUAGE_NAMES),
    services: options(r.services),
    modalities: options(r.modalities, MODALITY_LABELS),
    chapters: (Array.isArray(r.chapters) ? r.chapters : [])
      .map((c) => ({ id: str(obj(c).id) || str(obj(c).key), name: str(obj(c).name) || str(obj(c).label) }))
      .filter((c) => c.id),
    schedule: {
      version: num(schedule.version),
      items: Array.isArray(schedule.items) ? (schedule.items as FeeItem[]) : [],
    },
    businessReady: Array.isArray(r.business_forms),
    memberDiscountBp: num(r.member_discount_bp, 500),
    quarterlyCents: num(r.quarterly_cents, 1500),
    quarterlyPlusCents: num(r.quarterly_plus_cents, 3000),
    monthlyCents: num(r.monthly_cents, 500),
    monthlyPlusCents: num(r.monthly_plus_cents, 1000),
  };
}

function normalizeCard(raw: unknown): PreparerCard {
  const r = obj(raw);
  const credential = str(r.credential);
  return {
    id: str(r.id),
    slug: str(r.slug),
    name: str(r.name),
    photoUrl: str(r.photo_url),
    bio: str(r.bio),
    credential,
    credentialLabel: str(r.credential_label) || CREDENTIAL_LABELS[credential] || "",
    badge: str(r.badge) || VERIFIED_BADGE,
    languages: strs(r.languages),
    chapterId: str(r.chapter_id),
    chapterName: str(r.chapter_name),
    city: str(r.city),
    cityState: str(r.city_state),
    modality: str(r.modality),
    states: strs(r.states).map((s) => s.toUpperCase()),
    statesLabel: str(r.states_label),
    paymentMethods: strs(r.payment_methods),
    services: strs(r.services),
    nextSlots: strs(r.next_slots),
    coversAll: r.covers_all !== false,
    missingStates: strs(r.missing_states),
    office: str(r.office),
    schedule: str(r.schedule),
    acceptsRef: r.accepts_ref !== false,
    business: r.business === true,
    businessLabel: str(r.business_label),
    businessForms: strs(r.business_forms),
    businessCases: strs(r.business_cases),
    businessStates: strs(r.business_states).map((s) => s.toUpperCase()),
    businessYears: num(r.business_years),
  };
}

// ---------------------------------------------------------------- API

/** GET /meta → season, tax year, notices, filter catalogs, fee schedule, membership prices. */
export async function getTaxMeta(): Promise<TaxMeta> {
  return normalizeMeta(await membersApi<unknown>(`${BASE}/meta`));
}

export type PreparerFilters = {
  state?: string;
  chapter_id?: string;
  city?: string;
  modality?: string;
  language?: string;
  service?: string;
  /** "1": only who does business returns. */
  business?: string;
  form?: string;
};

/** GET /preparers?states=CO,GA&… → cards ranked: the ones covering every wanted state first. */
export async function listPreparers(states: string[], filters: PreparerFilters = {}): Promise<{ items: PreparerCard[]; wanted: string[] }> {
  const qs = new URLSearchParams();
  if (states.length) qs.set("states", states.join(","));
  for (const [k, v] of Object.entries(filters)) if (v) qs.set(k, v);
  const query = qs.toString();
  const r = obj(await membersApi<unknown>(`${BASE}/preparers${query ? `?${query}` : ""}`));
  const items = (Array.isArray(r.items) ? r.items : []).map(normalizeCard);
  return { items, wanted: strs(r.wanted) };
}

/** GET /preparers/{slug} → the full profile, or null when it is not published. */
export async function getPreparer(slug: string, states: string[] = []): Promise<PreparerCard | null> {
  const qs = states.length ? `?states=${encodeURIComponent(states.join(","))}` : "";
  try {
    return normalizeCard(await membersApi<unknown>(`${BASE}/preparers/${encodeURIComponent(slug)}${qs}`));
  } catch (e) {
    if (e instanceof Error && e.message === "HTTP 404") return null;
    throw e;
  }
}

/** POST /quote → saved estimate (pricing for non-members + member variant). */
export const createQuote = (input: CalcInput, preparerSlug?: string) =>
  membersPost<Quote>(`${BASE}/quote`, preparerSlug ? { input, preparer_slug: preparerSlug } : { input });

export type BusinessRequest = {
  name: string;
  email: string;
  phone: string;
  form: string;
  states: string[];
  note: string;
  consent: boolean;
  /** Honeypot: people never see it. */
  website: string;
};

/** POST /business-requests → reception finds a preparer when the directory has none. */
export const sendBusinessRequest = (body: BusinessRequest) => membersPost<{ ok: boolean }>(`${BASE}/business-requests`, body);

// ---------------------------------------------------------------- helpers

/** The preparer takes that business form (the 5472 is declared as a special case). */
export const preparesForm = (card: Pick<PreparerCard, "business" | "businessForms" | "businessCases">, form: string) =>
  card.business && (form === "5472" ? card.businessCases : card.businessForms).includes(form);

/** Wanted states not covered for what the person needs (business states for a business return, both for «Las dos»). */
export const missingStatesForNeed = (card: Pick<PreparerCard, "states" | "businessStates">, wanted: string[], need: TaxNeed) =>
  wanted.filter((s) => (need.form && !card.businessStates.includes(s)) || ((!need.form || need.both) && !card.states.includes(s)));

/** "Capítulo Miami · Miami, FL" (chapter and city, without repeating). */
export const cardPlace = (card: Pick<PreparerCard, "chapterName" | "city" | "cityState">) =>
  [card.chapterName, card.cityState || card.city].filter((v, i, all) => v && all.indexOf(v) === i).join(" · ");

/** "lun, 12 ene, 10:00 a. m. EST" in the visitor's time zone. */
export function fmtSlot(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("es-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}
