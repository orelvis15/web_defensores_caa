import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Ban, BadgeCheck, FileBadge, History, Loader2, Lock, QrCode, RefreshCw, Search, ShieldCheck, ShieldX } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/use-page-meta";
import { cn } from "@/lib/utils";
import {
  DocumentNotFound,
  longDate,
  normalizeCode,
  normalizeNumber,
  usd,
  verifyDocument,
  type CopyResult,
  type MembershipResult,
  type ParticipationResult,
  type SOCResult,
  type VerifyResult,
} from "@/config/certificates";

type Query = { number: string; code: string };

/**
 * /verificar and /verificar/:number?t=<code> — verification of any document
 * issued by the organization (membership certificates, volunteer and course
 * certificates, certified copies of Board agreements, SOC recognitions).
 *
 * The QR of a document opens /verificar/{number}?t={code}: an address with a
 * query string, so Google Analytics is switched off on it (lib/analytics.ts)
 * and the page is noindex. What a person types by hand never goes to the
 * address bar: it travels in the history state of /verificar, so the code
 * reaches neither analytics nor the browser's list of visited addresses.
 */
export default function VerifyDocument() {
  const { number: pathNumber } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const es = language === "ES";
  const fromUrl = pathNumber !== undefined;

  // The title never carries the number or the code.
  usePageMeta(
    es ? "Verificar un documento" : "Verify a document",
    es
      ? "Compruebe si un certificado o documento emitido por Defensores del CAA y la Libertad es auténtico, con su número de control y su código de verificación."
      : "Check whether a certificate or document issued by Defensores del CAA y la Libertad is authentic, with its control number and verification code.",
    { noindex: fromUrl },
  );

  const typed = (location.state || null) as Partial<Query> | null;
  const query: Query = fromUrl
    ? { number: normalizeNumber(pathNumber || ""), code: normalizeCode(params.get("t") || "") }
    : { number: normalizeNumber(typed?.number || ""), code: normalizeCode(typed?.code || "") };
  const ready = Boolean(query.number && query.code);

  const result = useQuery({
    queryKey: ["verify-document", query.number, query.code],
    queryFn: () => verifyDocument(query.number, query.code),
    enabled: ready,
    retry: (count, err) => !(err instanceof DocumentNotFound) && count < 1,
    gcTime: 0, // nothing of a lookup stays in memory after leaving the page
    refetchOnWindowFocus: false,
  });

  const submit = (v: Query) => {
    if (ready && v.number === query.number && v.code === query.code) {
      void result.refetch();
      return;
    }
    navigate("/verificar", { replace: true, state: v });
  };

  // On a phone the answer is below the form: bring it into view.
  const answerRef = useRef<HTMLDivElement>(null);
  const settled = ready && !result.isFetching ? result.status : "idle";
  useEffect(() => {
    if (settled === "success" || settled === "error") answerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [settled, result.dataUpdatedAt, result.errorUpdatedAt]);

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background py-10 md:py-14">
        <div className="container-wide max-w-4xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <ShieldCheck className="h-4 w-4" /> {es ? "Verificación de documentos" : "Document verification"}
          </p>
          <h1 className="text-3xl font-bold text-foreground md:text-5xl">{es ? "Verificar un documento" : "Verify a document"}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            {es
              ? "Compruebe si un certificado o documento emitido por Defensores del CAA y la Libertad es auténtico. Escriba el número de control y el código de verificación que aparecen en el documento, o escanee su código QR."
              : "Check whether a certificate or document issued by Defensores del CAA y la Libertad is authentic. Enter the control number and the verification code printed on the document, or scan its QR code."}
          </p>
        </div>
      </section>

      <section className="pb-16">
        <div className="container-wide grid max-w-6xl gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <VerifyForm
              key={location.key}
              initial={query}
              es={es}
              busy={ready && result.isFetching}
              onSubmit={submit}
            />
            <div ref={answerRef} className="scroll-mt-24" aria-live="polite">
              {ready && (result.isPending || (result.isError && result.isFetching)) && <Checking es={es} />}
              {ready && result.isError && !result.isFetching && (
                result.error instanceof DocumentNotFound ? (
                  <NotFound es={es} />
                ) : (
                  <Failed es={es} onRetry={() => void result.refetch()} />
                )
              )}
              {ready && result.isSuccess && <ResultCard r={result.data} es={es} />}
            </div>
          </div>
          <Aside es={es} />
        </div>
      </section>
    </Layout>
  );
}

function VerifyForm({ initial, es, busy, onSubmit }: { initial: Query; es: boolean; busy: boolean; onSubmit: (v: Query) => void }) {
  const [number, setNumber] = useState(initial.number);
  const [code, setCode] = useState(initial.code);
  const [tried, setTried] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const needsCode = Boolean(initial.number && !initial.code);

  useEffect(() => {
    // A link with the number but without the code: the code is the next thing to type.
    if (needsCode) codeRef.current?.focus();
  }, [needsCode]);

  const n = normalizeNumber(number);
  const c = normalizeCode(code);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (n && c) onSubmit({ number: n, code: c });
      }}
      className="rounded-2xl border bg-card p-5 shadow-sm md:p-6"
      data-testid="verify-form"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="verify-number">{es ? "Número de control" : "Control number"}</Label>
          <Input
            id="verify-number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="CERT-MEM-2027-0001"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="font-mono uppercase"
            aria-invalid={tried && !n}
          />
          {tried && !n && <p className="text-xs text-destructive">{es ? "Escriba el número de control." : "Enter the control number."}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="verify-code">{es ? "Código de verificación" : "Verification code"}</Label>
          <Input
            id="verify-code"
            ref={codeRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={es ? "Código del documento" : "Code on the document"}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="font-mono"
            aria-invalid={tried && !c}
          />
          {tried && !c && <p className="text-xs text-destructive">{es ? "Escriba el código de verificación." : "Enter the verification code."}</p>}
        </div>
      </div>
      {needsCode && !tried && (
        <p className="mt-3 rounded-lg bg-primary/5 px-3 py-2 text-sm text-foreground/85" data-testid="needs-code">
          {es
            ? "Escriba el código de verificación que aparece en el documento, junto al código QR."
            : "Enter the verification code printed on the document, next to the QR code."}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <QrCode className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {es
            ? "Al escanear el código QR del documento, esta página se abre con los datos ya escritos."
            : "Scanning the document's QR code opens this page with the details already filled in."}
        </p>
        <Button type="submit" disabled={busy} className="w-full shrink-0 sm:w-auto" data-testid="verify-submit">
          {busy ? <Loader2 className="animate-spin" /> : <Search />}
          {es ? "Verificar" : "Verify"}
        </Button>
      </div>
    </form>
  );
}

function Checking({ es }: { es: boolean }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border bg-card p-8 text-muted-foreground shadow-sm">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      {es ? "Verificando…" : "Checking…"}
    </div>
  );
}

function NotFound({ es }: { es: boolean }) {
  return (
    <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center" data-testid="verify-not-found">
      <ShieldX className="mx-auto h-12 w-12 text-destructive" />
      <p className="mt-3 text-lg font-semibold text-foreground">
        {es ? "No encontramos un documento con ese número y código" : "We could not find a document with that number and code"}
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
        {es
          ? "Revise que el número de control y el código de verificación estén escritos tal como aparecen en el documento, o escanee de nuevo el código QR."
          : "Check that the control number and the verification code are written exactly as they appear on the document, or scan the QR code again."}
      </p>
    </div>
  );
}

function Failed({ es, onRetry }: { es: boolean; onRetry: () => void }) {
  return (
    <div className="rounded-2xl border bg-card p-6 text-center shadow-sm" data-testid="verify-error">
      <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
      <p className="mt-3 font-semibold text-foreground">{es ? "No pudimos hacer la verificación en este momento" : "We could not run the check right now"}</p>
      <p className="mt-1 text-sm text-muted-foreground">{es ? "Inténtelo de nuevo en unos minutos." : "Please try again in a few minutes."}</p>
      <Button variant="outline" className="mt-4" onClick={onRetry}>
        <RefreshCw />
        {es ? "Reintentar" : "Try again"}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- result

type Tone = "valid" | "warning" | "invalid";
type Row = [string, ReactNode];

const fmtHours = (h: number) => Number(h || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const joinDash = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" — ");

function ResultCard({ r, es }: { r: VerifyResult; es: boolean }) {
  switch (r.type) {
    case "membership":
      return <MembershipCard r={r} es={es} />;
    case "certified_copy":
      return <CopyCard r={r} es={es} />;
    case "soc_recognition":
      return <SOCCard r={r} es={es} />;
    case "volunteer":
    case "course":
      return <ParticipationCard r={r} es={es} />;
    default:
      return <NotFound es={es} />;
  }
}

function Shell({
  tone,
  title,
  body,
  rows,
  footer,
  testid,
}: {
  tone: Tone;
  title: string;
  body?: ReactNode;
  rows: Row[];
  footer?: ReactNode;
  testid: string;
}) {
  const Icon = tone === "valid" ? BadgeCheck : tone === "warning" ? History : Ban;
  return (
    <article className="overflow-hidden rounded-2xl border bg-card shadow-sm" data-testid={testid} data-tone={tone}>
      <header
        className={cn(
          "flex items-start gap-3 border-b p-5",
          tone === "valid" && "bg-success/10",
          tone === "warning" && "bg-amber-500/10",
          tone === "invalid" && "bg-destructive/10",
        )}
      >
        <Icon
          className={cn(
            "h-10 w-10 shrink-0",
            tone === "valid" && "text-success",
            tone === "warning" && "text-amber-600",
            tone === "invalid" && "text-destructive",
          )}
        />
        <div className="min-w-0">
          <p className="text-lg font-bold leading-snug text-foreground" data-testid="result-title">{title}</p>
          {body && <p className="mt-1 text-sm text-foreground/80">{body}</p>}
        </div>
      </header>
      <dl className="divide-y">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-0.5 px-5 py-3 text-sm sm:grid-cols-3 sm:gap-3">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="break-words font-medium text-foreground sm:col-span-2">{v}</dd>
          </div>
        ))}
      </dl>
      {footer && <div className="border-t bg-muted/40 px-5 py-4 text-sm leading-relaxed text-foreground">{footer}</div>}
    </article>
  );
}

/** Membership documents: only the type, the date of issue, the holder (initials of the surnames), the status and the notice. */
function MembershipCard({ r, es }: { r: MembershipResult; es: boolean }) {
  const status = {
    valid: {
      tone: "valid" as Tone,
      title: es ? "Auténtico y vigente a la fecha de emisión" : "Authentic and valid as of the date of issue",
      body: undefined as ReactNode,
    },
    replaced: {
      tone: "warning" as Tone,
      title: es ? "Reemplazado" : "Replaced",
      body: r.replaced_by ? (
        <>
          {es ? "Este documento fue reemplazado por el documento n.º " : "This document was replaced by document no. "}
          <span className="font-mono font-semibold">{r.replaced_by}</span>.
        </>
      ) : es ? (
        "Este documento fue reemplazado por otro."
      ) : (
        "This document was replaced by another one."
      ),
    },
    void: {
      tone: "invalid" as Tone,
      title: es ? "Anulado" : "Void",
      body: (es ? "Este documento fue anulado y no es válido." : "This document was voided and is not valid.") as ReactNode,
    },
  }[r.status] || { tone: "invalid" as Tone, title: r.status_label || r.status, body: undefined as ReactNode };

  const rows: Row[] = [
    [es ? "Tipo de documento" : "Type of document", es ? r.doc_type_label : r.doc_type_label_en || r.doc_type_label],
    [es ? "Fecha de emisión" : "Date of issue", es ? r.issued_on || longDate(r.issued_at, true) : longDate(r.issued_at, false)],
    [es ? "Titular" : "Holder", r.holder_name],
  ];
  if (r.status === "replaced" && r.replaced_by) rows.push([es ? "Reemplazado por" : "Replaced by", <span className="font-mono">{r.replaced_by}</span>]);

  return (
    <Shell
      testid="result-membership"
      tone={status.tone}
      title={status.title}
      body={status.body}
      rows={rows}
      footer={r.notice ? <p data-testid="membership-notice">{r.notice}</p> : undefined}
    />
  );
}

/** Volunteer hours and course certificates (wording of the members portal page). */
function ParticipationCard({ r, es }: { r: ParticipationResult; es: boolean }) {
  const valid = r.status === "valid";
  const course = r.type === "course";
  const signer = joinDash(r.signer_name, r.signer_title);
  const rows: Row[] = course
    ? [
        [es ? "Número" : "Number", <span className="font-mono">{r.number}</span>],
        [es ? "Nombre" : "Name", r.full_name],
        [es ? "Curso" : "Course", r.event_name],
        [
          es ? "Fechas" : "Dates",
          r.end_date && r.end_date !== r.event_date
            ? `${longDate(r.event_date, es)} – ${longDate(r.end_date, es)}`
            : longDate(r.event_date, es),
        ],
        [es ? "Horas" : "Hours", fmtHours(r.hours)],
        ...(r.cert_kind
          ? ([
              [
                es ? "Certificado" : "Certificate",
                r.cert_kind === "aprovechamiento"
                  ? es ? "De aprovechamiento" : "Of achievement"
                  : es ? "De participación" : "Of participation",
              ],
            ] as Row[])
          : []),
        ...(r.attendance_pct ? ([[es ? "Asistencia" : "Attendance", `${fmtHours(r.attendance_pct)} %`]] as Row[]) : []),
        ...(r.teachers && r.teachers.length ? ([[es ? "Profesores" : "Teachers", r.teachers.join(", ")]] as Row[]) : []),
      ]
    : [
        [es ? "Número" : "Number", <span className="font-mono">{r.number}</span>],
        [es ? "Nombre" : "Name", r.full_name],
        [es ? "Evento" : "Event", r.event_name],
        [es ? "Fecha del evento" : "Event date", longDate(r.event_date, es)],
        ...(r.activity ? ([[es ? "Actividad" : "Activity", r.activity]] as Row[]) : []),
        [es ? "Horas" : "Hours", fmtHours(r.hours)],
        [
          es ? "Participación" : "Participation",
          r.role === "ambassador" ? (es ? "Embajador(a)" : "Ambassador") : es ? "Voluntario(a)" : "Volunteer",
        ],
      ];
  if (r.chapter_name) rows.push([es ? "Capítulo" : "Chapter", r.chapter_name]);
  rows.push([es ? "Emitido el" : "Issued on", longDate(r.issued_at, es)]);
  if (signer) rows.push([es ? "Firmado por" : "Signed by", signer]);

  return (
    <Shell
      testid={`result-${r.type}`}
      tone={valid ? "valid" : "invalid"}
      title={valid ? (es ? "Certificado auténtico" : "Authentic certificate") : es ? "Certificado anulado" : "Revoked certificate"}
      body={
        valid
          ? undefined
          : es
            ? "Este certificado fue emitido por la organización pero ha sido anulado y ya no es válido."
            : "This certificate was issued by the organization but has been revoked and is no longer valid."
      }
      rows={rows}
    />
  );
}

/** Certified copy of a Board agreement: what it certifies, never the text of the agreement. */
function CopyCard({ r, es }: { r: CopyResult; es: boolean }) {
  return (
    <Shell
      testid="result-certified_copy"
      tone="valid"
      title={es ? "Copia certificada auténtica" : "Authentic certified copy"}
      body={
        es
          ? "Esta copia certificada de un acuerdo de la Junta Directiva fue expedida por la organización. Compruebe que los datos coinciden con los del documento que tiene en sus manos."
          : "This certified copy of a Board of Directors agreement was issued by the organization. Check that these details match the document you are holding."
      }
      rows={[
        [es ? "Certificación n.º" : "Certification no.", <span className="font-mono">{r.number}</span>],
        [es ? "Acuerdo" : "Agreement", r.agreement_number],
        [es ? "Se certifica" : "Certifies", r.extract],
        [es ? "Expedida el" : "Issued on", longDate(r.issued_at, es)],
        [es ? "Certificada por" : "Certified by", r.issuer_title],
        [es ? "Organización" : "Organization", r.organization],
      ]}
    />
  );
}

/** Recognition certificate of free social-case tax returns (CERT-SOC-…). */
function SOCCard({ r, es }: { r: SOCResult; es: boolean }) {
  const valid = r.status === "valid";
  const signer = joinDash(r.signer_name, r.signer_title);
  const rows: Row[] = [
    [es ? "Número" : "Number", <span className="font-mono">{r.number}</span>],
    [es ? "Preparador" : "Preparer", r.preparer_name],
    [es ? "Período" : "Period", [longDate(r.period_from, es), longDate(r.period_to, es)].filter(Boolean).join(" – ")],
    [es ? "Declaraciones gratuitas" : "Free returns", String(r.count ?? "")],
    [es ? "Avales" : "Endorsements", (r.avals || []).join(", ") || "—"],
    [es ? "Valor de referencia" : "Reference value", r.reference_text || usd(r.reference_cents || 0)],
    [es ? "Emitido el" : "Issued on", longDate(r.issued_at, es)],
  ];
  if (signer) rows.push([es ? "Firmado por" : "Signed by", signer]);
  return (
    <Shell
      testid="result-soc_recognition"
      tone={valid ? "valid" : "invalid"}
      title={
        valid
          ? es ? "Certificado de reconocimiento auténtico" : "Authentic recognition certificate"
          : es ? "Certificado anulado" : "Revoked certificate"
      }
      body={
        valid
          ? es
            ? "Reconocimiento a un preparador de impuestos por las declaraciones de casos sociales que preparó gratuitamente."
            : "Recognition of a tax preparer for the social-case returns prepared free of charge."
          : es
            ? "Este certificado fue emitido por la organización pero ha sido anulado y ya no es válido."
            : "This certificate was issued by the organization but has been revoked and is no longer valid."
      }
      rows={rows}
      footer={
        <p data-testid="soc-legend">
          {es
            ? r.legend ||
              "El valor indicado es una referencia del servicio prestado gratuitamente. Este documento no es un recibo de donativo: el IRS no permite deducir el valor del tiempo o de los servicios donados."
            : "The value shown is a reference of the service provided free of charge. This document is not a donation receipt: the IRS does not allow deducting the value of donated time or services."}
        </p>
      }
    />
  );
}

// ---------------------------------------------------------------- aside

function Aside({ es }: { es: boolean }) {
  const kinds = es
    ? [
        "Certificados de membresía: Membresía Activa (CERT-MEM), Certificación Histórica (CERT-HIS) y Constancia de Participación (CONST-PART).",
        "Certificados de horas de voluntariado y de cursos.",
        "Copias certificadas de acuerdos de la Junta Directiva (CC-…).",
        "Certificados de reconocimiento de Asistencia tributaria (CERT-SOC-…).",
      ]
    : [
        "Membership certificates: Active Membership (CERT-MEM), Historical Certification (CERT-HIS) and Certificate of Participation (CONST-PART).",
        "Volunteer hours and course certificates.",
        "Certified copies of Board of Directors agreements (CC-…).",
        "Tax assistance recognition certificates (CERT-SOC-…).",
      ];
  return (
    <aside className="space-y-4 lg:col-span-2">
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          {es ? "¿Qué se puede verificar?" : "What can be verified?"}
        </p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          {kinds.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <Lock className="h-4 w-4 text-primary" />
          {es ? "Privacidad" : "Privacy"}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {es
            ? "La verificación solo muestra lo necesario para comprobar el documento. Un certificado de membresía muestra el tipo, la fecha de emisión, el nombre con las iniciales de los apellidos y su estado; nunca la dirección, la fecha de nacimiento ni los números de identificación."
            : "The check only shows what is needed to confirm the document. A membership certificate shows its type, date of issue, the name with the initials of the surnames and its status; never the address, the date of birth or identification numbers."}
        </p>
      </div>
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <FileBadge className="h-4 w-4 text-primary" />
          {es ? "¿Necesita un certificado de membresía?" : "Do you need a membership certificate?"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {es ? "Vea los requisitos, los precios y cómo pedirlo." : "See the requirements, prices and how to request it."}
        </p>
        <Link to="/certificados" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
          {es ? "Certificados de membresía →" : "Membership certificates →"}
        </Link>
      </div>
    </aside>
  );
}
