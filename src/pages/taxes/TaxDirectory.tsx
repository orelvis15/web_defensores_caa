import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Calculator, Filter, Loader2, MapPinned, Receipt, RotateCcw, SearchX, UsersRound } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BusinessRequestForm } from "@/components/taxes/BusinessRequestForm";
import { TaxNeedPicker } from "@/components/taxes/TaxNeedPicker";
import { StatePicker } from "@/components/taxes/StatePicker";
import { PreparerCardView } from "@/components/taxes/PreparerCard";
import { FreeHelpLink, TaxNotice } from "@/components/taxes/TaxNotice";
import { taxQuery, useChosenStates, usePageMeta, useReplaceQuery, useTaxMeta, useTaxNeed } from "@/components/taxes/useTaxes";
import {
  defaultTaxYear,
  MODALITY_FILTERS,
  listPreparers,
  missingStatesForNeed,
  preparesForm,
  stateName,
  type Option,
  type PreparerCard,
  type PreparerFilters,
  type TaxMeta,
  type TaxNeed,
} from "@/config/taxes";

const FILTER_KEYS = ["state", "chapter_id", "city", "modality", "language", "service", "business"] as const;
const ALL = "__all";

/** /taxes — directory of the published tax preparers (§3). */
export default function TaxDirectory() {
  usePageMeta(
    "Preparadores de impuestos",
    "Directorio de preparadores de impuestos del Programa de Profesionales Asociados: credenciales verificadas, estados que cubren, precio estimado y reserva.",
  );
  const { data: meta } = useTaxMeta();
  const { states, chosen, setStates } = useChosenStates();
  const { need, setNeed, ready } = useTaxNeed();
  const [editing, setEditing] = useState(false);
  const taxYear = meta?.taxYear ?? defaultTaxYear();
  const askStates = !chosen || editing;

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background py-12 md:py-16">
        <div className="container-wide max-w-5xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <Receipt className="h-4 w-4" /> Asistencia tributaria{meta ? ` · Temporada ${meta.season}` : ""}
          </p>
          <h1 className="text-3xl font-bold text-foreground md:text-5xl">Preparadores de impuestos</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            Profesionales del Programa de Profesionales Asociados, con credenciales verificadas por la ONG. Vea qué estados cubre cada uno, calcule el precio antes de contratar y reserve su turno.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild variant="outline" size="lg">
              <Link to={`/taxes/calculadora${taxQuery(chosen ? states : null, need)}`}>
                <Calculator />
                Calcular precio
              </Link>
            </Button>
            <FreeHelpLink />
          </div>
        </div>
      </section>

      <section className="pb-14">
        <div className="container-wide max-w-6xl space-y-6">
          <TaxNotice notice={meta?.notice} />
          {ready && (
            <div className="rounded-2xl border bg-card p-4 shadow-sm md:p-5">
              <TaxNeedPicker id="dir-need" need={need} onChange={setNeed} wide />
            </div>
          )}
          {askStates ? (
            <StatesStep
              taxYear={taxYear}
              meta={meta}
              need={need}
              initial={states}
              onDone={(s) => {
                setStates(s);
                setEditing(false);
              }}
              onCancel={chosen ? () => setEditing(false) : undefined}
            />
          ) : (
            <Results states={states} meta={meta} need={need} onChangeStates={() => setEditing(true)} />
          )}
        </div>
      </section>
    </Layout>
  );
}

function StatesStep({
  taxYear,
  meta,
  need,
  initial,
  onDone,
  onCancel,
}: {
  taxYear: number;
  meta?: TaxMeta;
  need: TaxNeed;
  initial: string[];
  onDone: (states: string[]) => void;
  onCancel?: () => void;
}) {
  const [sel, setSel] = useState<string[]>(initial);
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border bg-card p-5 shadow-sm md:p-8" data-testid="states-step">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
        <MapPinned className="h-4 w-4" /> Primer paso
      </p>
      <h2 className="mt-1 text-2xl font-bold text-foreground">
        {need.form && !need.both ? `¿En qué estados operó la empresa en ${taxYear}?` : `¿En qué estados vivió o trabajó en ${taxYear}?`}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Elija todos los que correspondan{need.both ? ", también los de la empresa" : ""}. Le mostramos primero a los preparadores que pueden hacer todas sus declaraciones (la federal y las de esos estados).
      </p>
      <div className="mt-5">
        <StatePicker id="dir-states" value={sel} onChange={setSel} states={meta?.states} />
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button size="lg" onClick={() => onDone(sel)} disabled={sel.length === 0} data-testid="show-preparers">
          <UsersRound />
          Ver preparadores
        </Button>
        {onCancel ? (
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        ) : (
          <Button variant="link" className="px-0 sm:px-4" onClick={() => onDone([])}>
            Ver todos los preparadores sin elegir estados
          </Button>
        )}
      </div>
    </div>
  );
}

function useFilters() {
  const [params] = useSearchParams();
  const replaceQuery = useReplaceQuery();
  const filters = useMemo(() => {
    const f: PreparerFilters = {};
    for (const k of FILTER_KEYS) {
      const v = params.get(k);
      if (v) f[k] = v;
    }
    return f;
  }, [params]);
  const setFilter = (k: (typeof FILTER_KEYS)[number], v: string) =>
    replaceQuery((p) => {
      if (v) p.set(k, v);
      else p.delete(k);
    });
  const clear = () => replaceQuery((p) => FILTER_KEYS.forEach((k) => p.delete(k)));
  return { filters, setFilter, clear, active: Object.keys(filters).length > 0 };
}

function Results({ states, meta, need, onChangeStates }: { states: string[]; meta?: TaxMeta; need: TaxNeed; onChangeStates: () => void }) {
  const { filters, setFilter, clear, active } = useFilters();
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["taxassist-preparers", states.join(","), filters, need.form],
    queryFn: () => listPreparers(states, { ...filters, form: need.form }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  // Ranked by the API; kept stable here: the ones covering every chosen state first.
  const { full, partial } = useMemo(() => {
    const items = (data?.items || []).filter((c) => !need.form || preparesForm(c, need.form));
    const covers = (c: PreparerCard) => missingStatesForNeed(c, states, need).length === 0;
    return { full: items.filter(covers), partial: items.filter((c) => !covers(c)) };
  }, [data, states, need]);
  const total = full.length + partial.length;
  const href = (c: PreparerCard) => `/taxes/${encodeURIComponent(c.slug)}${taxQuery(states, need)}`;
  // Only the filter «Hace taxes de empresas» on: it does not narrow a search by form.
  const narrowed = Object.keys(filters).some((k) => k !== "business");
  const names = states.map((s) => stateName(s, meta?.states)).join(", ");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          <span className="text-muted-foreground">Sus estados en {meta?.taxYear ?? defaultTaxYear()}: </span>
          <span className="font-semibold text-foreground" data-testid="chosen-states">
            {states.length ? names : "Sin elegir (se muestran todos)"}
          </span>
        </p>
        <Button variant="outline" size="sm" onClick={onChangeStates}>
          Cambiar estados
        </Button>
      </div>

      <Filters meta={meta} filters={filters} setFilter={setFilter} clear={clear} active={active} />

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Cargando preparadores">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3 rounded-2xl border bg-card p-5">
              <div className="flex gap-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border bg-card p-8 text-center shadow-sm" role="alert">
          <p className="text-muted-foreground">No pudimos cargar los preparadores. Inténtelo de nuevo en unos minutos.</p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            <RotateCcw />
            Reintentar
          </Button>
        </div>
      ) : total === 0 && need.form && !narrowed ? (
        <BusinessRequestForm key={need.form} form={need.form} states={states} stateOptions={meta?.states} both={need.both} />
      ) : total === 0 ? (
        <div className="rounded-2xl border bg-card p-8 text-center shadow-sm" data-testid="empty">
          <SearchX className="mx-auto h-10 w-10 text-primary/60" />
          {active ? (
            <>
              <p className="mt-3 font-semibold text-foreground">Ningún preparador coincide con estos filtros.</p>
              <Button variant="outline" className="mt-4" onClick={clear}>
                Quitar filtros
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 font-semibold text-foreground">Todavía no hay preparadores publicados para esta temporada.</p>
              <p className="mt-1 text-sm text-muted-foreground">Vuelva pronto. Si necesita ayuda gratuita, puede solicitarla ahora.</p>
              <FreeHelpLink className="mt-4" />
            </>
          )}
        </div>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
          <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            {total === 1 ? "1 preparador" : `${total} preparadores`}
            {isFetching && <Loader2 className="h-4 w-4 animate-spin" />}
          </p>
          {states.length > 0 && full.length > 0 && <GroupTitle>Cubren todos sus estados</GroupTitle>}
          <CardGrid cards={full} states={states} meta={meta} need={need} href={href} />
          {partial.length > 0 && (
            <>
              {states.length > 0 && (
                <GroupTitle className={full.length ? "mt-10" : ""}>
                  Cubren solo una parte de sus estados
                  <span className="mt-1 block text-sm font-normal text-muted-foreground">
                    Para un estado que el preparador no cubre, elija otro preparador que sí lo cubra.
                  </span>
                </GroupTitle>
              )}
              <CardGrid cards={partial} states={states} meta={meta} need={need} href={href} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function GroupTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`mb-4 text-lg font-bold text-foreground ${className}`}>{children}</h2>;
}

function CardGrid({ cards, states, meta, need, href }: { cards: PreparerCard[]; states: string[]; meta?: TaxMeta; need: TaxNeed; href: (c: PreparerCard) => string }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <PreparerCardView key={c.id || c.slug} card={c} wanted={states} meta={meta} need={need} href={href(c)} />
      ))}
    </div>
  );
}

function Filters({
  meta,
  filters,
  setFilter,
  clear,
  active,
}: {
  meta?: TaxMeta;
  filters: PreparerFilters;
  setFilter: (k: (typeof FILTER_KEYS)[number], v: string) => void;
  clear: () => void;
  active: boolean;
}) {
  const [city, setCity] = useState(filters.city || "");
  const [open, setOpen] = useState(false);

  useEffect(() => setCity(filters.city || ""), [filters.city]);
  useEffect(() => {
    if (city === (filters.city || "")) return;
    const t = window.setTimeout(() => setFilter("city", city.trim()), 400);
    return () => window.clearTimeout(t);
  }, [city]); // eslint-disable-line react-hooks/exhaustive-deps

  const states: Option[] = (meta?.states || []).map((s) => ({ key: s.code, label: s.name }));
  const chapters: Option[] = (meta?.chapters || []).map((c) => ({ key: c.id, label: c.name }));
  const modalities = MODALITY_FILTERS;

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="flex items-center gap-2 text-sm font-semibold text-foreground md:pointer-events-none"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="tax-filters"
        >
          <Filter className="h-4 w-4 text-primary" />
          Filtros
          {active && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{Object.keys(filters).length}</span>}
          <span className="text-xs font-normal text-muted-foreground md:hidden">{open ? "Ocultar" : "Mostrar"}</span>
        </button>
        {active && (
          <Button variant="ghost" size="sm" onClick={clear}>
            Quitar filtros
          </Button>
        )}
      </div>
      <div id="tax-filters" className={`${open ? "grid" : "hidden"} mt-4 gap-4 sm:grid-cols-2 md:grid lg:grid-cols-3 xl:grid-cols-6`}>
        <FilterSelect id="f-state" label="Estado de la declaración" value={filters.state} options={states} onChange={(v) => setFilter("state", v)} />
        <FilterSelect id="f-chapter" label="Capítulo" value={filters.chapter_id} options={chapters} onChange={(v) => setFilter("chapter_id", v)} />
        <div className="space-y-1.5">
          <Label htmlFor="f-city" className="text-xs font-semibold text-muted-foreground">
            Ciudad
          </Label>
          <Input id="f-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ej.: Miami" />
        </div>
        <FilterSelect id="f-modality" label="Modalidad" value={filters.modality} options={modalities} onChange={(v) => setFilter("modality", v)} />
        <FilterSelect id="f-language" label="Idioma" value={filters.language} options={meta?.languages || []} onChange={(v) => setFilter("language", v)} />
        <FilterSelect id="f-service" label="Servicio" value={filters.service} options={meta?.services || []} onChange={(v) => setFilter("service", v)} />
        {meta?.businessReady && (
          <label htmlFor="f-business" className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground sm:col-span-2 lg:col-span-3 xl:col-span-6">
            <Checkbox id="f-business" checked={filters.business === "1"} onCheckedChange={(v) => setFilter("business", v === true ? "1" : "")} />
            Hace taxes de empresas
          </label>
        )}
      </div>
    </div>
  );
}

function FilterSelect({ id, label, value, options, onChange }: { id: string; label: string; value?: string; options: Option[]; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
        {label}
      </Label>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.key} value={o.key}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
