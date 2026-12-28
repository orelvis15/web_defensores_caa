import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, BadgeCheck, Briefcase, CalendarClock, CheckCircle2, CreditCard, Languages, MapPin, Monitor } from "lucide-react";
import {
  PERSONAL_NEED,
  fmtSlot,
  languageLabel,
  missingStatesForNeed,
  cardPlace,
  modalityLabel,
  stateName,
  type PreparerCard as Card,
  type TaxMeta,
  type TaxNeed,
} from "@/config/taxes";
import { cn } from "@/lib/utils";

export function PreparerPhoto({ card, className }: { card: Pick<Card, "name" | "photoUrl">; className?: string }) {
  const initials = card.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return card.photoUrl ? (
    <img src={card.photoUrl} alt={`Foto de ${card.name}`} className={cn("rounded-full object-cover", className)} loading="lazy" />
  ) : (
    <div className={cn("flex items-center justify-center rounded-full bg-primary/10 font-bold text-primary", className)} aria-hidden>
      {initials || "?"}
    </div>
  );
}

export function VerifiedBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800">
      <BadgeCheck className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

/** «Cubre todos sus estados» or «No cubre: GA» for the states the person chose. */
export function CoverageBadge({ card, wanted, meta, need = PERSONAL_NEED }: { card: Card; wanted: string[]; meta?: TaxMeta; need?: TaxNeed }) {
  if (!wanted.length) return null;
  const missing = missingStatesForNeed(card, wanted, need);
  if (!missing.length) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Cubre todos sus estados
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800"
      title={missing.map((c) => stateName(c, meta?.states)).join(", ")}
    >
      <AlertTriangle className="h-3.5 w-3.5" />
      No cubre: {missing.join(", ")}
    </span>
  );
}

/** Card of the directory (§2/§3). The whole card opens the profile. */
export function PreparerCardView({ card, wanted, meta, href, need }: { card: Card; wanted: string[]; meta?: TaxMeta; href: string; need?: TaxNeed }) {
  const place = cardPlace(card);
  return (
    <Link
      to={href}
      data-testid="preparer-card"
      className="group flex h-full flex-col rounded-2xl border bg-card p-5 shadow-sm transition-shadow hover:border-primary/30 hover:shadow-md"
    >
      <div className="flex items-start gap-4">
        <PreparerPhoto card={card} className="h-16 w-16 shrink-0 text-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold leading-tight text-foreground group-hover:text-primary">{card.name}</h3>
          {card.credentialLabel && <p className="mt-0.5 text-sm font-medium text-muted-foreground">{card.credentialLabel}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <VerifiedBadge label={card.badge} />
            <CoverageBadge card={card} wanted={wanted} meta={meta} need={need} />
          </div>
        </div>
      </div>

      <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-sm font-semibold text-foreground" data-testid="states-label">
        {card.statesLabel || "Federal"}
      </p>
      {card.businessLabel && (
        <p className="mt-2 flex items-start gap-2 px-1 text-sm font-semibold text-foreground" data-testid="business-label">
          <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            {card.businessLabel}
            {card.businessForms.length > 0 && <span className="block font-normal text-muted-foreground">Forms {card.businessForms.join(", ")}</span>}
          </span>
        </p>
      )}

      <dl className="mt-3 space-y-1.5 text-sm text-muted-foreground">
        {card.languages.length > 0 && (
          <div className="flex items-start gap-2">
            <dt className="sr-only">Idiomas</dt>
            <Languages className="mt-0.5 h-4 w-4 shrink-0" />
            <dd>{card.languages.map((l) => languageLabel(l, meta)).join(", ")}</dd>
          </div>
        )}
        {place && (
          <div className="flex items-start gap-2">
            <dt className="sr-only">Capítulo y ciudad</dt>
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <dd>{place}</dd>
          </div>
        )}
        {card.modality && (
          <div className="flex items-start gap-2">
            <dt className="sr-only">Modalidad</dt>
            <Monitor className="mt-0.5 h-4 w-4 shrink-0" />
            <dd>{modalityLabel(card.modality)}</dd>
          </div>
        )}
        {card.paymentMethods.length > 0 && (
          <div className="flex items-start gap-2">
            <dt className="sr-only">Formas de pago</dt>
            <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
            <dd>Acepta: {card.paymentMethods.join(", ")}</dd>
          </div>
        )}
      </dl>

      {card.services.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Servicios">
          {card.services.map((s) => (
            <li key={s} className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
              {s}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 border-t pt-3 text-sm">
        <p className="flex items-center gap-1.5 font-semibold text-foreground">
          <CalendarClock className="h-4 w-4 text-primary" />
          Próximos turnos
        </p>
        {card.nextSlots.length ? (
          <ul className="mt-1 space-y-0.5 text-muted-foreground">
            {card.nextSlots.slice(0, 3).map((s) => (
              <li key={s} className="first-letter:uppercase">{fmtSlot(s)}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-muted-foreground">Sin turnos publicados por ahora.</p>
        )}
      </div>

      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-primary">
        Ver perfil, calcular precio y reservar
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
