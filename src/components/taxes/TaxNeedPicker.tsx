import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BUSINESS_KINDS, PERSONAL_NEED, isBusinessForm, type BusinessForm, type TaxNeed } from "@/config/taxes";
import { cn } from "@/lib/utils";

type KindProps = {
  id: string;
  value: BusinessForm | "";
  onChange: (form: BusinessForm) => void;
  /** An LLC with one owner is declared inside the personal return. */
  onScheduleC: () => void;
  scheduleCAction: string;
};

/** «¿Qué tipo de empresa es?» → the form it files. */
export function BusinessKindSelect({ id, value, onChange, onScheduleC, scheduleCAction }: KindProps) {
  const [scheduleC, setScheduleC] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">
        ¿Qué tipo de empresa es?
      </Label>
      <Select
        value={scheduleC ? "schedule_c" : value}
        onValueChange={(v) => {
          setScheduleC(v === "schedule_c");
          if (isBusinessForm(v)) onChange(v);
        }}
      >
        <SelectTrigger id={id} className="h-auto min-h-10 text-left [&>span]:line-clamp-none" data-testid={id}>
          <SelectValue placeholder="Elija una opción" />
        </SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-2rem)]">
          {BUSINESS_KINDS.map((k) => (
            <SelectItem key={k.key} value={k.key}>
              {k.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {scheduleC && (
        <div className="rounded-lg bg-muted px-3 py-2 text-sm text-foreground" data-testid="schedule-c-note">
          <p className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            Esa LLC no presenta una declaración aparte: va en su declaración personal (Form 1040) con el Schedule C y paga la tarifa personal.
          </p>
          <Button
            type="button"
            variant="link"
            className="h-auto whitespace-normal px-0 py-1 text-left"
            onClick={() => {
              setScheduleC(false);
              onScheduleC();
            }}
            data-testid="to-schedule-c"
          >
            {scheduleCAction}
          </Button>
        </div>
      )}
    </div>
  );
}

type Props = { id: string; need: TaxNeed; onChange: (need: TaxNeed) => void; wide?: boolean };

/** Personal, business or both. The choice travels in the address and in the booking link. */
export function TaxNeedPicker({ id, need, onChange, wide }: Props) {
  // A kind chosen while the form is still unknown.
  const [pending, setPending] = useState<"business" | "both" | "">("");
  const value = need.form ? (need.both ? "both" : "business") : pending || "personal";
  const pick = (v: string) => {
    if (v === "personal") {
      setPending("");
      if (need.form) onChange(PERSONAL_NEED);
    } else if (need.form) {
      onChange({ form: need.form, both: v === "both" });
    } else {
      setPending(v as "business" | "both");
    }
  };
  return (
    <div className="space-y-3" data-testid="need-picker">
      <p id={`${id}-title`} className="font-semibold text-foreground">
        ¿Qué necesita declarar?
      </p>
      <RadioGroup value={value} onValueChange={pick} aria-labelledby={`${id}-title`} className={cn("gap-3", wide && "sm:flex sm:flex-wrap sm:gap-6")}>
        {[
          { v: "personal", t: "Mis taxes personales" },
          { v: "business", t: "Los de mi empresa" },
          { v: "both", t: "Las dos" },
        ].map((o) => (
          <label key={o.v} htmlFor={`${id}-${o.v}`} className="flex cursor-pointer items-center gap-2 text-sm">
            <RadioGroupItem id={`${id}-${o.v}`} value={o.v} data-testid={`${id}-${o.v}`} />
            {o.t}
          </label>
        ))}
      </RadioGroup>
      {value !== "personal" && (
        <div className={cn(wide && "max-w-xl")}>
          <BusinessKindSelect
            id={`${id}-kind`}
            value={need.form}
            onChange={(form) => {
              onChange({ form, both: value === "both" });
              setPending("");
            }}
            onScheduleC={() => {
              setPending("");
              onChange(PERSONAL_NEED);
            }}
            scheduleCAction="Continuar con mis taxes personales"
          />
        </div>
      )}
      {value === "both" && (
        <p className="text-sm text-muted-foreground">
          Son dos servicios. Puede hacerlos el mismo preparador o uno distinto para cada uno: en el portal quedan enlazados.
        </p>
      )}
    </div>
  );
}
