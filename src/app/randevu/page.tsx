import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { businessConfig } from "@/config/booking";
import { SiteHeader } from "@/components/site-header";
import { calendarDateInZone } from "@/lib/slots";
import { BookingFlow } from "./booking-flow";

export const metadata: Metadata = {
  title: "Randevu al",
  description:
    "Sorununuzu yazın, takvimden uygun saati seçin ve randevunuzu onaylayın. Davet e-posta ile gelir.",
};

const screen = (height: 1 | 2) => ({ "--h": height }) as CSSProperties;

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const fallback = businessConfig.services[0]?.id ?? "";
  const initialServiceId = businessConfig.services.some((candidate) => candidate.id === service)
    ? (service as string)
    : fallback;

  return (
    <>
      <SiteHeader withSections={false} />
      <main id="icerik" className="app-shell">
        <section className="section" style={screen(1)} aria-labelledby="randevu-h">
          <div className="wrap">
            <h1 className="app-title" id="randevu-h">
              Randevu al
            </h1>
            <p className="t-lead">
              Sorununuzu birkaç cümleyle yazın, takvimden uygun saati seçin. Onay daveti aynı gün
              e-postanıza gelir.
            </p>

            <BookingFlow
              services={businessConfig.services}
              initialServiceId={initialServiceId}
              timezone={businessConfig.timezone}
              today={calendarDateInZone(new Date(), businessConfig.timezone)}
              horizonDays={Math.min(businessConfig.horizonDays, 21)}
            />
          </div>
        </section>
      </main>
    </>
  );
}
