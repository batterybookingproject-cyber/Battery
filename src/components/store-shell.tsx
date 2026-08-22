import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Logo } from "@/components/ui";
import { SiteHeader } from "@/components/chrome/header";
import { CookieConsent, NewsletterForm } from "@/components/chrome/consent";
import { getMenuData } from "@/lib/catalog/suggest";
import { getCart } from "@/lib/cart/queries";
import { getCompareSlugs } from "@/lib/catalog/compare";

/**
 * Storefront chrome (documentation section 6.5).
 *
 * A server component: the cart summary and menu are read here and handed to
 * the interactive header as props, so `children` stays a server component
 * tree rather than being pulled into the client bundle.
 */
export async function StoreShell({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  if (admin) return <div className="admin-shell">{children}</div>;

  const [menu, cart, comparing] = await Promise.all([getMenuData(), getCart(), getCompareSlugs()]);

  return <div className="battery-store">
    <div className="announcement">
      <span><Icon name="bolt" size={13}/> Bengaluru&apos;s battery replacement desk</span>
      <span className="announce-right">Genuine batteries · Free installation · Old battery exchange</span>
    </div>

    <SiteHeader
      menu={menu}
      compareCount={comparing.length}
      cart={{
        count: cart.itemCount,
        total: cart.display.total,
        lines: cart.lines.map(l => ({
          variantId: l.variantId, title: l.title,
          quantity: l.quantity, lineTotal: l.lineTotal, tone: l.tone,
          image: l.image,
        })),
      }}
    />

    {children}
    <Footer/>
    <CookieConsent/>
  </div>;
}

export function Footer() {
  return <footer>
    <div className="footer-top">
      <div className="footer-brand">
        <Logo/>
        <p>Genuine battery power, delivered with confidence across Bengaluru.</p>
        <span><Icon name="phone" size={15}/> Need help? <b>080 6100 4100</b></span>
      </div>
      <div>
        <h4>Shop</h4>
        <Link href="/collections/car-batteries">Car batteries</Link>
        <Link href="/collections/inverter-batteries">Inverter batteries</Link>
        <Link href="/collections/two-wheeler-batteries">Two-wheeler</Link>
        <Link href="/collections/solar-batteries">Solar batteries</Link>
      </div>
      <div>
        <h4>Support</h4>
        <Link href="/battery-finder">Battery finder</Link>
        <Link href="/track-order">Track order</Link>
        <Link href="/warranty">Warranty</Link>
        <Link href="/faq">FAQs</Link>
      </div>
      <div className="footer-news">
        <h4>Stay charged</h4>
        <p>Care tips and offers, straight to your inbox.</p>
        <NewsletterForm/>
      </div>
    </div>
    <div className="footer-bottom">
      <span>© 2026 BatteryBooking Batteries Pvt. Ltd.</span>
      <div>
        <Link href="/privacy-policy">Privacy</Link>
        <Link href="/terms-conditions">Terms</Link>
        <Link href="/shipping-returns">Shipping &amp; returns</Link>
      </div>
      <span>Made for Bengaluru <i>●</i></span>
    </div>
  </footer>;
}
