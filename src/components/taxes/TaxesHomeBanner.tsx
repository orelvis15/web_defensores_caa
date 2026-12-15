import { Link } from "react-router-dom";
import { ArrowRight, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

/** Home page link to the tax preparers directory (/taxes). */
export function TaxesHomeBanner() {
  const { language } = useLanguage();
  const es = language === "ES";

  return (
    <section className="py-10 md:py-12">
      <div className="container-wide">
        <div className="mx-auto max-w-5xl rounded-xl border border-primary/20 bg-card p-6 shadow-sm transition-shadow hover:shadow-md md:p-8">
          <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center">
            <div className="shrink-0">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-primary/10">
                <Receipt className="h-7 w-7 text-primary" />
              </div>
            </div>
            <div className="flex-1">
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary">
                {es ? "Asistencia tributaria" : "Tax assistance"}
              </span>
              <h2 className="mb-1.5 text-xl font-semibold text-foreground md:text-2xl">
                {es ? "Prepare sus impuestos con profesionales verificados" : "File your taxes with verified professionals"}
              </h2>
              <p className="text-sm text-muted-foreground md:text-base">
                {es
                  ? "Encuentre un preparador que cubra sus estados, calcule el precio antes de contratar y reserve su turno. Los miembros reciben un descuento."
                  : "Find a preparer who covers your states, estimate the price before hiring and book your appointment. Members get a discount."}
              </p>
            </div>
            <Button asChild size="lg" className="w-full shrink-0 lg:w-auto">
              <Link to="/taxes" data-testid="home-taxes-link">
                {es ? "Buscar preparador" : "Find a preparer"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
