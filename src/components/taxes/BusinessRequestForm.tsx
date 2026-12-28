import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, SearchX, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MembersApiError } from "@/config/members";
import { sendBusinessRequest, stateName, type BusinessForm, type StateOption } from "@/config/taxes";
import { StatePicker } from "./StatePicker";

type Props = { form: BusinessForm; states: string[]; stateOptions?: StateOption[]; both: boolean };

/** No preparer takes that form in those states: reception finds one (§6.5). */
export function BusinessRequestForm({ form, states, stateOptions, both }: Props) {
  const [f, setF] = useState({ name: "", email: "", phone: "", note: "", consent: false, website: "" });
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const wanted = states.length ? states : picked;
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!wanted.length) return setError("Elija el estado de la empresa.");
    if (!f.consent) return setError("Acepte que recepción le escriba o le llame.");
    setError("");
    setBusy(true);
    try {
      await sendBusinessRequest({ ...f, form, states: wanted });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof MembersApiError && err.status < 500 && err.status !== 404
          ? err.message
          : "No pudimos enviar la solicitud. Inténtelo de nuevo en unos minutos.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center shadow-sm" role="status" data-testid="request-sent">
        <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
        <p className="mt-3 font-semibold text-foreground">Recibimos su solicitud.</p>
        <p className="mt-1 text-sm text-muted-foreground">Recepción buscará un preparador para el Form {form} y se comunicará con usted.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4 rounded-2xl border bg-card p-5 shadow-sm md:p-8" data-testid="business-request">
      <div>
        <SearchX className="h-9 w-9 text-primary/60" />
        <h2 className="mt-3 text-xl font-bold text-foreground">
          Ningún preparador del directorio hace el Form {form}
          {states.length ? ` en ${states.map((s) => stateName(s, stateOptions)).join(", ")}` : ""} en este momento
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Déjenos sus datos y la recepción le buscará uno.
          {both ? " Su declaración personal puede reservarla ahora: elija «Mis taxes personales»." : ""} No escriba números de Social, ITIN ni EIN.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="br-name" label="Nombre completo" value={f.name} onChange={(v) => set("name", v)} required autoComplete="name" maxLength={160} />
        <Field id="br-email" label="Correo electrónico" type="email" value={f.email} onChange={(v) => set("email", v)} required autoComplete="email" maxLength={200} />
        <Field id="br-phone" label="Teléfono (opcional)" type="tel" value={f.phone} onChange={(v) => set("phone", v)} autoComplete="tel" maxLength={40} />
      </div>
      {!states.length && (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Estado de la empresa</p>
          <StatePicker id="br-states" value={picked} onChange={setPicked} states={stateOptions} listClassName="max-h-44" />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="br-note">Comentario (opcional)</Label>
        <Textarea id="br-note" value={f.note} onChange={(e) => set("note", e.target.value)} maxLength={1000} rows={3} />
      </div>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="br-website">No llene este campo</label>
        <input id="br-website" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set("website", e.target.value)} />
      </div>
      <label htmlFor="br-consent" className="flex cursor-pointer items-start gap-3 text-sm">
        <Checkbox id="br-consent" checked={f.consent} onCheckedChange={(v) => set("consent", v === true)} className="mt-0.5" />
        <span>Acepto que la recepción de la ONG use estos datos para buscarme un preparador y me escriba o me llame.</span>
      </label>
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
        {busy ? <Loader2 className="animate-spin" /> : <Send />}
        Enviar a recepción
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  ...rest
}: { id: string; label: string; value: string; onChange: (v: string) => void } & Omit<React.ComponentProps<"input">, "onChange" | "value" | "id">) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </div>
  );
}
