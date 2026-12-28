import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Calculator } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { TaxCalculator } from "@/components/taxes/TaxCalculator";
import { FreeHelpLink, TaxNotice } from "@/components/taxes/TaxNotice";
import { taxQuery, useChosenStates, usePageMeta, useTaxMeta, useTaxNeed } from "@/components/taxes/useTaxes";
import { defaultTaxYear, dollars, getPreparer, missingStatesForNeed, preparesForm, rangeText, taxBookingUrl, type Quote } from "@/config/taxes";

/** /taxes/calculadora — the price calculator (§4); with ?preparer=slug it offers «Reservar con este presupuesto». */
export default function TaxCalculatorPage() {
  usePageMeta(
    "Calculadora de precio de impuestos",
    "Calcule el precio estimado de su declaración de impuestos con los preparadores del Programa de Profesionales Asociados, línea por línea y sin porcentajes del reembolso.",
  );
  const [params] = useSearchParams();
  const preparerSlug = params.get("preparer") || "";
  const { data: meta } = useTaxMeta();
  const { states, chosen } = useChosenStates();
  const { need, setNeed, ready } = useTaxNeed();
  const { data: preparer } = useQuery({
    queryKey: ["taxassist-preparer", preparerSlug],
    queryFn: () => getPreparer(preparerSlug),
    enabled: !!preparerSlug,
    staleTime: 60_000,
  });
  const taxYear = meta?.taxYear ?? defaultTaxYear();
  const query = taxQuery(chosen ? states : null, need);
  const bookable = !!preparer && preparer.acceptsRef && missingStatesForNeed(preparer, states, need).length === 0 && (!need.form || preparesForm(preparer, need.form));
  const bookingHrefFor = preparer ? (q: Quote) => (bookable ? taxBookingUrl(preparer.slug, states, q.id, need) : null) : undefined;
  const items = meta?.schedule.items || [];

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background py-12 md:py-14">
        <div className="container-wide max-w-3xl">
          <Link
            to={preparer ? `/taxes/${encodeURIComponent(preparer.slug)}${query}` : `/taxes${query}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            {preparer ? `Volver al perfil de ${preparer.name}` : "Directorio de preparadores"}
          </Link>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <Calculator className="h-4 w-4" /> Asistencia tributaria
          </p>
          <h1 className="mt-3 text-3xl font-bold text-foreground md:text-4xl">Calculadora de precio</h1>
          <p className="mt-3 text-base text-muted-foreground md:text-lg">
            {preparer ? `Precio estimado con ${preparer.name}. ` : ""}
            Responda unas preguntas sencillas sobre su declaración de {taxYear} y vea el precio estimado, línea por línea, con la regla que se aplica en cada concepto. No le pedimos el importe de su reembolso: el precio nunca depende de él.
          </p>
        </div>
      </section>

      <section className="pb-14">
        <div className="container-wide max-w-3xl space-y-6">
          <TaxNotice notice={meta?.notice} />
          <TaxCalculator
            states={states}
            meta={meta}
            taxYear={taxYear}
            preparerSlug={preparer?.slug}
            bookingHrefFor={bookingHrefFor}
            directoryHref={`/taxes${query}`}
            need={need}
            onNeedChange={ready ? setNeed : undefined}
          />

          {items.length > 0 && (
            <Accordion type="single" collapsible className="rounded-2xl border bg-card px-4 shadow-sm">
              <AccordionItem value="tabla" className="border-b-0">
                <AccordionTrigger className="text-base font-semibold">Ver la tabla de precios del programa</AccordionTrigger>
                <AccordionContent>
                  <table className="w-full text-sm">
                    <tbody className="divide-y">
                      {items.map((it) => (
                        <tr key={it.code} className="align-top">
                          <td className="py-2 pr-3">
                            {it.label}
                            {it.pending_board && <span className="block text-xs text-amber-700 dark:text-amber-400">Pendiente de confirmar por la Junta Directiva</span>}
                          </td>
                          <td className="whitespace-nowrap py-2 text-right font-medium tabular-nums">
                            {rangeText(it.min_cents, it.max_cents, it.open)}
                            {it.extra_cents ? <span className="block text-xs font-normal text-muted-foreground">+ {dollars(it.extra_cents)} por corrección adicional</span> : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Los cargos especiales (Schedule C, E, D, estatal y 1040-X) sustituyen el cargo ordinario del mismo concepto. No se cobran los formularios que el programa genera solo ni la autorización de firma (Form 8879).
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}

          <p className="text-center">
            <FreeHelpLink />
          </p>
        </div>
      </section>
    </Layout>
  );
}
