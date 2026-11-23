import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { resolveSiteUrl } from "@/lib/site-url";
import "./globals.css";

const siteUrl = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "R-Rituel — randevuyla birebir danışmanlık",
    template: "%s · R-Rituel",
  },
  description:
    "Tek kişilik danışmanlık görüşmeleri. Uygun saatleri takvimden seçin; randevu Google Takvim'e işlenir, davet e-posta ile gelir.",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "R-Rituel",
    title: "R-Rituel — randevuyla birebir danışmanlık",
    description: "Tek kişilik danışmanlık görüşmeleri, randevuyla.",
    images: [
      {
        url: "/assets/img/photo-f194674124.jpg",
        width: 1280,
        height: 853,
        alt: "Çalışma masasında açık bir defter, kalem ve gözlük",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/assets/img/photo-f194674124.jpg"],
  },
  icons: { icon: "/brand/logo-original.svg" },
};

export const viewport: Viewport = {
  themeColor: "#e2e2e2",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" data-type="service" data-radius="soft" data-motion>
      <head>
        <meta name="page-type" content="service" />
        <meta name="site-kind" content="other" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400..700&display=swap"
        />
        {/* The motion layer: hover, press and the hero's one entrance. A <link>,
            not an @import, so the checker and the browser both see the sheet. */}
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        {/* The hero's entrance, set before first paint so its words never flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('m-enter');setTimeout(function(){document.documentElement.classList.add('m-enter-done')},700)",
          }}
        />
        <script src="/assets/motion/motion.js" defer />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
