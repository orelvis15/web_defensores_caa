import { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { membershipUrl } from "@/config/members";
import { OpenServicesNotice } from "@/components/membership/OpenServicesNotice";
import { useRules2027 } from "@/lib/eastern-time";
import { ArrowRight, CheckCircle2, FileBadge, HeartHandshake, Lock, Users, Star } from "lucide-react";

const PRESETS = [5, 10, 20, 50];
const PLUS_FROM = 10;

export default function Membership() {
  const { language } = useLanguage();
  const es = language === "ES";
  const rules2027 = useRules2027();
  const [amount, setAmount] = useState(5);
  const [custom, setCustom] = useState("");
  const value = custom ? Number(custom) : amount;
  const valid = Number.isInteger(value) && value >= 5 && value <= 1000;

  const benefits2027 = es
    ? [
        "Tienes voz y voto en la Asamblea.",
        "Participas en tu capítulo.",
        "A partir de los 3 meses pagados, tienes un descuento en los honorarios de los servicios legales: 5 % con la Membresía y 10 % con la Membresía Plus. No se aplica a las tasas del gobierno ni se suma a otras rebajas: se usa la que más te favorece.",
        "Recibes recibos mensuales y puedes cambiar el monto o cancelar cuando quieras.",
      ]
    : [
        "You have a voice and a vote in the Assembly.",
        "You take part in your chapter.",
        "After 3 paid months, you get a discount on legal service fees: 5% with Membership and 10% with Membership Plus. It does not apply to government fees and is not combined with other reductions: the one that favors you most is used.",
        "You get monthly receipts and can change the amount or cancel anytime.",
      ];

  const steps = es
    ? [
        { title: "Entra con tu cuenta", text: "Abre miembro.defensorescaa.org/membresia. Si ya tienes cuenta, usa el mismo correo." },
        { title: "Elige tu cuota", text: "Membresía, de $5 al mes, o Membresía Plus, de $10 o más." },
        { title: "Paga de forma segura", text: "El pago se hace con Stripe. Tu membresía se activa al confirmarse el pago." },
      ]
    : [
        { title: "Go in with your account", text: "Open miembro.defensorescaa.org/membresia. If you already have an account, use the same e-mail." },
        { title: "Choose your fee", text: "Membership for $5 a month, or Membership Plus for $10 or more." },
        { title: "Pay securely", text: "Payment is made with Stripe. Your membership becomes active once the payment is confirmed." },
      ];

  const benefits = rules2027 ? benefits2027 : es
    ? [
        "Sostienes la ayuda a presos políticos cubanos y a sus familias.",
        "Apoyas la orientación migratoria y la ayuda humanitaria a nuestra comunidad.",
        "Participas en capítulos, grupos de trabajo y eventos de la Fundación.",
        "Recibes recibos mensuales y puedes cambiar el monto o cancelar cuando quieras.",
      ]
    : [
        "You sustain aid to Cuban political prisoners and their families.",
        "You support immigration guidance and humanitarian aid for our community.",
        "You take part in chapters, work groups and Foundation events.",
        "You get monthly receipts and can change the amount or cancel anytime.",
      ];

  return (
    <Layout>
      <section className="bg-gradient-to-b from-primary/10 to-background py-16">
        <div className="container-wide max-w-5xl text-center">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <Users className="h-4 w-4" /> {es ? "Membresía" : "Membership"}
          </p>
          <h1 className="text-4xl font-bold text-foreground md:text-5xl">
            {es ? "Hazte miembro de Defensores del CAA" : "Become a member of Defensores del CAA"}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            {es
              ? "Con una cuota mensual desde $5 sostienes el trabajo de la Fundación por la comunidad cubana y la libertad de Cuba."
              : "With a monthly fee from $5 you sustain the Foundation's work for the Cuban community and a free Cuba."}
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="container-wide grid max-w-5xl gap-8 md:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-2"><HeartHandshake className="h-5 w-5 text-primary" /><h2 className="text-lg font-semibold">{rules2027 ? (es ? "Membresía" : "Membership") : es ? "Membresía Estándar" : "Standard Membership"}</h2></div>
              <p className="mt-1 text-3xl font-bold">$5<span className="text-base font-normal text-muted-foreground">/{es ? "mes" : "month"}</span></p>
              <p className="mt-2 text-sm text-muted-foreground">{es ? "La cuota mínima aprobada por la Junta Directiva." : "The minimum fee approved by the Board of Directors."}</p>
            </div>
            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <div className="flex items-center gap-2"><Star className="h-5 w-5 text-amber-500" /><h2 className="text-lg font-semibold">{es ? "Membresía Plus" : "Plus Membership"}</h2></div>
              <p className="mt-1 text-3xl font-bold">{rules2027 ? (
                  <>$10 <span className="text-base font-normal text-muted-foreground">{es ? "o más al mes" : "or more a month"}</span></>
                ) : (
                  <>+$5<span className="text-base font-normal text-muted-foreground">/{es ? "mes" : "month"}</span></>
                )}</p>
              <p className="mt-2 text-sm text-muted-foreground">{es ? "Eliges un monto mayor para multiplicar el impacto." : "Choose a larger amount to multiply the impact."}</p>
            </div>
            <ul className="space-y-2 pt-2">
              {benefits.map((b) => (
                <li key={b} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{b}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-lg">
            <h2 className="text-lg font-semibold">{es ? "Elige tu cuota mensual" : "Choose your monthly fee"}</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => { setAmount(p); setCustom(""); }}
                  className={`rounded-lg border px-3 py-3 text-center transition-colors ${!custom && amount === p ? "border-primary bg-primary/10 text-primary ring-1 ring-primary" : "hover:bg-muted"}`}
                >
                  <span className="block text-xl font-semibold">${p}</span>
                  <span className="block text-xs text-muted-foreground">{p >= PLUS_FROM ? "Plus" : rules2027 ? (es ? "Membresía" : "Membership") : es ? "Estándar" : "Standard"}</span>
                </button>
              ))}
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              {es ? "Otro monto:" : "Other amount:"}
              <span className="relative">
                <span className="absolute left-2 top-1/2 -translate-y-1/2">$</span>
                <input
                  type="number"
                  min={5}
                  step={1}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="25"
                  className="h-10 w-28 rounded-md border bg-background pl-6 pr-2 text-foreground"
                />
              </span>
            </label>
            {!valid && <p className="mt-2 text-xs text-destructive">{es ? "Monto entero entre $5 y $1000." : "Whole amount between $5 and $1000."}</p>}
            <a href={valid ? membershipUrl(value) : undefined} aria-disabled={!valid} className="mt-6 block">
              <Button size="lg" className="w-full" disabled={!valid}>
                {es ? `Continuar con $${valid ? value : "—"}/mes` : `Continue with $${valid ? value : "—"}/month`}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </a>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              {es ? "Pago seguro con Stripe. Cobro automático mensual; cancela cuando quieras." : "Secure payment with Stripe. Automatic monthly charge; cancel anytime."}
            </p>
          </div>
        </div>
      </section>

      {rules2027 && (
        <section className="pb-14">
          <div className="container-wide max-w-5xl space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground">{es ? "Cómo activar o reactivar tu membresía" : "How to activate or reactivate your membership"}</h2>
              <ol className="mt-4 grid gap-4 md:grid-cols-3">
                {steps.map((s, i) => (
                  <li key={s.title} className="rounded-xl border bg-card p-5 shadow-sm">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
                    <h3 className="mt-3 font-semibold">{s.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">{s.text}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-muted-foreground">
                {es
                  ? "Si tu membresía terminó, la reactivas con los mismos pasos: conservas tu cuenta, tu historial y tu capítulo, sin inscribirte de nuevo. Nunca te cobramos sin que tú la actives."
                  : "If your membership ended, you reactivate it with the same steps: you keep your account, your history and your chapter, without signing up again. We never charge you unless you activate it."}
              </p>
              <Button asChild className="mt-4">
                <a href={membershipUrl()}>
                  {es ? "Activar mi membresía" : "Activate my membership"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
            <OpenServicesNotice />
          </div>
        </section>
      )}

      <section className="pb-14">
        <div className="container-wide max-w-5xl">
          <div className="flex flex-col gap-4 rounded-2xl border bg-muted/40 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <FileBadge className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h2 className="font-semibold">{es ? "¿Necesita un certificado de membresía?" : "Need a membership certificate?"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {es
                    ? "Certificado de Membresía Activa, Certificación Histórica o Constancia de Participación, por ejemplo para un trámite de asilo, de ajuste o ante la corte de inmigración."
                    : "Certificate of Active Membership, Historical Certification or Certificate of Participation, for example for an asylum, adjustment or immigration court case."}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="shrink-0">
              <Link to="/certificados">{es ? "Ver requisitos y precios" : "See requirements and prices"}</Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
