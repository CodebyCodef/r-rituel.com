import type { CSSProperties } from "react";
import Link from "next/link";
import { businessConfig } from "@/config/booking";
import { Monogram } from "@/components/monogram";
import { SiteHeader } from "@/components/site-header";
import { calendarDateInZone } from "@/lib/slots";
import { BookingFlow } from "./randevu/booking-flow";

const screen = (height: 1 | 2) => ({ "--h": height }) as CSSProperties;

function weekdayHours(): string {
  const window = businessConfig.hoursByWeekday[1]?.[0];
  return window ? `${window.start}–${window.end}` : "Randevuyla";
}

/**
 * Photographs. Stand-ins from Wikimedia Commons, licensed and credited in the
 * footer; the advisor's own pictures go in the same slots.
 *
 * `sizes` is not the drawn width: each frame crops a 3:2 photograph to a taller
 * box, so the width the source must supply is set by the box's height (1.5x it).
 */
const PHOTOS = {
  desk: {
    src: "/assets/img/photo-f194674124.jpg",
    alt: "Çalışma masasında açık bir defter, kalem ve gözlük",
  },
  writing: {
    src: "/assets/img/photo-f194440257.jpg",
    alt: "Deftere not yazan birinin elleri",
  },
  office: {
    src: "/assets/img/photo-f114288455.jpg",
    alt: "Pencereli sakin bir çalışma odasında masa ve sandalye",
  },
} as const;

const variants = (src: string) => ({
  src,
  srcSet: `${src.replace(".jpg", "-500.jpg")} 500w, ${src.replace(".jpg", "-960.jpg")} 960w, ${src} 1280w`,
});

export default function HomePage() {
  const today = calendarDateInZone(new Date(), businessConfig.timezone);

  return (
    <>
      <SiteHeader />

      <main id="icerik">
        <section className="hero hero--split" data-enter style={screen(1)} aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero-split">
              <div className="hero-copy span-6">
                <p className="hero-notice">Hafta içi {weekdayHours()} · 30 ve 60 dakikalık görüşmeler</p>
                <h1 id="hero-h">R-Rituel birebir danışmanlık randevusu</h1>
                <p className="t-lead">
                  Psikoloji, yazılım, spor, günlük yaşam ya da bir proje fikri. Tek kişilik,
                  odaklanmış bir görüşme: sorununuzu birkaç cümleyle yazın, uygun saati takvimden
                  seçin.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="#randevu">
                    Sorununuzu yazın
                    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                      <path className="m-arrow__stem" d="M1 6h8" />
                      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                    </svg>
                  </a>
                </div>
                <dl className="hero-facts">
                  <div>
                    <dt>Tanışma</dt>
                    <dd>30 dakika</dd>
                  </div>
                  <div>
                    <dt>Seans</dt>
                    <dd>60 dakika</dd>
                  </div>
                  <div>
                    <dt>Hafta içi</dt>
                    <dd>{weekdayHours()}</dd>
                  </div>
                </dl>
              </div>

              <div className="hero-visual frame frame--photo span-6 start-7">
                <img
                  className="frame__img"
                  {...variants(PHOTOS.desk.src)}
                  sizes="(max-width: 639px) 160vw, (max-width: 1023px) 100vw, 80vw"
                  width={1280}
                  height={853}
                  alt={PHOTOS.desk.alt}
                  fetchPriority="high"
                  decoding="async"
                  data-source="stand-in"
                  data-subject="stand-in"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="randevu" aria-labelledby="randevu-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="randevu-h">Sorununuzu yazın, saati siz seçin</h2>
              <p>
                Tek ekran: birkaç cümle, ad ve e-posta. Boş saatler canlı takvimden gelir, dolu
                saatler hiç görünmez.
              </p>
            </div>

            <div className="grid">
              <div className="span-6">
                <BookingFlow
                  services={businessConfig.services}
                  initialServiceId={businessConfig.services[0]?.id ?? ""}
                  timezone={businessConfig.timezone}
                  today={today}
                  horizonDays={7}
                />
              </div>

              <div className="frame frame--photo span-6 start-7">
                <img
                  className="frame__img"
                  {...variants(PHOTOS.writing.src)}
                  sizes="(max-width: 639px) 200vw, 100vw"
                  width={1280}
                  height={853}
                  alt={PHOTOS.writing.alt}
                  loading="lazy"
                  decoding="async"
                  data-source="stand-in"
                  data-subject="stand-in"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer closing" id="iletisim" style={screen(1)}>
        <div className="wrap">
          <div className="closing__cta close--photo">
            <div className="section-head--split">
              <div>
                <h2>Uygun saati seçin</h2>
                <p className="t-lead">
                  Randevular hafta içi {weekdayHours()} arasında. Seçtiğiniz saat hemen onaylanır,
                  iptal bağlantısı aynı e-postada gelir.
                </p>
              </div>
              <a className="btn btn--primary" href="#randevu">
                Sorununuzu yazın
                <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                  <path className="m-arrow__stem" d="M1 6h8" />
                  <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                </svg>
              </a>
            </div>

            <div className="close__media">
              <img
                {...variants(PHOTOS.office.src)}
                sizes="(max-width: 639px) 340vw, 100vw"
                width={1280}
                height={640}
                alt={PHOTOS.office.alt}
                loading="lazy"
                decoding="async"
                data-source="stand-in"
                data-subject="stand-in"
              />
            </div>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                <span className="footer__mark">
                  <Monogram className="footer__mark-svg" />
                  R-Rituel
                </span>
                <p className="footer__lede">Randevuyla birebir danışmanlık.</p>
              </div>

              <div className="span-2 footer__col">
                <h3>Sayfa</h3>
                <ul>
                  <li>
                    <a href="#randevu">Randevu formu</a>
                  </li>
                  <li>
                    <Link href="/randevu">Randevu sayfası</Link>
                  </li>
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>Saatler</h3>
                <ul>
                  <li>Pzt–Cum {weekdayHours()}</li>
                  <li>Cmt 10:00–14:00</li>
                  <li>Pazar kapalı</li>
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>Yer</h3>
                <ul>
                  <li>İstanbul</li>
                  <li>{businessConfig.timezone}</li>
                  <li>Görüşmeler çevrimiçi</li>
                </ul>
              </div>
            </div>

            <p className="footer__legal">
              <span>© 2026 R-Rituel</span>
              <span>Fotoğraflar: Shixart1985 (CC BY 2.0) · NPS Photo (kamu malı)</span>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
