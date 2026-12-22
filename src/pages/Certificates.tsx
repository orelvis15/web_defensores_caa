import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  FileBadge,
  FileText,
  History,
  IdCard,
  Info,
  ListChecks,
  Mail,
  MapPin,
  Printer,
  QrCode,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import { usePageMeta } from "@/hooks/use-page-meta";
import {
  certPortalUrl,
  certRequestUrl,
  civilDate,
  dayBefore,
  DEFAULT_CERT_OPTIONS,
  getCertOptions,
  usd,
  type CertOptions,
} from "@/config/certificates";

type Copy = { es: string; en: string };
const pick = (c: Copy, es: boolean) => (es ? c.es : c.en);

const DOC_ICONS: Record<string, typeof Award> = {
  active_membership: Award,
  historical_membership: History,
  participation: Users,
};

const DOC_NAMES_EN: Record<string, string> = {
  active_membership: "Certificate of Active Membership",
  historical_membership: "Historical Membership Certification",
  participation: "Certificate of Participation",
};

const ID_TYPES_EN: Record<string, string> = {
  passport: "Passport (one from your country of origin may be expired)",
  license_state_id: "Driver's license or state ID",
  ead: "Work permit (EAD)",
  green_card: "Permanent resident card (green card)",
};

const PURPOSES_EN: Record<string, string> = {
  asylum: "Asylum application",
  caa_adjustment: "Adjustment of status under the Cuban Adjustment Act (CAA)",
  immigration_court: "Immigration court",
  other: "Other",
};

const MODALITIES: Record<string, { icon: typeof FileText; title: Copy; unit: Copy }> = {
  pdf: { icon: FileText, title: { es: "PDF electrónico", en: "Electronic PDF" }, unit: { es: "", en: "" } },
  office: {
    icon: Printer,
    title: { es: "Impreso y sellado, recogida en la oficina", en: "Printed and stamped, office pickup" },
    unit: { es: "por ejemplar", en: "per copy" },
  },
  mail: {
    icon: Truck,
    title: { es: "Impreso y sellado, envío por correo (USPS)", en: "Printed and stamped, sent by mail (USPS)" },
    unit: { es: "por envío", en: "per shipment" },
  },
};

/** /certificados — what can be requested, requirements, prices and times (PROC-CERT-001 v4.0). */
export default function Certificates() {
  const { language } = useLanguage();
  const es = language === "ES";
  usePageMeta(
    es ? "Certificados de membresía" : "Membership certificates",
    es
      ? "Solicite un Certificado de Membresía Activa, una Certificación Histórica o una Constancia de Participación de Defensores del CAA: requisitos, modalidades, precios y plazos."
      : "Request a Certificate of Active Membership, a Historical Membership Certification or a Certificate of Participation from Defensores del CAA: requirements, delivery options, prices and times.",
  );
  const { data, isLoading } = useQuery({ queryKey: ["cert-options"], queryFn: getCertOptions, staleTime: 5 * 60_000, retry: 1 });
  // The explanation never waits for the API: when it fails, the seed values are shown.
  const o: CertOptions = data ?? DEFAULT_CERT_OPTIONS;

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background py-12 md:py-16">
        <div className="container-wide max-w-5xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <FileBadge className="h-4 w-4" /> {es ? "Membresía" : "Membership"}
          </p>
          <h1 className="text-3xl font-bold text-foreground md:text-5xl">{es ? "Certificados de membresía" : "Membership certificates"}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            {es
              ? "Pida en línea un documento que acredite su relación con Defensores del CAA y la Libertad, por ejemplo para una solicitud de asilo, un ajuste de estatus bajo la Ley de Ajuste Cubano o la corte de inmigración."
              : "Request online a document that proves your relationship with Defensores del CAA y la Libertad, for example for an asylum application, an adjustment of status under the Cuban Adjustment Act or immigration court."}
          </p>
          <RequestButtons es={es} />
        </div>
      </section>

      <div className="container-wide max-w-6xl space-y-14 pb-16 md:space-y-16">
        <DocTypes o={o} es={es} />
        <Requirements o={o} es={es} />
        <Prices o={o} es={es} loading={isLoading} />
        <Steps es={es} />
        <Authenticity es={es} />

        <section className="rounded-2xl border bg-card p-6 text-center shadow-sm md:p-10">
          <h2 className="text-2xl font-bold text-foreground">{es ? "¿Listo para pedirlo?" : "Ready to request it?"}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            {es
              ? "La solicitud se hace en el portal de miembros y toma unos minutos. Tenga a mano su identificación."
              : "The request is made in the members portal and takes a few minutes. Have your ID at hand."}
          </p>
          <RequestButtons es={es} compact />
          <p className="mt-6 flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted-foreground">
            <Mail className="h-4 w-4" />
            {es ? "¿Preguntas? Escríbanos a" : "Questions? Write to us at"}
            <a href={`mailto:${o.contact_email}`} className="font-medium text-primary hover:underline">{o.contact_email}</a>
          </p>
        </section>
      </div>
    </Layout>
  );
}

function RequestButtons({ es, compact }: { es: boolean; compact?: boolean }) {
  return (
    <div className="mt-6">
      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button asChild variant="cta" size="lg" className="w-full sm:w-auto">
          <a href={certRequestUrl} data-testid="request-certificate">
            {es ? "Solicitar certificado" : "Request a certificate"}
            <ArrowRight />
          </a>
        </Button>
        <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
          <a href={certPortalUrl}>{es ? "Ver mis solicitudes" : "See my requests"}</a>
        </Button>
      </div>
      {!compact && (
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
          {es
            ? "Se solicita en el portal de miembros. Si no tiene cuenta (por ejemplo, si fue miembro antes), entre con su correo electrónico: le enviaremos un código de un solo uso."
            : "You request it in the members portal. If you have no account (for example, if you were a member before), sign in with your e-mail: we will send you a one-time code."}
        </p>
      )}
    </div>
  );
}

function SectionTitle({ id, icon: Icon, title, intro }: { id: string; icon: typeof Info; title: string; intro?: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 id={id} className="flex items-center gap-2 text-2xl font-bold text-foreground md:text-3xl">
        <Icon className="h-6 w-6 shrink-0 text-primary" />
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-3xl text-muted-foreground">{intro}</p>}
    </div>
  );
}

function DocTypes({ o, es }: { o: CertOptions; es: boolean }) {
  const cutoff = civilDate(o.transition.cutoff, es);
  const lastDay = civilDate(dayBefore(o.transition.cutoff), es);
  const n = o.min_active_months;
  const g = o.grace_days;
  const text: Record<string, { what: Copy; who: Copy }> = {
    active_membership: {
      what: {
        es: "Certifica que usted es Miembro Activo a la fecha de emisión y su participación en la organización por una o más vías.",
        en: "Certifies that you are an Active Member on the date of issue and your participation in the organization through one or more paths.",
      },
      who: {
        es: `Para Miembros Activos —cuota de $5 o más pagada al día por Stripe, o exención aprobada por el Grupo de Trabajo Comunitario— durante al menos ${n} meses consecutivos. Si un pago falla, sigue siendo Miembro Activo ${g} días mientras lo regulariza; si la membresía se interrumpe, los meses se cuentan de nuevo desde la reactivación. Hasta el ${lastDay} se comprueba con el registro de miembros.`,
        en: `For Active Members — a fee of $5 or more paid up to date through Stripe, or a fee exemption approved by the Community Work Group — for at least ${n} consecutive months. If a payment fails you remain an Active Member for ${g} days while you fix it; after an interruption, months count again from the reactivation. Until ${lastDay} it is checked against the member registry.`,
      },
    },
    historical_membership: {
      what: {
        es: "Certifica la membresía que usted tuvo en la organización en el pasado.",
        en: "Certifies the membership you held in the organization in the past.",
      },
      who: {
        es: `Para antiguos miembros, y para quienes se inscribieron antes del ${cutoff} y nunca activaron la membresía paga: en ese caso certifica la membresía hasta el ${lastDay}. Hace constar que hoy no es miembro.`,
        en: `For former members, and for people who registered before ${cutoff} and never activated the paid membership: in that case it certifies membership up to ${lastDay}. It states that you are not a member today.`,
      },
    },
    participation: {
      what: {
        es: "Hace constar su participación en actividades o programas de la organización, con sus fechas. No certifica membresía.",
        en: "States your participation in activities or programs of the organization, with their dates. It does not certify membership.",
      },
      who: {
        es: `Para quien participó sin ser miembro, y para los Miembros Activos con menos de ${n} meses mientras completan el tiempo.`,
        en: `For people who took part without being members, and for Active Members with less than ${n} months while they complete the time.`,
      },
    },
  };

  return (
    <section className="pt-2" aria-labelledby="doc-types">
      <SectionTitle
        id="doc-types"
        icon={FileBadge}
        title={es ? "¿Qué documento puede pedir?" : "Which document can you request?"}
        intro={
          es
            ? "Hay tres documentos. Al empezar la solicitud, el portal le indica cuáles puede pedir según su historial de membresía."
            : "There are three documents. When you start the request, the portal tells you which ones you can ask for based on your membership history."
        }
      />
      <div className="grid gap-4 md:grid-cols-3">
        {o.doc_types.map((d) => {
          const Icon = DOC_ICONS[d.key] || FileBadge;
          const t = text[d.key];
          return (
            <article key={d.key} className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm" data-testid={`doc-${d.key}`}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-foreground">{es ? d.label : DOC_NAMES_EN[d.key] || d.label}</h3>
              {t && <p className="mt-2 text-sm text-foreground/85">{pick(t.what, es)}</p>}
              {t && (
                <p className="mt-3 rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{es ? "Quién puede pedirlo: " : "Who can request it: "}</span>
                  {pick(t.who, es)}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Requirements({ o, es }: { o: CertOptions; es: boolean }) {
  return (
    <section aria-labelledby="requirements">
      <SectionTitle id="requirements" icon={ListChecks} title={es ? "Requisitos" : "Requirements"} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ul className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm md:p-6">
          <Req>{es ? "Tener 18 años o más." : "Be 18 years of age or older."}</Req>
          <Req>{es ? "Tener una dirección de residencia en los Estados Unidos." : "Have a residential address in the United States."}</Req>
          <Req>
            <span className="flex items-center gap-1.5 font-medium">
              <IdCard className="h-4 w-4 text-primary" />
              {es ? "Una identificación con foto vigente:" : "A valid photo ID:"}
            </span>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-muted-foreground">
              {o.id_types.map((t) => (
                <li key={t.key}>{es ? t.label : ID_TYPES_EN[t.key] || t.label}</li>
              ))}
            </ul>
            <span className="mt-1.5 block text-sm text-muted-foreground">
              {es
                ? "El pasaporte del país de origen se acepta aunque esté vencido. Se sube por ambos lados (del pasaporte basta la página de la foto)."
                : "A passport from your country of origin is accepted even if expired. Upload both sides (for a passport, the photo page is enough)."}
            </span>
          </Req>
          <Req>
            {es ? "Indicar para qué usará el documento: " : "State what you will use the document for: "}
            <span className="text-muted-foreground">
              {o.purposes.map((p) => (es ? p.label : PURPOSES_EN[p.key] || p.label)).join(" · ")}
            </span>
          </Req>
          <Req>
            {es
              ? "Declarar que la información y los documentos que entrega son verdaderos. La organización los verifica con sus registros y con las personas que confirman su participación."
              : "Declare that the information and documents you provide are true. The organization checks them against its records and with the people who confirm your participation."}
          </Req>
        </ul>

        <div className="rounded-2xl border bg-card p-5 shadow-sm md:p-6">
          <p className="flex items-start gap-2 font-medium text-foreground">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            {es ? "Acreditar al menos una vía de participación con la organización:" : "Show at least one path of participation with the organization:"}
          </p>
          <div className="mt-4 space-y-3">
            {o.paths.map((p) => (
              <div key={p.key} className="flex gap-3 rounded-xl border bg-background p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {p.key}
                </span>
                <div>
                  <p className="font-semibold text-foreground">{es ? p.label : p.label_en || p.label}</p>
                  {p.help && <p className="mt-0.5 text-sm text-muted-foreground">{p.help}</p>}
                  {es && p.evidence && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground/80">Cómo se comprueba: </span>
                      {p.evidence}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {es
              ? "Puede adjuntar pruebas de su participación (fotos, cartas u otros documentos); son opcionales."
              : "You may attach proof of your participation (photos, letters or other documents); it is optional."}
          </p>
        </div>
      </div>
    </section>
  );
}

function Req({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div className="min-w-0 text-foreground">{children}</div>
    </li>
  );
}

function Prices({ o, es, loading }: { o: CertOptions; es: boolean; loading: boolean }) {
  return (
    <section aria-labelledby="prices">
      <SectionTitle
        id="prices"
        icon={Printer}
        title={es ? "Modalidades y precios" : "Delivery options and prices"}
        intro={es ? "Elija cómo quiere recibir el documento." : "Choose how you want to receive the document."}
      />
      <div className="grid gap-4 md:grid-cols-3">
        {o.modalities.map((m) => {
          const meta = MODALITIES[m.key];
          const Icon = meta?.icon || FileText;
          const cents = m.price_cents ?? 0;
          const unit = meta ? pick(meta.unit, es) : "";
          return (
            <article key={m.key} className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm" data-testid={`modality-${m.key}`}>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-bold leading-snug text-foreground">{meta ? pick(meta.title, es) : m.label}</h3>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5" data-testid={`price-${m.key}`}>
                {loading ? (
                  <Skeleton className="h-9 w-20" />
                ) : (
                  <>
                    <span className="text-3xl font-bold text-foreground">{cents === 0 ? (es ? "Gratis" : "Free") : usd(cents)}</span>
                    {cents > 0 && unit && <span className="text-sm text-muted-foreground">{unit}</span>}
                  </>
                )}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {m.key === "pdf" &&
                  (es
                    ? "Le llega por correo electrónico, con el número de control y el código QR de verificación."
                    : "Sent to you by e-mail, with the control number and the verification QR code.")}
                {m.key === "office" &&
                  (es
                    ? "Lo recoge en nuestra oficina. Cuando esté listo le escribimos para acordar el día y la hora."
                    : "You pick it up at our office. When it is ready we write to you to agree on the day and time.")}
                {m.key === "mail" &&
                  (es
                    ? "Se lo enviamos por USPS a una dirección de los Estados Unidos, con número de seguimiento."
                    : "We send it by USPS to an address in the United States, with a tracking number.")}
              </p>
              {m.key === "office" && o.office.address && (
                <p className="mt-3 flex items-start gap-1.5 text-sm text-foreground/85">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    {o.office.address}
                    {o.office.hours && <span className="block text-muted-foreground">{o.office.hours}</span>}
                  </span>
                </p>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
          <p className="flex items-center gap-2 font-semibold text-foreground">
            <Info className="h-4 w-4 text-primary" />
            {es ? "Cómo se paga" : "How payment works"}
          </p>
          <ul className="mt-2 list-disc space-y-1.5 pl-6 text-sm text-foreground/85">
            <li data-testid="price-note">
              {es ? o.price_note : "You are only charged if the request is approved. If it is denied, nothing is charged."}
            </li>
            <li>
              {es
                ? "El enlace de pago llega por correo solo después de la aprobación; se paga en línea, con tarjeta, desde el portal."
                : "The payment link arrives by e-mail only after approval; you pay online, by card, from the portal."}
            </li>
            <li>
              {es
                ? `Si no puede pagar, escríbanos a ${o.contact_email}: el Grupo de Trabajo Comunitario (GTC) puede exonerar el pago.`
                : `If you cannot pay, write to us at ${o.contact_email}: the Community Work Group (GTC) can waive the fee.`}
            </li>
            <li>
              {es
                ? "Si tiene un representante legal (abogado o preparador), puede pedir una copia para él al mismo precio de la modalidad que elija."
                : "If you have a legal representative (attorney or preparer), you can ask for a copy for them at the same price as the option you choose."}
            </li>
          </ul>
        </div>
        <div className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground shadow-sm">
          <p className="font-semibold text-foreground">{es ? "Precios vigentes" : "Prices in force"}</p>
          <p className="mt-1">
            {es ? "Desde el " : "Since "}
            {loading ? <Skeleton className="inline-block h-4 w-28 align-middle" /> : civilDate(o.prices.effective_from, es)}.
          </p>
        </div>
      </div>
    </section>
  );
}

function Steps({ es }: { es: boolean }) {
  const steps: { title: Copy; body: Copy }[] = [
    {
      title: { es: "Entre al portal de miembros", en: "Sign in to the members portal" },
      body: {
        es: "Pulse «Solicitar certificado». Si no tiene cuenta, entre con su correo electrónico y el código de un solo uso que le enviamos.",
        en: "Press «Request a certificate». If you have no account, sign in with your e-mail and the one-time code we send you.",
      },
    },
    {
      title: { es: "Complete el formulario", en: "Fill in the form" },
      body: {
        es: "Escriba sus datos, suba su identificación, describa sus vías de participación y elija la modalidad. Puede guardar un borrador y terminar después.",
        en: "Enter your details, upload your ID, describe your paths of participation and choose the delivery option. You can save a draft and finish later.",
      },
    },
    {
      title: { es: "Verificación", en: "Verification" },
      body: {
        es: "Revisamos su solicitud con nuestros registros y podemos pedir a otras personas que confirmen su participación. Si falta algo, le escribimos.",
        en: "We check your request against our records and may ask other people to confirm your participation. If something is missing, we write to you.",
      },
    },
    {
      title: { es: "Aprobación y pago", en: "Approval and payment" },
      body: {
        es: "Si se aprueba y hay algo que pagar, recibe el enlace de pago. Si se deniega, no se cobra nada y le explicamos la causa.",
        en: "If it is approved and there is something to pay, you get the payment link. If it is denied, nothing is charged and we explain why.",
      },
    },
    {
      title: { es: "Emisión y entrega", en: "Issue and delivery" },
      body: {
        es: "Le enviamos el PDF por correo, o le avisamos cuando el impreso esté listo para recoger o haya salido por USPS.",
        en: "We e-mail you the PDF, or let you know when the printed copy is ready for pickup or has been sent by USPS.",
      },
    },
  ];
  const times: { label: Copy; value: Copy }[] = [
    { label: { es: "Acuse de recibo", en: "Acknowledgement" }, value: { es: "Inmediato, por correo", en: "Immediately, by e-mail" } },
    {
      label: { es: "Pedido de información o denegación", en: "Request for information or denial" },
      value: { es: "3 días hábiles", en: "3 business days" },
    },
    { label: { es: "Verificaciones y decisión", en: "Checks and decision" }, value: { es: "4 días hábiles", en: "4 business days" } },
    {
      label: { es: "Emisión del documento", en: "Issue of the document" },
      value: {
        es: "7 días hábiles (hasta 3 más si la declaración de riesgo pasa por revisión jurídica; se le avisa)",
        en: "7 business days (up to 3 more if the risk statement goes through legal review; you are told)",
      },
    },
    {
      label: { es: "Entrega del impreso", en: "Delivery of the printed copy" },
      value: { es: "2 días hábiles después de la emisión y el pago", en: "2 business days after issue and payment" },
    },
  ];

  return (
    <section aria-labelledby="steps">
      <SectionTitle id="steps" icon={CalendarClock} title={es ? "Cómo se solicita y cuánto tarda" : "How to request it and how long it takes"} />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <ol className="space-y-4">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-4 rounded-2xl border bg-card p-4 shadow-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">{i + 1}</span>
              <div>
                <p className="font-semibold text-foreground">{pick(s.title, es)}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{pick(s.body, es)}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="h-fit rounded-2xl border bg-card p-5 shadow-sm">
          <p className="font-semibold text-foreground">{es ? "Plazos" : "Times"}</p>
          <dl className="mt-3 divide-y">
            {times.map((t, i) => (
              <div key={i} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                <dt className="text-sm text-muted-foreground">{pick(t.label, es)}</dt>
                <dd className="text-sm font-medium text-foreground sm:text-right">{pick(t.value, es)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            {es
              ? "Días hábiles: de lunes a viernes, sin feriados federales. El plazo se detiene mientras esperamos información o el pago de su parte."
              : "Business days: Monday to Friday, excluding federal holidays. The clock stops while we wait for information or payment from you."}
          </p>
        </div>
      </div>
    </section>
  );
}

function Authenticity({ es }: { es: boolean }) {
  return (
    <section className="rounded-2xl bg-primary p-6 text-primary-foreground md:p-10" aria-labelledby="authenticity">
      <div className="grid items-center gap-6 md:grid-cols-[auto_1fr_auto]">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-foreground/15">
          <ShieldCheck className="h-8 w-8" />
        </span>
        <div>
          <h2 id="authenticity" className="text-2xl font-bold">{es ? "Verificación de autenticidad" : "Authenticity check"}</h2>
          <p className="mt-2 opacity-90">
            {es
              ? "Cada documento lleva un número de control, un código de verificación y un código QR. Cualquier persona o institución puede comprobar en defensorescaa.org/verificar que es auténtico. La verificación solo muestra el tipo de documento, la fecha de emisión, el nombre con las iniciales de los apellidos y si sigue vigente. El documento es válido a la fecha de su emisión; se recomienda presentarlo dentro de los 90 días siguientes."
              : "Every document carries a control number, a verification code and a QR code. Anyone, person or institution, can check at defensorescaa.org/verificar that it is authentic. The check only shows the type of document, the date of issue, the name with the initials of the surnames and whether it is still valid. The document is valid as of its date of issue; we recommend presenting it within 90 days."}
          </p>
        </div>
        <Button asChild variant="outline-light" size="lg">
          <Link to="/verificar">
            <QrCode />
            {es ? "Verificar un documento" : "Verify a document"}
          </Link>
        </Button>
      </div>
    </section>
  );
}
