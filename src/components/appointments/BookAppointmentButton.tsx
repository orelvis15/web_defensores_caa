import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, CalendarCheck, ChevronRight, HandHeart, Scale, Stethoscope } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";
import { bookingUrl, getBookingOptions, waiverUrl, type BookingKind } from "@/config/appointments";
import { useRules2027 } from "@/lib/eastern-time";
import { cn } from "@/lib/utils";

/** Public options (shared cache): whether a clinic day is published. */
function useBookingOptions() {
  return useQuery({ queryKey: ["appointments-public-options"], queryFn: getBookingOptions, staleTime: 5 * 60_000, retry: 1 });
}

type Props = Omit<ButtonProps, "onClick"> & { label?: string; onOpen?: () => void };

/**
 * «Reservar una cita»: opens a dialog with the three kinds of appointment
 * (each one goes to the members portal) and the Virtual Immigration Clinic
 * when a clinic day is published.
 */
export function BookAppointmentButton({ label, className, onOpen, ...buttonProps }: Props) {
  const { language } = useLanguage();
  const es = language === "ES";
  const rules2027 = useRules2027();
  const [open, setOpen] = useState(false);
  const { data } = useBookingOptions();

  const options: { tipo: BookingKind; icon: typeof Scale; title: string; text: string }[] = [
    {
      tipo: "consulta",
      icon: Scale,
      title: es ? "Consulta con abogado" : "Consultation with an attorney",
      text: es ? "Orientación legal de 45 minutos, presencial o en línea." : "45-minute legal guidance, in person or online.",
    },
    {
      tipo: "servicio",
      icon: Briefcase,
      title: es ? "Contratar un servicio legal" : "Hire a legal service",
      text: es ? "Elija el servicio con su precio; lo pagado en la cita se resta de los honorarios." : "Choose the service and its price; the appointment is credited to the fees.",
    },
    {
      tipo: "ayuda",
      icon: HandHeart,
      title: es ? "Ayuda social" : "Social assistance",
      text: es ? "Atención gratuita de un embajador voluntario." : "Free assistance from a volunteer ambassador.",
    },
  ];

  return (
    <>
      <Button
        {...buttonProps}
        className={cn("gap-2", className)}
        onClick={() => {
          setOpen(true);
          onOpen?.();
        }}
      >
        <CalendarCheck className="h-4 w-4" />
        {label || (es ? "Reservar una cita" : "Book an appointment")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{es ? "Reservar una cita" : "Book an appointment"}</DialogTitle>
            <DialogDescription>
              {es
                ? "Elija el tipo de cita. Continuará en el portal del cliente, donde entra con un código que le enviamos por correo."
                : "Choose the kind of appointment. You will continue in the client portal, signing in with a code we e-mail you."}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 flex flex-col gap-2">
            {options.map((o) => {
              const Icon = o.icon;
              return (
                <a
                  key={o.tipo}
                  href={bookingUrl(o.tipo)}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary hover:bg-primary/5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-foreground">{o.title}</span>
                    <span className="block text-sm text-muted-foreground">{o.text}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                </a>
              );
            })}
            {data?.clinicPublished && (
              <Link
                to="/clinica"
                onClick={() => setOpen(false)}
                className="group flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4 transition-colors hover:bg-primary/10"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Stethoscope className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-foreground">{es ? "Clínica Migratoria Virtual" : "Virtual Immigration Clinic"}</span>
                  <span className="block text-sm text-muted-foreground">
                    {data.clinicName || (es ? "Jornada publicada: vea servicios y precios." : "Clinic day published: see services and prices.")}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
              </Link>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {es ? "Reservar una cita no le hace miembro de la organización." : "Booking an appointment does not make you a member of the organization."}
            {rules2027 && (
              <>
                {" "}
                {es
                  ? "No hace falta ser miembro para recibir servicios, y cualquier persona puede"
                  : "You do not need to be a member to receive services, and anyone can"}{" "}
                <a href={waiverUrl} className="font-medium text-primary hover:underline">
                  {es ? "pedir una exoneración o reducción" : "request a fee waiver or reduction"}
                </a>
                .
              </>
            )}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
