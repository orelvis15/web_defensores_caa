import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { DonationWizard } from "@/components/donation/DonationWizard";
import { ProgramasPrincipales } from "@/components/home/ProgramasPrincipales";
import { ExploraSecciones } from "@/components/home/ExploraSecciones";
import { PartnerCompanies } from "@/components/home/PartnerCompanies";
import { PremiosNominados } from "@/components/home/PremiosNominados";
import { NuestraMemoria } from "@/components/home/NuestraMemoria";
import { TaxesHomeBanner } from "@/components/taxes/TaxesHomeBanner";
import { ReportesEnVivo } from "@/components/programs/ReportesEnVivo";
import { Button } from "@/components/ui/button";
import {
  Eye,
  Users,
  BookOpen,
  ArrowRight,
  Building2,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { MEMBERS_URL } from "@/config/members";
import { useRules2027 } from "@/lib/eastern-time";
import { BookAppointmentButton } from "@/components/appointments/BookAppointmentButton";

export default function Index() {
  const { t, language } = useLanguage();
  const isSpanish = language === "ES";
  const rules2027 = useRules2027();

  return (
    <Layout>
      {/* Original Hero Section with Donation */}
      <section className="bg-gradient-to-b from-section-light to-background pt-12 pb-8 md:pt-12 md:pb-12">
        <div className="container-wide">
          <div className="flex flex-col lg:grid lg:grid-cols-2 gap-6 lg:gap-12 items-start">
            {/* Left - Text Content */}
            <div className="animate-slide-up order-1 lg:order-1">
              <span className="inline-block px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full mb-4">
                {t("hero.badge")}
              </span>

              <h1 className="heading-1 text-foreground mb-4">
                {t("hero.title")}
              </h1>

              <p
                className="text-base md:text-lg text-muted-foreground mb-4 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: t("hero.description") }}
              />
            </div>

            {/* Right - Donation Widget */}
            <div className="animate-slide-in-right lg:sticky lg:top-20 order-2 lg:order-2 lg:row-span-2">
              <DonationWizard />
            </div>

            {/* Bullet Points - Below form on mobile */}
            <div className="order-3 lg:order-3">
              <ul className="space-y-2 mb-6">
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-cta/10 flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-3.5 h-3.5 text-cta" />
                  </div>
                  <span className="text-foreground text-sm md:text-base">
                    {t("hero.bullet1")}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-cta/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Eye className="w-3.5 h-3.5 text-cta" />
                  </div>
                  <span className="text-foreground text-sm md:text-base">
                    {t("hero.bullet2")}
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-cta/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-3.5 h-3.5 text-cta" />
                  </div>
                  <span className="text-foreground text-sm md:text-base">
                    {t("hero.bullet3")}
                  </span>
                </li>
              </ul>

              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
                <BookAppointmentButton variant="cta" size="lg" />
                <Button asChild size="lg">
                  <Link to="/#programas">
                    {isSpanish ? "Ver nuestros programas" : "See our programs"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/about">
                    {t("hero.learnMore")}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Premio Defensores de la Libertad 2026 */}
      <PremiosNominados />

      {/* Los tres programas principales */}
      <ProgramasPrincipales />

      {/* Nuestra Memoria: fotos y videos de los eventos (Memoria del sistema) */}
      <NuestraMemoria />

      {/* Inscription / Join Section */}
      <section className="py-10 bg-section-alt border-y">
        <div className="container-wide">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6 max-w-4xl mx-auto text-center sm:text-left">
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-2">
                {t("join.title")}
              </h2>
              <p className="text-muted-foreground text-sm max-w-xl">
                {t(rules2027 ? "join.description2027" : "join.description")}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <Link to="/membresia">
                <Button size="lg" className="whitespace-nowrap">
                  {language === "ES" ? "Hazte miembro desde $5/mes" : "Become a member from $5/month"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <a href={`${MEMBERS_URL}/inscripcion`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                {t("join.button")}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Asistencia tributaria: directorio de preparadores */}
      <TaxesHomeBanner />

      {/* Accesos directos al resto del sitio */}
      <ExploraSecciones />

      {/* Reportes en tiempo real desde Cuba */}
      <ReportesEnVivo />

      {/* Sponsor Highlight */}
      <section className="py-10 md:py-12 bg-section-alt">
        <div className="container-wide">
          <div className="max-w-5xl mx-auto bg-card border border-primary/20 rounded-xl p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
              <div className="shrink-0">
                <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Building2 className="w-7 h-7 text-primary" />
                </div>
              </div>

              <div className="flex-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-primary/10 text-primary text-xs font-semibold rounded-full mb-2 uppercase tracking-wide">
                  {isSpanish ? "Para patrocinadores" : "For sponsors"}
                </span>
                <h2 className="text-xl md:text-2xl font-semibold text-foreground mb-1.5">
                  {isSpanish
                    ? "Conviértete en patrocinador"
                    : "Become a sponsor"}
                </h2>
                <p className="text-sm md:text-base text-muted-foreground">
                  {isSpanish
                    ? "Desde $50 USD al mes. Fortalece tu marca mientras apoyas a familias cubanas."
                    : "From $50 USD per month. Strengthen your brand while supporting Cuban families."}
                </p>
              </div>

              <Button asChild size="lg" className="shrink-0 w-full lg:w-auto">
                <Link to="/sponsors">
                  {isSpanish ? "Ver beneficios" : "See benefits"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Partner Companies */}
      <PartnerCompanies />

      {/* CTA Strip */}
      <section className="bg-primary text-primary-foreground py-16">
        <div className="container-wide text-center">
          <h2 className="heading-2 mb-4">
            {t("cta.title")}
          </h2>
          <p className="text-lg opacity-90 mb-8 max-w-2xl mx-auto">
            {t("cta.description")}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild variant="hero" size="lg">
              <Link to="/take-action">{t("cta.takeAction")}</Link>
            </Button>
            <Button asChild variant="outline-light" size="lg">
              <Link to="/get-involved">{t("cta.becomeMember")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
