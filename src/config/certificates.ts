import { MEMBERS_URL, membersApi } from "@/config/members";

// Certificados de membresía (PROC-CERT-001 v4.0). The request form lives in
// the members portal; this site explains the procedure (prices and texts
// from the public options) and verifies any document issued by the
// organization (members backend internal/certificates).

/** The single request form, in the members portal (e-mail one-time code for people without an account). */
export const certRequestUrl = `${MEMBERS_URL}/certificados/nueva`;
/** The member's own requests and documents. */
export const certPortalUrl = `${MEMBERS_URL}/certificados`;

// ---------------------------------------------------------------- options

export type CertPrices = {
  effective_from: string; // YYYY-MM-DD
  pdf_cents: number;
  office_cents: number; // per printed copy
  mail_cents: number; // per USPS shipment
  note?: string;
};
export type CertOpt = { key: string; label: string; price_cents?: number; needs_back?: boolean };
export type CertPath = { key: string; label: string; help: string; label_en?: string; evidence?: string };
export type CertOffice = { address: string; hours: string; instructions: string };

/** GET /api/certificates/public/options (optionsView in membercerts/portal.go), the parts this site uses. */
export type CertOptions = {
  prices: CertPrices;
  price_note: string;
  paths: CertPath[];
  doc_types: CertOpt[];
  purposes: CertOpt[];
  id_types: CertOpt[];
  modalities: CertOpt[];
  office: CertOffice;
  min_active_months: number;
  grace_days: number;
  transition: { cutoff: string; activation_deadline: string };
  contact_email: string;
};

const DEFAULT_PRICES: CertPrices = { effective_from: "2026-12-01", pdf_cents: 0, office_cents: 500, mail_cents: 2000 };

/** The seed configuration of the module, shown when the options cannot be loaded. */
export const DEFAULT_CERT_OPTIONS: CertOptions = {
  prices: DEFAULT_PRICES,
  price_note: "Solo se cobra si la solicitud se aprueba. Si se deniega, no se cobra nada.",
  paths: [
    {
      key: "A",
      label: "Vía A — Programas, voluntariado y grupos de trabajo",
      help: "Participación activa y verificable en programas oficiales, en eventos como voluntario o en alguno de los grupos de trabajo de la organización.",
      evidence:
        "Registro de asistencia firmado, horas de voluntariado registradas en el sistema, actas de reuniones o asambleas, constancia del coordinador del programa o del jefe del grupo, registro fotográfico o documental.",
      label_en: "Programs, volunteering and working groups",
    },
    {
      key: "B",
      label: "Vía B — Actividades con embajadores y capítulos",
      help: "Participación en actividades, eventos o misiones organizadas o lideradas por los embajadores o por un capítulo de la organización.",
      evidence:
        "Constancia escrita del embajador o del coordinador del capítulo, registro de asistencia o participación, comunicaciones internas relevantes.",
      label_en: "Activities with ambassadors and chapters",
    },
    {
      key: "C",
      label: "Vía C — Contribución adicional sostenida",
      help: "Aporte económico por encima de la cuota mínima de $5, hecho de forma continua a través de Stripe: Membresía Plus ($10 o más) durante al menos 3 meses consecutivos, o al menos 3 donaciones adicionales regulares. La cuota mínima por sí sola no acredita esta vía, y los meses con cuota exonerada tampoco.",
      evidence: "No hace falta adjuntar nada: la Secretaría exporta el reporte de Stripe, con fecha, monto, nombre y correo del aportante.",
      label_en: "Sustained additional contribution",
    },
  ],
  doc_types: [
    { key: "active_membership", label: "Certificado de Membresía Activa" },
    { key: "historical_membership", label: "Certificación Histórica de Membresía" },
    { key: "participation", label: "Constancia de Participación" },
  ],
  purposes: [
    { key: "asylum", label: "Solicitud de asilo" },
    { key: "caa_adjustment", label: "Ajuste de estatus bajo la Ley de Ajuste Cubano (CAA)" },
    { key: "immigration_court", label: "Corte de inmigración" },
    { key: "other", label: "Otro" },
  ],
  id_types: [
    { key: "passport", label: "Pasaporte (el del país de origen puede estar vencido)" },
    { key: "license_state_id", label: "Licencia de conducción o identificación estatal", needs_back: true },
    { key: "ead", label: "Permiso de trabajo (EAD)", needs_back: true },
    { key: "green_card", label: "Tarjeta de residencia (green card)", needs_back: true },
  ],
  modalities: [
    { key: "pdf", label: "PDF electrónico por correo", price_cents: 0 },
    { key: "office", label: "Impreso — recogida en la oficina", price_cents: 500 },
    { key: "mail", label: "Impreso — envío por correo postal (USPS)", price_cents: 2000 },
  ],
  office: {
    address: "14502 N Dale Mabry Hwy, Suite 200, Tampa, FL 33618",
    hours: "De lunes a viernes, con cita previa.",
    instructions: "",
  },
  min_active_months: 3,
  grace_days: 30,
  transition: { cutoff: "2027-01-01", activation_deadline: "2027-03-31" },
  contact_email: "info@defensorescaa.org",
};

const list = <T,>(v: unknown, fallback: T[]): T[] => (Array.isArray(v) && v.length > 0 ? (v as T[]) : fallback);
const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);

/** The options of the API completed with the defaults (a missing or empty part keeps the default). */
export function withDefaults(o: Partial<CertOptions> | null | undefined): CertOptions {
  const d = DEFAULT_CERT_OPTIONS;
  if (!o) return d;
  const p = o.prices && typeof o.prices.office_cents === "number" ? { ...DEFAULT_PRICES, ...o.prices } : d.prices;
  const unit: Record<string, number> = { pdf: p.pdf_cents, office: p.office_cents, mail: p.mail_cents };
  return {
    prices: p,
    price_note: text(o.price_note, d.price_note),
    paths: list(o.paths, d.paths),
    doc_types: list(o.doc_types, d.doc_types),
    purposes: list(o.purposes, d.purposes),
    id_types: list(o.id_types, d.id_types),
    modalities: list<CertOpt>(o.modalities, d.modalities).map((m) => ({
      ...m,
      price_cents: typeof m.price_cents === "number" ? m.price_cents : unit[m.key] ?? 0,
    })),
    office: o.office && o.office.address ? { ...d.office, ...o.office } : d.office,
    min_active_months: typeof o.min_active_months === "number" && o.min_active_months > 0 ? o.min_active_months : d.min_active_months,
    grace_days: typeof o.grace_days === "number" && o.grace_days > 0 ? o.grace_days : d.grace_days,
    transition: o.transition && o.transition.cutoff ? { ...d.transition, ...o.transition } : d.transition,
    contact_email: text(o.contact_email, d.contact_email),
  };
}

export const getCertOptions = async () =>
  withDefaults(await membersApi<Partial<CertOptions>>("/api/certificates/public/options"));

// ---------------------------------------------------------------- verification

type ResultBase = { number: string; status: string; lang?: string; issued_at?: string };

/** Volunteer hours (`volunteer`) and course (`course`) certificates: `Result` in certificates.go. */
export type ParticipationResult = ResultBase & {
  type: "volunteer" | "course";
  status: "valid" | "revoked";
  full_name: string;
  event_name: string;
  event_date: string;
  activity: string;
  hours: number;
  role: string;
  chapter_name?: string;
  signer_name: string;
  signer_title: string;
  issued_at: string;
  revoked_at?: string;
  cert_kind?: string; // participacion | aprovechamiento
  end_date?: string;
  attendance_pct?: number;
  teachers?: string[];
};

/** Certified copy of a Board agreement (CC-…): `CopyResult`. */
export type CopyResult = ResultBase & {
  type: "certified_copy";
  agreement_number: string;
  scope: string;
  extract: string;
  issued_at: string;
  issuer_title: string;
  organization: string;
};

/** Recognition certificate of free social-case tax returns (CERT-SOC-…): `SOCResult`. */
export type SOCResult = ResultBase & {
  type: "soc_recognition";
  status: "valid" | "revoked";
  preparer_name: string;
  period_from: string;
  period_to: string;
  count: number;
  avals: string[];
  reference_cents: number;
  reference_text: string;
  legend: string;
  signer_name: string;
  signer_title: string;
  issued_at: string;
  revoked_at?: string;
};

/** Membership documents (CERT-MEM, CERT-HIS, CONST-PART): `MembershipResult` in membership.go. */
export type MembershipResult = ResultBase & {
  type: "membership";
  status: "valid" | "replaced" | "void";
  doc_type: string;
  doc_type_label: string;
  doc_type_label_en: string;
  status_label: string;
  holder_name: string;
  issued_at: string;
  issued_on: string;
  replaced_by?: string;
  notice: string;
};

export type VerifyResult = ParticipationResult | CopyResult | SOCResult | MembershipResult;

/** The API answers the same 404 for an unknown number and for a wrong code. */
export class DocumentNotFound extends Error {
  constructor() {
    super("document not found");
  }
}

/** Control numbers are upper case without spaces (the API upper-cases them too). */
export const normalizeNumber = (v: string) => v.replace(/\s+/g, "").toUpperCase();
/** Codes keep their case (some are case-sensitive); only spaces are dropped. */
export const normalizeCode = (v: string) => v.replace(/\s+/g, "");

/** GET /api/public/certificates/{number}?t={code} (public; CORS for the website origins, WEB_PUBLIC_ORIGINS). */
export async function verifyDocument(number: string, code: string): Promise<VerifyResult> {
  const res = await fetch(
    `${MEMBERS_URL}/api/public/certificates/${encodeURIComponent(number)}?t=${encodeURIComponent(code)}`,
    // The code travels only to the members API; other sites never see this page's address.
    { cache: "no-store", referrerPolicy: "strict-origin-when-cross-origin" },
  );
  if (res.status === 404) throw new DocumentNotFound();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<VerifyResult>;
}

// ---------------------------------------------------------------- formatting

export const usd = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0 });

/** "1 de enero de 2027" from YYYY-MM-DD (civil date, no time-zone shift). */
export function civilDate(d: string, es: boolean) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || "");
  if (!m) return d || "";
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString(es ? "es-US" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** The civil date before YYYY-MM-DD ("2027-01-01" → "2026-12-31"). */
export function dayBefore(d: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || "");
  if (!m) return d;
  const t = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1));
  return t.toISOString().slice(0, 10);
}

/** An instant (RFC 3339) or a civil date as a long date in Miami time. */
export function longDate(v: string | undefined, es: boolean) {
  if (!v) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return civilDate(v, es);
  const t = new Date(v);
  if (Number.isNaN(t.getTime())) return v;
  return t.toLocaleDateString(es ? "es-US" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" });
}
