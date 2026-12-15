import { useCallback, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Building,
  CalendarCheck,
  CalendarClock,
  Calculator,
  Clock,
  CreditCard,
  Languages,
  ListChecks,
  Loader2,
  MapPin,
  Monitor,
  RotateCcw,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatePicker } from "@/components/taxes/StatePicker";
import { CoverageBadge, PreparerPhoto, VerifiedBadge } from "@/components/taxes/PreparerCard";
import { TaxCalculator } from "@/components/taxes/TaxCalculator";
import { TaxNotice } from "@/components/taxes/TaxNotice";
import { statesQuery, useChosenStates, usePageMeta, useTaxMeta } from "@/components/taxes/useTaxes";
import {
  defaultTaxYear,
  cardPlace,
  fmtSlot,
  getPreparer,
  languageLabel,
  missingStatesFor,
  modalityLabel,
  stateName,
  taxBookingUrl,
  type PreparerCard,
  type Quote,
  type StateOption,
} from "@/config/taxes";

/** /taxes/:slug — full public profile of a preparer with «Calcular precio» and «Reservar» (§2, §3). */
export default function TaxPreparer() {
  const { slug = "" } = useParams();
  const { data: meta } = useTaxMeta();
  const { states, chosen, setStates } = useChosenStates();
  const [pickStates, setPickStates] = useState(false);
  const { data: card, isLoading, isError, refetch } = useQuery({
    queryKey: ["taxassist-preparer", slug],
    queryFn: () => getPreparer(slug, states),
    staleTime: 60_000,
  });
  const [quote, setQuote] = useState<Quote | null>(null);
  const onQuoteChange = useCallback((q: Quote | null) => setQuote(q), []);

  usePageMeta(
    card ? `${card.name} — Preparador de impuestos` : "Preparador de impuestos",
    card
      ? `${card.name}: ${card.credentialLabel || "preparador de impuestos"}. ${card.statesLabel || "Federal"}. Calcule el precio y reserve su turno.`
      : "Perfil de un preparador de impuestos del Programa de Profesionales Asociados.",
  );

  const directoryHref = `/taxes${chosen ? statesQuery(states) : ""}`;

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-32" aria-label="Cargando">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }
  if (isError) {
    return (
      <Layout>
        <div className="container-wide max-w-xl py-24 text-center" role="alert">
          <p className="text-muted-foreground">No pudimos cargar el perfil. Inténtelo de nuevo en unos minutos.</p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            <RotateCcw />
            Reintentar
          </Button>
        </div>
      </Layout>
    );
  }
  if (!card) {
    return (
      <Layout>
        <div className="container-wide max-w-xl py-24 text-center">
          <h1 className="text-2xl font-bold">Este preparador no está disponible</h1>
          <p className="mt-2 text-muted-foreground">Puede que su perfil ya no esté publicado. Elija otro preparador del directorio.</p>
          <Link to={directoryHref} className="mt-4 inline-block font-semibold text-primary hover:underline">
            Ver todos los preparadores
          </Link>
        </div>
      </Layout>
    );
  }

  const missing = missingStatesFor(card, states);
  const bookable = card.acceptsRef && missing.length === 0;
  const bookingHref = taxBookingUrl(card.slug, states, quote?.id);
  const bookingHrefFor = (quoteId: string) => (bookable ? taxBookingUrl(card.slug, states, quoteId) : null);
  const taxYear = meta?.taxYear ?? defaultTaxYear();
  const goCalc = () => document.getElementById("calcular")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background pb-6 pt-8">
        <div className="container-wide max-w-6xl">
          <Link to={directoryHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
            <ArrowLeft className="h-4 w-4" />
            Todos los preparadores
          </Link>
        </div>
      </section>

      <section className="pb-14">
        <div className="container-wide max-w-6xl">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <ProfileHeader card={card} states={states} />
              <Facts card={card} />
              <TaxNotice notice={meta?.notice} />
            </div>

            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-foreground">
                    <CalendarClock className="h-4 w-4 text-primary" />
                    Próximos turnos
                  </p>
                  {card.nextSlots.length ? (
                    <ul className="mt-2 space-y-1 text-sm text-muted-foreground" data-testid="profile-slots">
                      {card.nextSlots.slice(0, 10).map((s) => (
                        <li key={s} className="first-letter:uppercase">
                          {fmtSlot(s)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Sin turnos publicados por ahora.</p>
                  )}
                </div>

                <CoverageNote
                  card={card}
                  states={states}
                  chosen={chosen}
                  directoryHref={directoryHref}
                  stateNames={meta?.states}
                  onChooseStates={() => setPickStates(true)}
                />

                <div className="flex flex-col gap-2">
                  <Button variant="outline" size="lg" onClick={goCalc} data-testid="go-calc">
                    <Calculator />
                    Calcular precio
                  </Button>
                  {bookable ? (
                    <Button asChild variant="cta" size="lg">
                      <a href={bookingHref} data-testid="book">
                        <CalendarCheck />
                        Reservar
                      </a>
                    </Button>
                  ) : (
                    <Button variant="cta" size="lg" disabled data-testid="book-disabled">
                      <CalendarCheck />
                      Reservar
                    </Button>
                  )}
                  {!card.acceptsRef && (
                    <p className="text-sm text-muted-foreground">Este preparador no acepta reservas nuevas desde el directorio en este momento.</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Continuará en el portal seguro del cliente: entra con Google o con una cuenta del portal.
                    {quote ? " Su presupuesto se guarda con la reserva." : ""}
                  </p>
                </div>
              </div>
            </aside>
          </div>

          <div id="calcular" className="mt-12 scroll-mt-24">
            <h2 className="text-2xl font-bold text-foreground">Calcular precio</h2>
            <p className="mt-1 max-w-3xl text-muted-foreground">
              Responda unas preguntas y vea el precio estimado con {card.name}, línea por línea, según la tabla de precios del programa. No le pedimos el importe de su reembolso: el precio nunca depende de él.
            </p>
            <div className="mt-5 max-w-3xl">
              <TaxCalculator
                states={states}
                meta={meta}
                taxYear={taxYear}
                preparerSlug={card.slug}
                bookingHrefFor={bookingHrefFor}
                onQuoteChange={onQuoteChange}
              />
            </div>
          </div>
        </div>
      </section>
      <StatesDialog open={pickStates} onOpenChange={setPickStates} initial={states} taxYear={taxYear} stateNames={meta?.states} onSave={setStates} />
    </Layout>
  );
}

function ProfileHeader({ card, states }: { card: PreparerCard; states: string[] }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm md:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <PreparerPhoto card={card} className="h-28 w-28 shrink-0 text-3xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-foreground md:text-3xl">{card.name}</h1>
          {card.credentialLabel && <p className="mt-1 font-medium text-muted-foreground">{card.credentialLabel}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <VerifiedBadge label={card.badge} />
            <CoverageBadge card={card} wanted={states} />
          </div>
          <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-sm font-semibold text-foreground" data-testid="states-label">
            {card.statesLabel || "Federal"}
          </p>
        </div>
      </div>
      {card.bio && <p className="mt-5 whitespace-pre-line leading-relaxed text-foreground/90">{card.bio}</p>}
    </div>
  );
}

function Facts({ card }: { card: PreparerCard }) {
  const place = cardPlace(card);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {card.languages.length > 0 && (
        <Fact icon={Languages} title="Idiomas">
          {card.languages.map((l) => languageLabel(l)).join(", ")}
        </Fact>
      )}
      {place && (
        <Fact icon={MapPin} title="Capítulo y ciudad">
          {place}
        </Fact>
      )}
      {card.modality && (
        <Fact icon={Monitor} title="Modalidad">
          {modalityLabel(card.modality)}
        </Fact>
      )}
      {card.office && (
        <Fact icon={Building} title="Local donde atiende">
          {card.office}
        </Fact>
      )}
      {card.schedule && (
        <Fact icon={Clock} title="Horario">
          <span className="whitespace-pre-line">{card.schedule}</span>
        </Fact>
      )}
      {card.paymentMethods.length > 0 && (
        <Fact icon={CreditCard} title="Formas de pago que acepta">
          {card.paymentMethods.join(", ")}
          <span className="mt-1 block text-xs text-muted-foreground">Usted le paga directamente al preparador, no a la ONG.</span>
        </Fact>
      )}
      {card.services.length > 0 && (
        <Fact icon={ListChecks} title="Servicios" wide>
          <ul className="flex flex-wrap gap-1.5">
            {card.services.map((s) => (
              <li key={s} className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                {s}
              </li>
            ))}
          </ul>
        </Fact>
      )}
    </div>
  );
}

function Fact({ icon: Icon, title, children, wide }: { icon: typeof Clock; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`rounded-2xl border bg-card p-4 shadow-sm ${wide ? "sm:col-span-2" : ""}`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
        <Icon className="h-4 w-4" />
        {title}
      </p>
      <div className="mt-1.5 text-sm text-foreground">{children}</div>
    </div>
  );
}

function CoverageNote({
  card,
  states,
  chosen,
  directoryHref,
  stateNames,
  onChooseStates,
}: {
  card: PreparerCard;
  states: string[];
  chosen: boolean;
  directoryHref: string;
  stateNames?: { code: string; name: string }[];
  onChooseStates: () => void;
}) {
  const choose = (label: string) => (
    <button type="button" onClick={onChooseStates} className="font-semibold text-primary hover:underline" data-testid="choose-states">
      {label}
    </button>
  );
  if (!chosen || states.length === 0) {
    return (
      <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
        ¿En qué estados vivió o trabajó? Indíquelos para comprobar que este preparador los cubre. {choose("Elegir mis estados")}
      </p>
    );
  }
  const missing = missingStatesFor(card, states);
  const yours = (
    <p className="text-sm text-muted-foreground">
      Sus estados: <span className="font-medium text-foreground">{states.map((c) => stateName(c, stateNames)).join(", ")}</span> · {choose("Cambiar")}
    </p>
  );
  if (!missing.length) return yours;
  return (
    <div className="space-y-2">
      {yours}
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200" data-testid="coverage-warning">
        <p className="flex items-start gap-2 font-semibold">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Este preparador no cubre: {missing.map((c) => stateName(c, stateNames)).join(", ")}.
        </p>
        <p className="mt-1">No puede reservar con él para ese estado. Elija un preparador que cubra todos sus estados.</p>
        <Link to={directoryHref} className="mt-1 inline-block font-semibold underline">
          Ver preparadores que cubren todos sus estados
        </Link>
      </div>
    </div>
  );
}

function StatesDialog({
  open,
  onOpenChange,
  initial,
  taxYear,
  stateNames,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial: string[];
  taxYear: number;
  stateNames?: StateOption[];
  onSave: (states: string[]) => void;
}) {
  const [sel, setSel] = useState<string[]>(initial);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSel(initial);
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>¿En qué estados vivió o trabajó en {taxYear}?</DialogTitle>
          <DialogDescription>Elija todos los que correspondan. El preparador debe cubrirlos todos para poder reservar con él.</DialogDescription>
        </DialogHeader>
        <StatePicker id="profile-states" value={sel} onChange={setSel} states={stateNames} />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              onSave(sel);
              onOpenChange(false);
            }}
            data-testid="save-states"
          >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
