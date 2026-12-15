import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { US_STATES, type StateOption } from "@/config/taxes";
import { cn } from "@/lib/utils";

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

type Props = {
  value: string[];
  onChange: (states: string[]) => void;
  states?: StateOption[];
  id?: string;
  /** Height of the scrolling list. */
  listClassName?: string;
};

/** Multi-select of US states: chosen ones as removable chips, a search box and a checkbox list. */
export function StatePicker({ value, onChange, states = US_STATES, id = "states", listClassName }: Props) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const f = fold(q.trim());
    if (!f) return states;
    return states.filter((s) => fold(s.name).includes(f) || s.code.toLowerCase() === f);
  }, [q, states]);
  const toggle = (code: string, on: boolean) =>
    onChange(on ? [...new Set([...value, code])].sort() : value.filter((c) => c !== code));
  const nameOf = (code: string) => states.find((s) => s.code === code)?.name || code;

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Estados elegidos">
          {value.map((code) => (
            <li key={code}>
              <button
                type="button"
                onClick={() => toggle(code, false)}
                className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary hover:bg-primary/15"
                aria-label={`Quitar ${nameOf(code)}`}
              >
                {nameOf(code)}
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={`${id}-search`}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar un estado…"
          className="pl-9"
          aria-label="Buscar un estado"
        />
      </div>
      <div className={cn("max-h-56 overflow-y-auto rounded-lg border bg-background p-2", listClassName)}>
        {shown.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">No hay estados con ese nombre.</p>
        ) : (
          <div className="grid gap-x-3 sm:grid-cols-2">
            {shown.map((s) => {
              const checked = value.includes(s.code);
              const cid = `${id}-${s.code}`;
              return (
                <label
                  key={s.code}
                  htmlFor={cid}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted",
                    checked && "font-medium text-primary",
                  )}
                >
                  <Checkbox id={cid} checked={checked} onCheckedChange={(v) => toggle(s.code, v === true)} />
                  {s.name}
                </label>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
