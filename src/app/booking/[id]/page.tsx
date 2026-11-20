import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { businessConfig, findService } from "@/config/booking";
import { getBooking } from "@/lib/booking";
import { isDemoRequest, resolveBookingDeps } from "@/lib/server/resolve";
import { CancelForm } from "./cancel-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Randevunuz",
  robots: { index: false, follow: false },
};

const screen = (height: 1 | 2) => ({ "--h": height }) as CSSProperties;

const PROBLEM_COPY = {
  not_found: "Bu randevu bulunamadı. Bağlantı eksik ya da randevu silinmiş olabilir.",
  unauthorised: "Bu bağlantı geçerli değil. E-postanızdaki bağlantıyı açın.",
  already_cancelled: "Bu randevu iptal edilmiş.",
} as const;

export default async function ManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token = "" } = await searchParams;

  const view = await load(id, token);

  return (
    <>
      <SiteHeader withSections={false} />
      <main id="icerik" className="app-shell">
        <section className="section" style={screen(1)} aria-labelledby="randevu-h">
          <div className="wrap">{view}</div>
        </section>
      </main>
    </>
  );
}

async function load(id: string, token: string) {
  const heading = (
    <h1 className="app-title" id="randevu-h">
      Randevunuz
    </h1>
  );

  if (!token) {
    return (
      <>
        {heading}
        <p className="notice">
          <strong>Bağlantı eksik.</strong>
          {PROBLEM_COPY.unauthorised}
        </p>
      </>
    );
  }

  let result;
  try {
    result = await getBooking(resolveBookingDeps(), { id, token });
  } catch {
    return (
      <>
        {heading}
        <p className="notice">
          <strong>Randevu sistemi bağlı değil.</strong>
          Google erişimi henüz yapılandırılmadı; yönetici .env.local içindeki değerleri doldurmalı.
        </p>
      </>
    );
  }

  if (!result.ok) {
    const copy =
      result.error.code === "not_found" || result.error.code === "unauthorised"
        ? PROBLEM_COPY[result.error.code]
        : "Randevu şu anda görüntülenemiyor. Biraz sonra tekrar deneyin.";
    return (
      <>
        {heading}
        <p className="notice">{copy}</p>
        <Link className="btn btn--secondary" href="/randevu">
          Yeni randevu al
        </Link>
      </>
    );
  }

  const booking = result.value;
  const service = findService(businessConfig, booking.service);
  const format = new Intl.DateTimeFormat("tr-TR", {
    timeZone: booking.timezone || businessConfig.timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
  const cancelled = booking.status === "cancelled";

  return (
    <>
      {heading}
      {isDemoRequest() ? (
        <p className="notice">
          <strong>Örnek kayıt.</strong>
          Google bağlantısı kurulmadığı için bu randevu yalnızca bu sunucunun belleğinde;
          takvime ya da tabloya yazılmadı.
        </p>
      ) : null}
      <dl className="summary">
        <div>
          <dt>Seans</dt>
          <dd>{service?.name ?? booking.service}</dd>
        </div>
        <div>
          <dt>Tarih</dt>
          <dd>{format.format(new Date(booking.startsAt))}</dd>
        </div>
        <div>
          <dt>Durum</dt>
          <dd>{cancelled ? "İptal edildi" : booking.status === "moved" ? "Taşındı" : "Onaylandı"}</dd>
        </div>
        <div>
          <dt>Ad</dt>
          <dd>{booking.name}</dd>
        </div>
        <div>
          <dt>E-posta</dt>
          <dd>{booking.email}</dd>
        </div>
      </dl>

      {cancelled ? (
        <>
          <p className="notice">Bu randevu iptal edildi. Yeni bir saat seçebilirsiniz.</p>
          <div className="btn-row">
            <Link className="btn btn--primary" href="/randevu">
              Yeni randevu al
            </Link>
          </div>
        </>
      ) : (
        <CancelForm id={booking.id} token={booking.cancelToken} />
      )}
    </>
  );
}
