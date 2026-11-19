import Link from "next/link";
import { Monogram } from "./monogram";

type Props = {
  /** The landing page carries the section links; inner pages don't. */
  withSections?: boolean;
};

const SECTIONS = [
  { href: "/#seanslar", label: "Seanslar" },
  { href: "/#nasil", label: "Nasıl işler" },
  { href: "/#iletisim", label: "İletişim" },
] as const;

/**
 * The one header on every page: the kit's own nav (fixed, `--nav` tall, already
 * paid for out of the hero's height). Its `.wrap` is the page's, so the logo
 * starts on the left line and the button ends on the right one — which is why
 * the button is never omitted: an empty right side leaves the bar ending at the
 * logo instead of on the container's right line.
 */
export function SiteHeader({ withSections = true }: Props) {
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#icerik">
          İçeriğe geç
        </a>

        <Link className="nav__logo" href="/">
          <Monogram />
          R-Rituel
        </Link>

        {withSections ? (
          <nav className="nav__links" aria-label="Ana menü">
            {SECTIONS.map((item) => (
              <div className="nav__item" key={item.href}>
                <Link className="nav__link" href={item.href}>
                  {item.label}
                </Link>
              </div>
            ))}
          </nav>
        ) : null}

        <div className="nav__actions">
          <Link className="btn btn--primary" href="/randevu">
            Randevu al
          </Link>
        </div>
      </div>
    </header>
  );
}
