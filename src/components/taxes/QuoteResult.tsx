import { Link } from "react-router-dom";
import { BadgePercent, CalendarCheck, CircleSlash, FileDown, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ESTIMATE_NOTICE,
  discountText,
  dollars,
  percentLabel,
  quotePdfUrl,
  rangeText,
  type PriceLine,
  type Quote,
  type TaxMeta,
} from "@/config/taxes";

const DEFAULT_MEMBERSHIP_TEXT =
  "Si paga hoy la membresía trimestral, recibe ya el 5 % de descuento en su declaración. Si prefiere pagar mes a mes, también es bienvenido; el descuento se aplica cuando cumpla tres meses como miembro.";

function savingsText(min: number, max: number, open?: boolean) {
  if (open) return `al menos ${dollars(min)}`;
  return max > min ? `entre ${dollars(min)} y ${dollars(max)}` : dollars(min);
}

function LineRow({ line }: { line: PriceLine }) {
  const unit = rangeText(line.unit_min_cents, line.unit_max_cents, line.open);
  return (
    <tr className="align-top">
      <td className="py-2.5 pr-3">
        <p className="font-medium text-foreground">{line.label}</p>
        {line.qty > 1 && <p className="text-xs text-muted-foreground">{line.qty} × {unit}</p>}
        {line.rule && <p className="mt-0.5 text-xs text-muted-foreground">Regla: {line.rule}</p>}
        {line.pending_board && <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-400">Importe pendiente de confirmar por la Junta Directiva</p>}
      </td>
      <td className="whitespace-nowrap py-2.5 text-right font-semibold tabular-nums">{rangeText(line.min_cents, line.max_cents, line.open)}</td>
    </tr>
  );
}

type Props = {
  quote: Quote;
  meta?: TaxMeta;
  /** «Reservar con este presupuesto» (only when the calculator is used from a preparer's profile). */
  bookingHref?: string | null;
  /** Without a preparer: link to the directory keeping the states. */
  directoryHref?: string;
};

/** Result of the calculator (§4.2.1): line by line with the rule, what is not charged, member discount, savings, notice. */
export function QuoteResult({ quote, meta, bookingHref, directoryHref }: Props) {
  const p = quote.pricing;
  const m = quote.member;
  const hasDiscount = !!m?.discount_bp && (m.discount_min_cents || 0) > 0;
  const bp = m?.discount_bp || meta?.memberDiscountBp || 500;
  const savingsMin = p.savings_min_cents || 0;
  const savingsMax = p.savings_max_cents || 0;
  const quarterly = meta?.quarterlyCents ?? 1500;

  return (
    <section aria-labelledby="quote-title" className="rounded-2xl border bg-card p-5 shadow-sm md:p-6" data-testid="quote-result">
      <h3 id="quote-title" className="text-xl font-bold text-foreground">
        Desglose del precio estimado{quote.input?.business ? ` · Form ${quote.input.business.form} de la empresa` : ""}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Según la tabla de precios del programa{p.schedule_version ? ` (versión ${p.schedule_version})` : ""}. El precio nunca depende del reembolso.
      </p>

      <table className="mt-4 w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Concepto</th>
            <th>Importe</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {p.lines.map((l, i) => (
            <LineRow key={`${l.code}-${i}`} line={l} />
          ))}
          <tr className="border-t-2 border-foreground/20">
            <td className="py-3 pr-3 font-bold text-foreground">Tarifa regular</td>
            <td className="whitespace-nowrap py-3 text-right text-lg font-bold tabular-nums" data-testid="regular-total">
              {p.regular_text || rangeText(p.regular_min_cents, p.regular_max_cents, p.open)}
            </td>
          </tr>
          {hasDiscount && (
            <tr className="text-emerald-700 dark:text-emerald-400">
              <td className="py-2.5 pr-3 font-medium">
                {m.discount_label || `Descuento de miembro ${percentLabel(bp)}`}
              </td>
              <td className="whitespace-nowrap py-2.5 text-right font-semibold tabular-nums" data-testid="discount-line">
                {discountText(m.discount_min_cents || 0, m.discount_max_cents || 0, m.open)}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {hasDiscount && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800" data-testid="member-total">
          Si es miembro activo con 3 meses o paga hoy la membresía trimestral: {m.total_text || rangeText(m.total_min_cents, m.total_max_cents, m.open)}
        </p>
      )}

      {savingsMax > 0 && (
        <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm" data-testid="savings">
          <p className="flex items-start gap-2 font-medium text-foreground">
            <BadgePercent className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              ¿No es miembro? Con la membresía trimestral ({dollars(quarterly)} por 3 meses) ahorraría {savingsText(savingsMin, savingsMax, p.open)} en esta declaración.
            </span>
          </p>
          <p className="mt-1 pl-6 text-muted-foreground">{meta?.membershipText || DEFAULT_MEMBERSHIP_TEXT}</p>
          <Link to="/membresia" className="mt-1 inline-block pl-6 font-semibold text-primary hover:underline">
            Hacerme miembro
          </Link>
        </div>
      )}

      {p.not_charged.length > 0 && (
        <div className="mt-5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-foreground">
            <CircleSlash className="h-4 w-4 text-muted-foreground" />
            No se cobra
          </h4>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground" data-testid="not-charged">
            {p.not_charged.map((f, i) => (
              <li key={`${f.label}-${i}`}>
                <span className="font-medium text-foreground">{f.label}:</span> {f.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-5 flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm font-semibold text-foreground" data-testid="estimate-notice">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        {p.notice || meta?.estimateNotice || ESTIMATE_NOTICE}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild variant="outline">
          <a href={quotePdfUrl(quote.id)} target="_blank" rel="noopener noreferrer" data-testid="quote-pdf">
            <FileDown />
            Descargar PDF / Imprimir
          </a>
        </Button>
        {bookingHref ? (
          <Button asChild variant="cta">
            <a href={bookingHref} data-testid="book-with-quote">
              <CalendarCheck />
              Reservar con este presupuesto
            </a>
          </Button>
        ) : directoryHref ? (
          <Button asChild>
            <Link to={directoryHref}>Buscar un preparador</Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
