import { HandHeart, Info } from "lucide-react";
import { DIRECTORY_NOTICE, freeHelpUrl } from "@/config/taxes";
import { cn } from "@/lib/utils";

/** Visible notice of the directory (§3) with the link to free help (social case, §8). */
export function TaxNotice({ notice = DIRECTORY_NOTICE, className }: { notice?: string; className?: string }) {
  return (
    <div
      role="note"
      className={cn("flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between", className)}
    >
      <p className="flex items-start gap-2 text-sm font-medium text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span data-testid="tax-notice">{notice}</span>
      </p>
      <FreeHelpLink className="shrink-0" />
    </div>
  );
}

export function FreeHelpLink({ className }: { className?: string }) {
  return (
    <a
      href={freeHelpUrl}
      className={cn("inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline", className)}
    >
      <HandHeart className="h-4 w-4" />
      ¿Necesita ayuda gratuita?
    </a>
  );
}
