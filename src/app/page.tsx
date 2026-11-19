import type { CSSProperties } from "react";
import Link from "next/link";
import { businessConfig } from "@/config/booking";
import { Monogram } from "@/components/monogram";
import { SiteHeader } from "@/components/site-header";

const screen = (height: 1 | 2) => ({ "--h": height }) as CSSProperties;

function weekdayHours(): string {
  const window = businessConfig.hoursByWeekday[1]?.[0];
  return window ? `${window.start}–${window.end}` : "Randevuyla";
}

/**
 * Photographs. All three are stand-ins from Wikimedia Commons, licensed and
 * credited in the footer; the advisor's own pictures go in the same slots.
 *
 * `sizes` is not the drawn width: each frame crops a 3:2 photograph to a taller
 * box, so the width the source must supply is set by the box's height (1.5x
 * it). Claiming the drawn width would let the browser pick a file it then has
 * to blow up.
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
  coffee: {
    src: "/assets/img/photo-f61682567.jpg",
    alt: "Kahvenin yanında açık bir defter",
  },
} as const;

const variants = (src: string) => ({
  src,
  srcSet: `${src.replace(".jpg", "-500.jpg")} 500w, ${src.replace(".jpg", "-960.jpg")} 960w, ${src} 1280w`,
});

const STEPS = [
  {
    n: "01",
    title: "Saat seçimi",
    body: "Takvimde boş olan saatler listelenir; dolu saatler hiç görünmez.",
  },
  {
    n: "02",
    title: "Bilgileriniz",
    body: "Ad, e-posta ve konu. Telefon isteğe bağlı, görüşme öncesi ulaşmak için.",
  },
  {
    n: "03",
    title: "Davet e-postası",
    body: "Randevu takvime işlenir, davet e-posta adresinize gönderilir.",
  },
] as const;

export default function HomePage() {
  const services = businessConfig.services;

  return (
    <>
      <SiteHeader />

      <main id="icerik">
        <section className="hero hero--split" data-enter style={screen(1)} aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero-split">
              <div className="hero-copy span-6">
                <p className="hero-notice">
                  Hafta içi {weekdayHours()} · <b>Google Takvim</b> daveti
                </p>
                <h1 id="hero-h">Birebir danışmanlık, randevuyla.</h1>
                <p className="t-lead">
                  Psikoloji, yazılım, spor, günlük yaşam veya proje fikirleri — tek kişilik,
                  odaklanmış görüşmeler. Takvimde boş olan saati seçin; davet e-posta ile gelir.
                </p>
                <div className="btn-row">
                  <Link className="btn btn--primary" href="/randevu">
                    Randevu al
                    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                      <path className="m-arrow__stem" d="M1 6h8" />
                      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
                    </svg>
                  </Link>
                  <Link className="btn btn--secondary" href="/#seanslar">
                    Seansları gör
                  </Link>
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

        <section className="section" id="seanslar" style={screen(1)} aria-labelledby="seanslar-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="seanslar-h">Danışmanlık seansları</h2>
              <p>İlk görüşmeyle başlayın ya da doğrudan konunuzu seçin. Hepsi birebir, randevuyla.</p>
            </div>

            <div className="grid fill">
              <div className="span-5 service-list">
                {services.map((service) => (
                  <Link className="card service" key={service.id} href={`/randevu?service=${service.id}`}>
                    <span className="service__meta">{service.durationMinutes} dakika</span>
                    <h3>{service.name}</h3>
                    <p>{service.description ?? "Tek konuya odaklanan birebir görüşme."}</p>
                    <span className="card__end service__cta">Bu seansı seç</span>
                  </Link>
                ))}
              </div>

              <div className="frame frame--photo frame--fill span-6 start-7">
                <img
                  className="frame__img"
                  {...variants(PHOTOS.writing.src)}
                  sizes="(max-width: 1279px) 92vw, 80vw"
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

        <section className="section" id="nasil" style={screen(1)} aria-labelledby="nasil-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="nasil-h">Danışmanlık randevusu, üç adımda</h2>
              <p>Hesap açmanız gerekmiyor: ad, e-posta ve isterseniz birkaç satır konu yeter.</p>
            </div>

            <div className="grid fill">
              <ol className="steps span-5">
                {STEPS.map((step) => (
                  <li key={step.n}>
                    <p className="steps__t">
                      <span className="steps__n" aria-hidden="true">
                        {step.n}
                      </span>
                      {step.title}
                    </p>
                    <p className="steps__d">{step.body}</p>
                  </li>
                ))}
              </ol>

              <div className="frame frame--photo frame--fill span-6 start-7">
                <img
                  className="frame__img"
                  {...variants(PHOTOS.coffee.src)}
                  sizes="(max-width: 1279px) 92vw, 80vw"
                  width={1280}
                  height={853}
                  alt={PHOTOS.coffee.alt}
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

      <footer className="closing" id="iletisim" style={screen(1)}>
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2>Uygun saati seçin</h2>
              <p>
                Randevular hafta içi {weekdayHours()} arasında. Seçtiğiniz saat hemen onaylanır,
                iptal bağlantısı aynı e-postada gelir.
              </p>
            </div>
            <Link className="btn btn--primary btn--xl btn--wide" href="/randevu">
              Randevu al
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </Link>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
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
                    <Link href="/#seanslar">Seanslar</Link>
                  </li>
                  <li>
                    <Link href="/#nasil">Nasıl işler</Link>
                  </li>
                  <li>
                    <Link href="/randevu">Randevu</Link>
                  </li>
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>Seanslar</h3>
                <ul>
                  {services.map((service) => (
                    <li key={service.id}>
                      <Link href={`/randevu?service=${service.id}`}>{service.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="span-2 footer__col">
                <h3>Saatler</h3>
                <ul>
                  <li>Pazartesi–Cuma {weekdayHours()}</li>
                  <li>Cumartesi 10:00–14:00</li>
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
              <span>
                Fotoğraflar: Shixart1985 (CC BY 2.0), Kristin Hardwick (CC0), Thought Catalog (CC0)
              </span>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
