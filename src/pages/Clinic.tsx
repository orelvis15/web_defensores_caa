import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, CalendarDays, Clock, FileText, Globe, Info, Loader2, Stethoscope } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { OpenServicesNotice } from "@/components/membership/OpenServicesNotice";
import { useRules2027 } from "@/lib/eastern-time";
import { bookingUrl, clinicBookingUrl, getLegalText, getPublicClinic, money, waiverUrl, type Clinic } from "@/config/appointments";

const ZONE_NAMES: Record<string, string> = {
  "America/New_York": "Miami",
  "America/Chicago": "Texas",
  "America/Denver": "Colorado",
  "America/Phoenix": "Arizona",
  "America/Los_Angeles": "California",
};

/**
 * Clínica Migratoria Virtual — public page of the published clinic day (§13.3):
 * the day, its services and prices (community and member prices, generated
 * from the active catalog), notices and the CTA into the members portal.
 */
export default function ClinicPage() {
  const { language } = useLanguage();
  const es = language === "ES";
  const rules2027 = useRules2027();
  const { data: clinic, isLoading, isError } = useQuery({ queryKey: ["public-clinic"], queryFn: getPublicClinic, staleTime: 5 * 60_000 });
  const [policyOpen, setPolicyOpen] = useState(false);

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background py-16">
        <div className="container-wide max-w-5xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <Stethoscope className="h-4 w-4" /> {es ? "Clínica Migratoria Virtual" : "Virtual Immigration Clinic"}
          </p>
          <h1 className="text-4xl font-bold text-foreground md:text-5xl">
            {clinic ? clinic.name : es ? "Clínica Migratoria Virtual" : "Virtual Immigration Clinic"}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            {es
              ? "Jornadas de consultas y trámites migratorios en línea con abogados y preparadores de la organización, a precios comunitarios."
              : "Online immigration consultation and filing days with the organization's attorneys and preparers, at community prices."}
          </p>
          {clinic && (
            <Button asChild variant="cta" size="lg" className="mt-6">
              <a href={clinicBookingUrl(clinic.slug)}>{es ? "Inscribirme y reservar" : "Sign up and book"}</a>
            </Button>
          )}
        </div>
      </section>

      <section className="py-12">
        <div className="container-wide max-w-6xl">
          {isLoading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : isError ? (
            <p className="py-16 text-center text-muted-foreground">
              {es ? "No pudimos cargar la jornada. Inténtelo más tarde." : "We could not load the clinic day. Please try again later."}
            </p>
          ) : !clinic ? (
            <NoClinic es={es} />
          ) : (
            <ClinicDetail clinic={clinic} es={es} onPolicy={() => setPolicyOpen(true)} />
          )}
          {rules2027 && <OpenServicesNotice className="mx-auto mt-8 max-w-3xl" />}
        </div>
      </section>
      <PolicyDialog open={policyOpen} onOpenChange={setPolicyOpen} es={es} />
    </Layout>
  );
}

function NoClinic({ es }: { es: boolean }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center shadow-sm">
      <CalendarDays className="mx-auto h-10 w-10 text-primary/60" />
      <h2 className="mt-3 text-xl font-bold">{es ? "No hay jornada programada" : "No clinic day scheduled"}</h2>
      <p className="mt-2 text-muted-foreground">
        {es
          ? "Por ahora no hay una jornada de la Clínica Migratoria Virtual publicada. Mientras tanto, puede reservar una consulta con abogado en cualquier momento."
          : "There is no Virtual Immigration Clinic day published right now. Meanwhile, you can book a consultation with an attorney at any time."}
      </p>
      <Button asChild className="mt-5">
        <a href={bookingUrl("consulta")}>{es ? "Reservar una consulta" : "Book a consultation"}</a>
      </Button>
    </div>
  );
}

function ClinicDetail({ clinic, es, onPolicy }: { clinic: Clinic; es: boolean; onPolicy: () => void }) {
  const rules2027 = useRules2027();
  const fmtDate = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(es ? "es-US" : "en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const zone = ZONE_NAMES[clinic.timezone] || clinic.timezone.split("/").pop()?.replace(/_/g, " ");
  const proLabel = (p: string) =>
    p === "attorney" ? (es ? "Abogado/a" : "Attorney") : p === "preparer" ? (es ? "Preparador/a" : "Preparer") : p || "—";
  const langLabel = (l: string) => (l === "es" ? (es ? "Español" : "Spanish") : l === "en" ? (es ? "Inglés" : "English") : l.toUpperCase());

  return (
    <div className="space-y-8">
      {/* Day info */}
      <div className="grid gap-4 sm:grid-cols-3">
        <InfoCard icon={CalendarDays} title={es ? "Fechas" : "Dates"}>
          {clinic.dates.length ? clinic.dates.map((d) => <p key={d} className="capitalize">{fmtDate(d)}</p>) : "—"}
        </InfoCard>
        <InfoCard icon={Clock} title={es ? "Horario" : "Hours"}>
          {clinic.dailyStart && clinic.dailyEnd ? `${clinic.dailyStart}–${clinic.dailyEnd}` : "—"} {zone && (es ? `hora de ${zone}` : `${zone} time`)}
        </InfoCard>
        <InfoCard icon={Globe} title={es ? "Modalidad" : "Format"}>
          {es ? "En línea por Google Meet" : "Online via Google Meet"}
          {clinic.languages.length > 0 && <p className="text-muted-foreground">{clinic.languages.map(langLabel).join(", ")}</p>}
        </InfoCard>
      </div>

      {/* Services and prices */}
      <div>
        <h2 className="text-2xl font-bold text-foreground">{es ? "Servicios y precios" : "Services and prices"}</h2>
        <p className="mt-1 text-muted-foreground">
          {es ? "Cita de 45 minutos: " : "45-minute appointment: "}
          <span className="font-semibold text-foreground">{money(clinic.appointmentCents)}</span>
          {clinic.appointmentMemberPrices.map((m) => (
            <span key={m.tier} className="ml-3 text-sm">{m.label} ({m.percent} %): {money(m.cents)}</span>
          ))}
        </p>

        {/* Mobile cards */}
        <div className="mt-4 space-y-3 md:hidden">
          {clinic.services.map((s) => (
            <div key={s.code} className="rounded-xl border bg-card p-4 shadow-sm">
              <p className="font-semibold">{s.name}</p>
              {s.description && <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>}
              <p className="mt-2 text-sm">{proLabel(s.professional)}</p>
              <p className="mt-2 text-lg font-bold">{money(s.priceCents)}</p>
              <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                {s.memberPrices.map((m) => <span key={m.tier}>{m.label} ({m.percent} %): {money(m.cents)}</span>)}
              </div>
              {s.documents.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">{es ? "Documentos: " : "Documents: "}{s.documents.join(", ")}</p>
              )}
            </div>
          ))}
        </div>

        {/* Desktop table */}
        <div className="mt-4 hidden overflow-x-auto rounded-xl border bg-card shadow-sm md:block">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">{es ? "Servicio" : "Service"}</th>
                <th className="px-4 py-3">{es ? "Lo atiende" : "Served by"}</th>
                <th className="px-4 py-3 text-right">{es ? "Precio comunitario" : "Community price"}</th>
                {clinic.tiers.map((t) => (
                  <th key={t.key} className="px-4 py-3 text-right">{t.label} ({t.percent} %)</th>
                ))}
                <th className="px-4 py-3">{es ? "Documentos que se piden" : "Documents requested"}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {clinic.services.map((s) => (
                <tr key={s.code} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{s.name}</p>
                    {s.description && <p className="mt-0.5 text-xs text-muted-foreground">{s.description}</p>}
                  </td>
                  <td className="px-4 py-3">{proLabel(s.professional)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{money(s.priceCents)}</td>
                  {clinic.tiers.map((t) => (
                    <td key={t.key} className="px-4 py-3 text-right">{money(s.memberPrices.find((m) => m.tier === t.key)?.cents ?? 0)}</td>
                  ))}
                  <td className="px-4 py-3 text-xs text-muted-foreground">{s.documents.join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-sm">
          <BadgeCheck className="h-4 w-4 text-primary" />
          {rules2027
            ? es
              ? "Los miembros con membresía activa y al menos 3 meses pagados pagan menos."
              : "Members with an active membership and at least 3 paid months pay less."
            : es
              ? "Los miembros con membresía al día pagan menos."
              : "Members with a current membership pay less."}{" "}
          <Link to="/membresia" className="font-medium text-primary hover:underline">{es ? "Hazte miembro" : "Become a member"}</Link>
        </p>
      </div>

      {/* Notices */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
        <p className="flex items-center gap-2 font-semibold"><Info className="h-4 w-4 text-primary" />{es ? "Importante" : "Important"}</p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-foreground/85">
          <li>{es ? "Cada cita dura 45 minutos." : "Each appointment lasts 45 minutes."}</li>
          <li>{es ? "El trámite que surja de una consulta se cobra aparte." : "Any filing arising from a consultation is charged separately."}</li>
          <li>{es ? "Los precios no incluyen tasas del gobierno." : "Prices do not include government fees."}</li>
          {clinic.notices.map((n) => <li key={n}>{n}</li>)}
        </ul>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <button type="button" onClick={onPolicy} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
            <FileText className="h-4 w-4" />{es ? "Política de cancelación y reembolso" : "Cancellation and refund policy"}
          </button>
          <a href={waiverUrl} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
            <FileText className="h-4 w-4" />{es ? "Solicitar exoneración o reducción" : "Request a fee waiver or reduction"}
          </a>
        </div>
      </div>

      <div className="text-center">
        <Button asChild variant="cta" size="lg">
          <a href={clinicBookingUrl(clinic.slug)}>{es ? "Inscribirme y reservar" : "Sign up and book"}</a>
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">
          {es
            ? "Continuará en el portal del cliente. Reservar una cita no le hace miembro de la organización."
            : "You will continue in the client portal. Booking an appointment does not make you a member of the organization."}
        </p>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, title, children }: { icon: typeof Clock; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary"><Icon className="h-4 w-4" />{title}</p>
      <div className="mt-2 text-sm text-foreground">{children}</div>
    </div>
  );
}

function PolicyDialog({ open, onOpenChange, es }: { open: boolean; onOpenChange: (v: boolean) => void; es: boolean }) {
  const lang = es ? "es" : "en";
  const { data, isLoading, isError } = useQuery({
    queryKey: ["legal-text", "cancellation", lang],
    queryFn: () => getLegalText("cancellation", lang),
    enabled: open,
    staleTime: 10 * 60_000,
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data?.title || (es ? "Política de cancelación y reembolso" : "Cancellation and refund policy")}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : isError || !data ? (
          <p className="text-sm text-muted-foreground">{es ? "No pudimos cargar el texto. Inténtelo más tarde." : "We could not load the text. Please try again later."}</p>
        ) : (
          <>
            <Markdown className="prose-sm">{data.body}</Markdown>
            {data.version && <p className="text-xs text-muted-foreground">{es ? "Versión" : "Version"} {data.version}</p>}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
