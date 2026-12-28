import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Calculator, Loader2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { MembersApiError } from "@/config/members";
import {
  NO_INCOME_TAX_STATES,
  PERSONAL_NEED,
  US_STATES,
  createQuote,
  stateName,
  type BusinessForm,
  type BusinessInput,
  type CalcInput,
  type Quote,
  type TaxMeta,
  type TaxNeed,
} from "@/config/taxes";
import { BusinessKindSelect } from "./TaxNeedPicker";
import { StatePicker } from "./StatePicker";
import { QuoteResult } from "./QuoteResult";
import { readSavedCalc, writeSavedCalc } from "./useTaxes";
import { cn } from "@/lib/utils";

type Answers = Omit<CalcInput, "states" | "business">;
type BizAnswers = Omit<BusinessInput, "form">;

const EMPTY_BIZ: BizAnswers = { owners: 2, forms: 0, form_8825: 0, asset_sale: false };

const EMPTY: Answers = {
  return_type: "original",
  corrections: 0,
  filing_joint: false,
  w2: 1,
  int_1099: 0,
  div_1099: 0,
  schedule_a: false,
  dependents: 0,
  has_1095a: false,
  form_2441: 0,
  form_8863: 0,
  schedule_c: 0,
  schedule_e: 0,
  nec_1099: 0,
  k_1099: 0,
  schedule_d_complex: false,
  r_1099: 0,
  g_1099: 0,
  ssa_1099: 0,
  b_1099: 0,
  misc_1099: 0,
  eic: false,
};

const defaultReturns = (states: string[]) => states.filter((s) => !NO_INCOME_TAX_STATES.includes(s));

/** The calculator answers as CalcInput. An amendment replaces every ordinary charge. */
function buildInput(a: Answers, stateReturns: string[], form: BusinessForm | "", b: BizAnswers): CalcInput {
  if (form) {
    const amended = a.return_type !== "original";
    const k1 = form === "1065" || form === "1120-S";
    return {
      ...EMPTY,
      w2: 0,
      return_type: a.return_type,
      corrections: amended ? a.corrections || 0 : 0,
      business: amended ? { form, owners: 0, forms: 0, form_8825: 0, asset_sale: false } : { ...b, form, owners: k1 ? b.owners : 0 },
      states: amended ? [] : stateReturns,
    };
  }
  if (a.return_type !== "original") {
    return { ...EMPTY, w2: 0, return_type: a.return_type, corrections: a.corrections || 0, filing_joint: a.filing_joint, states: [] };
  }
  return {
    ...a,
    corrections: 0,
    form_2441: Math.min(a.form_2441, a.dependents),
    form_8863: Math.min(a.form_8863, a.dependents),
    states: defaultReturns(stateReturns),
  };
}

type Props = {
  /** States lived/worked in (chosen in the directory): the default state returns. */
  states: string[];
  meta?: TaxMeta;
  taxYear: number;
  /** Quote for a preparer's profile (POST /quote preparer_slug). */
  preparerSlug?: string;
  /** Booking link for the current quote, or null when booking is not possible. */
  bookingHrefFor?: (quote: Quote) => string | null;
  /** Personal, business or both; without onNeedChange the calculator is only personal. */
  need?: TaxNeed;
  onNeedChange?: (need: TaxNeed) => void;
  directoryHref?: string;
  /** The quote that matches the current answers (null when none or outdated). */
  onQuoteChange?: (quote: Quote | null) => void;
};

/** Price calculator (§4): friendly questions → POST /quote → breakdown. Never asks for the refund. */
export function TaxCalculator({ states, meta, taxYear, preparerSlug, bookingHrefFor, directoryHref, onQuoteChange, need = PERSONAL_NEED, onNeedChange }: Props) {
  const saved = useMemo(() => readSavedCalc(), []);
  const basedOn = states.join(",");
  const [answers, setAnswers] = useState<Answers>(() => ({ ...EMPTY, ...(saved?.answers || {}) }));
  const [biz, setBiz] = useState<BizAnswers>(() => ({ ...EMPTY_BIZ, ...(saved?.business || {}) }));
  // «Las dos» are two services: each one is calculated on its own.
  const [part, setPart] = useState<"business" | "personal">("business");
  const [kindOpen, setKindOpen] = useState(false);
  const [stateReturns, setStateReturns] = useState<string[]>(() =>
    saved && saved.basedOn === basedOn && Array.isArray(saved.stateReturns) ? saved.stateReturns : defaultReturns(states),
  );
  const [prevBasedOn, setPrevBasedOn] = useState(basedOn);
  const [quote, setQuote] = useState<Quote | null>(saved?.quote || null);
  const [quoteSig, setQuoteSig] = useState(saved?.sig || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The person changed the states lived/worked in: start again from them.
  if (prevBasedOn !== basedOn) {
    setPrevBasedOn(basedOn);
    setStateReturns(defaultReturns(states));
  }

  const noTax = states.filter((s) => NO_INCOME_TAX_STATES.includes(s));
  const returnOptions = (meta?.states || US_STATES).filter((s) => !NO_INCOME_TAX_STATES.includes(s.code));
  const form = need.form && (!need.both || part === "business") ? need.form : "";
  const input = buildInput(answers, stateReturns, form, biz);
  const sig = JSON.stringify(input);
  const current = quote && quoteSig === sig ? quote : null;

  useEffect(() => {
    writeSavedCalc({ answers, business: biz, stateReturns, basedOn, quote, sig: quoteSig });
  }, [answers, biz, stateReturns, basedOn, quote, quoteSig]);

  useEffect(() => {
    onQuoteChange?.(current);
  }, [current, onQuoteChange]);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setAnswers((a) => ({ ...a, [k]: v }));
  const setB = <K extends keyof BizAnswers>(k: K, v: BizAnswers[K]) => setBiz((b) => ({ ...b, [k]: v }));
  const amend = answers.return_type !== "original";
  const amendForm = form ? `Form ${form}` : "1040-X";
  const k1 = form === "1065" || form === "1120-S";
  const picking = !need.form && kindOpen;
  const choice = need.both ? part : need.form || kindOpen ? "business" : "personal";
  const choose = (v: string) => {
    if (need.both) return setPart(v as "business" | "personal");
    if (v === "business") return setKindOpen(true);
    setKindOpen(false);
    if (need.form) onNeedChange?.(PERSONAL_NEED);
  };
  const toScheduleC = () => {
    setKindOpen(false);
    set("schedule_c", Math.max(1, answers.schedule_c));
    onNeedChange?.(PERSONAL_NEED);
  };
  const names = (codes: string[]) => codes.map((c) => stateName(c, meta?.states)).join(", ");

  const calculate = async () => {
    setError("");
    setBusy(true);
    try {
      const q = await createQuote(input, preparerSlug);
      setQuote(q);
      setQuoteSig(sig);
      window.setTimeout(() => document.getElementById("resultado-calculo")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      setError(e instanceof MembersApiError && e.status < 500 ? e.message : "No pudimos calcular el precio. Inténtelo de nuevo en unos minutos.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {onNeedChange && (
        <Section title="¿Qué declaración quiere calcular?">
          <RadioGroup value={choice} onValueChange={choose} className="gap-3" aria-label="¿Qué declaración quiere calcular?">
            {[
              { v: "personal", t: "Mi declaración personal (Form 1040)" },
              { v: "business", t: "La de mi empresa (Form 1065, 1120-S o 1120)" },
            ].map((o) => (
              <label key={o.v} htmlFor={`kind-${o.v}`} className="flex cursor-pointer items-start gap-3 text-sm">
                <RadioGroupItem id={`kind-${o.v}`} value={o.v} className="mt-0.5" data-testid={`calc-${o.v}`} />
                <span>{o.t}</span>
              </label>
            ))}
          </RadioGroup>
          {need.both && (
            <p className="text-sm text-muted-foreground">Son dos servicios y sus precios se suman. Calcule primero una y después la otra.</p>
          )}
          {choice === "business" && (
            <BusinessKindSelect
              id="calc-kind"
              value={need.form}
              onChange={(f) => onNeedChange({ form: f, both: need.both })}
              onScheduleC={toScheduleC}
              scheduleCAction="Calcular mi declaración personal con Schedule C"
            />
          )}
        </Section>
      )}

      {!picking && (
      <Section title="Tipo de declaración">
        <RadioGroup
          value={answers.return_type}
          onValueChange={(v) => set("return_type", v as Answers["return_type"])}
          className="gap-3"
          aria-label="Tipo de declaración"
        >
          {[
            { v: "original", t: `Declaración original de ${taxYear}` },
            { v: "amend_same", t: `Enmienda (${amendForm}) de una declaración que hizo este mismo preparador` },
            { v: "amend_other", t: `Enmienda (${amendForm}) de una declaración que hizo otro preparador` },
          ].map((o) => (
            <label key={o.v} htmlFor={`rt-${o.v}`} className="flex cursor-pointer items-start gap-3 text-sm">
              <RadioGroupItem id={`rt-${o.v}`} value={o.v} className="mt-0.5" />
              <span>{o.t}</span>
            </label>
          ))}
        </RadioGroup>
        {amend && (
          <div className="mt-4 space-y-3">
            <Stepper
              field="corrections"
              label="¿Cuántas correcciones hay que hacer además de la primera?"
              value={answers.corrections || 0}
              onChange={(v) => set("corrections", v)}
            />
            <p className="text-sm text-muted-foreground">La enmienda tiene su propio precio y sustituye los cargos ordinarios, así que no hacen falta más preguntas.</p>
          </div>
        )}
      </Section>
      )}

      {form && !amend && (
        <>
          <Section title="La empresa">
            {k1 && (
              <Stepper field="owners" label="¿Cuántos dueños tiene la empresa?" hint="Se prepara un Schedule K-1 por cada dueño." value={biz.owners} max={100} onChange={(v) => setB("owners", v)} />
            )}
            <Stepper
              field="biz_forms"
              label="¿Cuántos formularios adicionales necesita?"
              hint="Depreciación (4562), inventario (1125-A), pago a oficiales (1125-E), prórroga (7004) y otros. Si no lo sabe, deje 0: el preparador lo confirmará."
              value={biz.forms}
              onChange={(v) => setB("forms", v)}
            />
            <Stepper field="form_8825" label="¿Cuántos Form 8825 (renta de propiedades de la empresa)?" value={biz.form_8825} onChange={(v) => setB("form_8825", v)} />
            <YesNo
              field="asset_sale"
              label="¿La empresa vendió activos con cálculos complejos? (Schedule D o Form 4797)"
              checked={biz.asset_sale}
              onChange={(v) => setB("asset_sale", v)}
            />
          </Section>
          <Section title="Declaraciones estatales de la empresa">
            <p className="text-sm text-muted-foreground">
              Marque los estados en los que la empresa necesita declaración. Algunos estados sin impuesto personal, como Florida o Texas, sí se la piden a ciertas empresas: el preparador lo confirmará.
            </p>
            <StatePicker id="calc-biz-states" value={stateReturns} onChange={setStateReturns} states={meta?.states} listClassName="max-h-44" />
          </Section>
        </>
      )}

      {!form && !picking && !amend && (
        <>
          <Section title="Su hogar">
            <YesNo
              field="filing_joint"
              label="¿Declaran en conjunto como matrimonio?"
              hint="No cambia el precio."
              checked={!!answers.filing_joint}
              onChange={(v) => set("filing_joint", v)}
            />
            <Stepper field="dependents" label="¿Cuántos dependientes (hijos u otros familiares) incluyen?" hint="$20 por cada dependiente." value={answers.dependents} onChange={(v) => set("dependents", v)} />
            {answers.dependents > 0 && (
              <>
                <Stepper
                  field="form_2441"
                  label="¿Para cuántos dependientes pagaron guardería o cuidado? (Form 2441)"
                  hint="Datos manuales del proveedor de cuidado."
                  value={Math.min(answers.form_2441, answers.dependents)}
                  max={answers.dependents}
                  onChange={(v) => set("form_2441", v)}
                />
                <Stepper
                  field="form_8863"
                  label="¿Cuántos dependientes tuvieron gastos de estudios con el formulario 1098-T? (Form 8863)"
                  value={Math.min(answers.form_8863, answers.dependents)}
                  max={answers.dependents}
                  onChange={(v) => set("form_8863", v)}
                />
              </>
            )}
            <YesNo
              field="eic"
              label="¿Cree que califica para el crédito por ingreso del trabajo (EIC)?"
              hint="No se cobra: el programa genera el Schedule EIC automáticamente."
              checked={!!answers.eic}
              onChange={(v) => set("eic", v)}
            />
          </Section>

          <Section title="Trabajo e intereses">
            <Stepper field="w2" label="¿Cuántos formularios W-2 recibieron entre todos?" hint="El primer W-2 está incluido en la tarifa base." value={answers.w2} onChange={(v) => set("w2", v)} />
            <Stepper field="int_1099" label="¿Cuántos 1099-INT (intereses del banco)?" value={answers.int_1099} onChange={(v) => set("int_1099", v)} />
            <Stepper field="div_1099" label="¿Cuántos 1099-DIV (dividendos)?" value={answers.div_1099} onChange={(v) => set("div_1099", v)} />
          </Section>

          <Section title="Negocio propio y alquileres">
            <Stepper
              field="schedule_c"
              label="¿Cuántos negocios propios o trabajos por cuenta propia tienen? (Schedule C)"
              value={answers.schedule_c}
              onChange={(v) => set("schedule_c", v)}
            />
            <Stepper field="nec_1099" label="¿Cuántos 1099-NEC recibieron por ese trabajo?" hint="Incluidos en su Schedule C: no se cobran aparte." value={answers.nec_1099} onChange={(v) => set("nec_1099", v)} />
            <Stepper field="k_1099" label="¿Cuántos 1099-K (pagos por aplicaciones o tarjetas)?" hint="Incluidos en su Schedule C: no se cobran aparte." value={answers.k_1099} onChange={(v) => set("k_1099", v)} />
            <Stepper field="schedule_e" label="¿Cuántas propiedades alquiladas declaran? (Schedule E)" hint="El preparador confirmará cuántos Schedule E hacen falta." value={answers.schedule_e} onChange={(v) => set("schedule_e", v)} />
          </Section>

          <Section title="Inversiones, jubilación y otros formularios">
            <YesNo
              field="schedule_d_complex"
              label="¿Vendieron acciones, criptomonedas u otras inversiones con muchas operaciones? (Schedule D complejo)"
              checked={answers.schedule_d_complex}
              onChange={(v) => set("schedule_d_complex", v)}
            />
            <Stepper
              field="b_1099"
              label="¿Cuántos 1099-B simples (venta de inversiones)?"
              hint={answers.schedule_d_complex ? "Incluidos en su Schedule D." : undefined}
              value={answers.b_1099}
              onChange={(v) => set("b_1099", v)}
            />
            <Stepper field="r_1099" label="¿Cuántos 1099-R (jubilación o pensiones)?" value={answers.r_1099} onChange={(v) => set("r_1099", v)} />
            <Stepper field="g_1099" label="¿Cuántos 1099-G (desempleo o reembolso estatal)?" value={answers.g_1099} onChange={(v) => set("g_1099", v)} />
            <Stepper field="ssa_1099" label="¿Cuántos SSA-1099 (beneficios del Seguro Social)?" value={answers.ssa_1099} onChange={(v) => set("ssa_1099", v)} />
            <Stepper field="misc_1099" label="¿Cuántos 1099-MISC (otros ingresos)?" value={answers.misc_1099} onChange={(v) => set("misc_1099", v)} />
          </Section>

          <Section title="Deducciones y seguro médico">
            <YesNo
              field="schedule_a"
              label="¿Van a detallar deducciones? (Schedule A: hipoteca, impuestos de la propiedad, donaciones o gastos médicos altos)"
              checked={answers.schedule_a}
              onChange={(v) => set("schedule_a", v)}
            />
            <YesNo
              field="has_1095a"
              label="¿Compraron seguro médico en el Marketplace (HealthCare.gov o el del estado) y recibieron el formulario 1095-A?"
              hint="El 1095-A y el Form 8962 se cobran juntos una sola vez."
              checked={answers.has_1095a}
              onChange={(v) => set("has_1095a", v)}
            />
          </Section>

          <Section title="Declaraciones estatales">
            <p className="text-sm text-muted-foreground">
              {states.length
                ? `Estados en los que vivió o trabajó en ${taxYear}: ${names(states)}. Deje marcados los que necesitan declaración estatal.`
                : `Marque los estados en los que necesita declaración estatal de ${taxYear}. Si solo necesita la federal, no marque ninguno.`}
            </p>
            <StatePicker id="calc-states" value={input.states} onChange={setStateReturns} states={returnOptions} listClassName="max-h-44" />
            <p className="text-sm font-medium text-foreground" data-testid="state-returns">
              {input.states.length
                ? `Se calcula una declaración estatal por cada estado: ${names(input.states)}.`
                : "Sin declaración estatal: solo la federal."}
            </p>
            {noTax.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {names(noTax)} {noTax.length > 1 ? "no tienen" : "no tiene"} impuesto estatal sobre la renta: no lleva declaración estatal.
              </p>
            )}
          </Section>
        </>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="button" variant="cta" size="lg" className="w-full sm:w-auto" onClick={calculate} disabled={busy || picking} data-testid="calculate">
        {busy ? <Loader2 className="animate-spin" /> : <Calculator />}
        Calcular precio
      </Button>

      {current && (
        <div id="resultado-calculo" className="scroll-mt-24">
          <QuoteResult quote={current} meta={meta} bookingHref={bookingHrefFor ? bookingHrefFor(current) : null} directoryHref={directoryHref} />
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-2xl border bg-card p-4 shadow-sm md:p-5">
      <legend className="sr-only">{title}</legend>
      <h3 className="mb-3 text-base font-bold text-foreground" aria-hidden>
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function Stepper({
  field,
  label,
  hint,
  value,
  onChange,
  max = 50,
}: {
  field: string;
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  const id = `calc-${field}`;
  const clamp = (v: number) => Math.max(0, Math.min(max, Number.isFinite(v) ? Math.trunc(v) : 0));
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-sm font-medium leading-snug">
          {label}
        </Label>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => onChange(clamp(value - 1))} disabled={value <= 0} aria-label={`Restar: ${label}`}>
          <Minus />
        </Button>
        <input
          id={id}
          data-field={field}
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          className="h-9 w-14 rounded-md border border-input bg-background text-center text-sm font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => onChange(clamp(value + 1))} disabled={value >= max} aria-label={`Sumar: ${label}`}>
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function YesNo({ field, label, hint, checked, onChange }: { field: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = `calc-${field}`;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-sm font-medium leading-snug">
          {label}
        </Label>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className={cn("text-xs font-medium", checked ? "text-primary" : "text-muted-foreground")} aria-hidden>
          {checked ? "Sí" : "No"}
        </span>
        <Switch id={id} data-field={field} checked={checked} onCheckedChange={onChange} />
      </div>
    </div>
  );
}
