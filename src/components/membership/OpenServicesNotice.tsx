import { HandHeart } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { waiverUrl } from "@/config/appointments";
import { cn } from "@/lib/utils";

/** Services are open to everyone, members or not, and anyone can ask for a fee waiver or reduction. */
export function OpenServicesNotice({ className }: { className?: string }) {
  const { language } = useLanguage();
  const es = language === "ES";
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-5", className)}>
      <HandHeart className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
      <div>
        <h2 className="font-semibold text-foreground">
          {es ? "No hace falta ser miembro para recibir servicios" : "You do not need to be a member to receive services"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {es
            ? "Nuestros servicios están abiertos a toda la comunidad. Cualquier persona, sea miembro o no, puede pedir una exoneración o una reducción del precio."
            : "Our services are open to the whole community. Anyone, member or not, can request a fee waiver or a reduced price."}{" "}
          <a href={waiverUrl} className="font-medium text-primary hover:underline">
            {es ? "Solicitar exoneración o reducción" : "Request a fee waiver or reduction"}
          </a>
        </p>
      </div>
    </div>
  );
}
