import Link from "next/link";
import type { ReactNode } from "react";
import type { Product } from "@/data/catalog";
import { WishlistButton } from "@/components/account/forms";
import { CompareButton } from "@/components/compare-controls";

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const props = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, ReactNode> = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.25 4.25"/></>,
    cart: <><path d="M3 4h2l1.7 10.2a2 2 0 0 0 2 1.7h8.8a2 2 0 0 0 1.95-1.55L21 7H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
    user: <><circle cx="12" cy="8" r="3.5"/><path d="M4.8 20c.7-3.2 3.3-5 7.2-5s6.5 1.8 7.2 5"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    bolt: <path d="m13 2-8 12h6l-1 8 9-13h-6l0-7Z"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    truck: <><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="1.8"/></>,
    shield: <path d="M12 3 20 6v5c0 5.2-3.4 8.6-8 10-4.6-1.4-8-4.8-8-10V6l8-3Z"/>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    phone: <path d="M8 3h3l1.5 4-2 1.4a15 15 0 0 0 5 5l1.4-2 4 1.5v3c0 1.1-.9 2-2 2C10.2 17.9 6.1 13.8 6.1 5.1c0-1.1.8-2 1.9-2.1Z"/>,
    heart: <path d="M20.8 8.6c0 5.2-8.8 10.5-8.8 10.5S3.2 13.8 3.2 8.6A4.4 4.4 0 0 1 12 8a4.4 4.4 0 0 1 8.8.6Z"/>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    minus: <path d="M5 12h14"/>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    filter: <path d="M4 6h16M7 12h10m-7 6h4"/>,
    whatsapp: <path d="M17.5 14.4l-2-1c-.3-.1-.5-.1-.7.2l-.9 1.1c-.2.2-.3.2-.6.1a8 8 0 0 1-4-3.5c-.2-.3 0-.5.1-.7l.6-.7c.1-.2.2-.4.1-.6l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4A3.6 3.6 0 0 0 6 9.8a6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.6 5c.8.3 1.4.5 1.9.6.8.2 1.5.2 2.1.1.6-.1 2-.8 2.3-1.6s.3-1.5.2-1.6-.3-.2-.6-.3Z"/>,
    star: <path d="m12 2 3.1 6.3L22 9.2l-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1L12 2Z"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></>,
  };
  return <svg {...props} aria-hidden="true">{paths[name] || paths.bolt}</svg>;
}

export function Logo() {
  return <Link href="/" className="logo" aria-label="BatteryBooking home">
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="#081b33"/>
      <path d="M10 8v2M22 8v2" stroke="#9fc7ff" strokeWidth="2" strokeLinecap="round"/>
      <rect x="7" y="9.5" width="18" height="14" rx="3.3" fill="none" stroke="#fff" strokeWidth="2"/>
      <path d="m17.1 11.6-4.4 6.2h3.55l-1.1 3.7 4.55-6.35h-3.62l1.02-3.55Z" fill="#4da3ff"/>
    </svg>
    <span className="brand-wordmark"><span className="brand-core">Battery</span><span className="brand-accent">Booking</span></span>
  </Link>;
}

export function BatteryVisual({ tone = "olive", compact = false }: { tone?: string; compact?: boolean }) {
  return <div className={`classic-battery ${tone} ${compact ? "compact" : ""}`} aria-label="Battery illustration">
    <i className="battery-top battery-top-left"/><i className="battery-top battery-top-right"/><span className="battery-grip"/>
    <div className="classic-battery-face"><b>BATTERY<br/><em>BOOKING</em></b><span><Icon name="bolt" size={18}/> 12V</span><div className="charge-lines"><i/><i/><i/></div></div>
  </div>;
}

export function Eyebrow({ children }: { children: ReactNode }) { return <span className="eyebrow"><i/>{children}</span>; }

export function SectionTitle({ eyebrow, title, link }: { eyebrow: string; title: string; link?: string }) { return <div className="section-title"><div><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2></div>{link && <Link href={link} className="text-link">View all <Icon name="arrow" size={16}/></Link>}</div>; }

export function InfoCard({ icon, title, text }: { icon: string; title: string; text: string }) { return <article><span><Icon name={icon}/></span><h3>{title}</h3><p>{text}</p></article>; }

export function ProductCard({ product, saved = false, comparing = false }: { product: Product; saved?: boolean; comparing?: boolean }) {
  const soldOut = product.stock <= 0;
  return <article className="battery-product" style={{ position: "relative" }}>
    <div className={`battery-product-art ${product.tone}${product.image ? " has-photo" : ""}`} style={{ position: "relative", zIndex: 2 }}>
      {product.tag && <span>{product.tag}</span>}
      <WishlistButton slug={product.slug} saved={saved}/>
      {/* A real photo replaces the illustration, never sits on top of it. */}
      {product.image
        ? <img className="product-photo" src={product.image} alt={product.imageAlt} loading="lazy"/>
        : <BatteryVisual tone={product.tone} compact/>}
      {soldOut && <em className="stock-flag stock-out">Sold out</em>}
      {!soldOut && product.stockLabel === "Low stock" && <em className="stock-flag stock-low">Low stock</em>}
    </div>
    <div className="battery-product-copy">
      <small>{product.category}</small>
      <h3>{product.name}</h3>
      <p>{product.spec}<i/> {product.feature}</p>
      <div><strong>{product.price}</strong><del>{product.oldPrice}</del><b>{product.discount}</b></div>
      {/* Indian battery retail quotes both figures side by side. */}
      {product.coreCharge > 0 && (
        <ul className="exchange-prices">
          <li><span>With old battery</span><b>{product.price}</b></li>
          <li><span>Without old battery</span><b>{product.priceWithoutExchange}</b></li>
        </ul>
      )}
      <Link href={`/products/${product.slug}`} style={{ position: "absolute", inset: 0, zIndex: 1 }} aria-label={`View ${product.name} details`}/>
      <div style={{ position: "relative", zIndex: 2 }}><CompareButton slug={product.slug} active={comparing}/></div>
    </div>
  </article>;
}

export function Breadcrumb({ items }: { items: string[] }) { return <div className="breadcrumb"><Link href="/">Home</Link>{items.map(item => <span key={item}><i>/</i>{item}</span>)}</div>; }
