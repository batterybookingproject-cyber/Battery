import Link from "next/link";
import { Icon, Eyebrow, BatteryVisual } from "@/components/ui";
import { primaryImage, type ImageRow } from "@/lib/catalog/mappers";
import {
  AddressForm, AddressControls, WarrantyForm, ReturnForm, RemoveFromWishlist,
} from "./forms";
import { reorder } from "@/lib/account/actions";
import type {
  MyOrder, MyOrderDetail, MyAddress, WishlistEntry, MyWarranty, MyReview, RegisterableItem,
} from "@/lib/account/queries";

const money = (value: number) =>
  value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—";


/**
 * The photo for one order line.
 *
 * Order items keep their own title, SKU and price so history survives a
 * catalogue change, but they hold no image — it is joined through the product,
 * which may since have been deleted. Falls back to the illustration, so an
 * order placed before photos existed still looks right.
 */
function OrderThumb({ className, images, alt }: {
  className: string;
  images?: ImageRow[] | null;
  alt: string;
}) {
  const photo = primaryImage(images ?? undefined);
  return (
    <div className={photo ? `${className} has-photo` : className}>
      {photo
        ? <img className="product-photo" src={photo.url} alt={alt} loading="lazy"/>
        : <BatteryVisual compact/>}
    </div>
  );
}

export function Empty({ title, hint, cta }: { title: string; hint: string; cta?: { label: string; href: string } }) {
  return (
    <div className="account-empty">
      <span>⌁</span>
      <h2>{title}</h2>
      <p>{hint}</p>
      {cta && <Link className="button button-dark" href={cta.href}>{cta.label} <Icon name="arrow"/></Link>}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function OrderList({ orders }: { orders: MyOrder[] }) {
  if (orders.length === 0) {
    return <Empty title="No orders yet" hint="Once you order a battery it will appear here with its delivery status."
      cta={{ label: "Find your battery", href: "/battery-finder" }}/>;
  }

  return (
    <div className="order-list">
      {orders.map(order => (
        <Link className="account-order" href={`/account/orders/${order.order_number}`} key={order.id}>
          <OrderThumb
            className="order-thumb"
            images={order.order_items[0]?.products?.product_images}
            alt={order.order_items[0]?.title ?? "Order"}
          />
          <div>
            <span>{order.order_number} · {longDate(order.placed_at ?? order.created_at)}</span>
            <b>{order.order_items[0]?.title ?? "Order"}</b>
            {order.order_items.length > 1 && <p>+{order.order_items.length - 1} more</p>}
          </div>
          <div className="status-cell">
            <b>{money(order.grand_total)}</b>
            <span className={order.status === "delivered" ? "status-success" : ""}>{order.status}</span>
          </div>
          <Icon name="chevron" size={16}/>
        </Link>
      ))}
    </div>
  );
}

export function OrderDetail({ order }: { order: MyOrderDetail }) {
  const registered = new Set(order.warranty_registrations.map(w => w.order_item_id));
  const history = order.order_status_history.slice().sort((a, b) => a.changed_at.localeCompare(b.changed_at));
  const address = order.shipping_address ?? {};

  return <>
    <div className="order-detail-head">
      <div>
        <span>{longDate(order.placed_at ?? order.created_at)}</span>
        <b>{order.status}</b> · {order.payment_status}
      </div>
      <form action={reorder}>
        <input type="hidden" name="orderId" value={order.id}/>
        <button className="button button-light">Reorder</button>
      </form>
    </div>

    <div className="account-panel">
      <h2>Items</h2>
      {order.order_items.map(item => (
        <div className="cart-item" key={item.id}>
          <OrderThumb
            className="cart-image olive"
            images={item.products?.product_images}
            alt={item.title}
          />
          <div>
            <small>{item.sku}</small>
            <h3>{item.title}</h3>
            <p>
              {item.quantity} × {money(item.unit_price)}
              {item.warranty_months > 0 && ` · ${item.warranty_months} months warranty`}
              {registered.has(item.id) && " · warranty registered"}
            </p>
          </div>
          <strong>{money(item.line_total)}</strong>
        </div>
      ))}

      <div className="order-totals">
        <div><span>Subtotal</span><b>{money(order.subtotal)}</b></div>
        {order.discount_total > 0 && (
          <div><span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</span><b>− {money(order.discount_total)}</b></div>
        )}
        <div><span>Delivery</span><b>{order.shipping_total > 0 ? money(order.shipping_total) : "Free"}</b></div>
        <div><span>Old battery exchange</span><b>{order.exchange_old_battery ? "Yes" : "No"}</b></div>
        <div className="total-line"><span>Total</span><strong>{money(order.grand_total)}</strong></div>
        <small>Inclusive of GST ({money(order.tax_total)})</small>
      </div>
    </div>

    <div className="account-panel">
      <h2>Progress</h2>
      <ol className="status-timeline">
        {history.map((entry, i) => (
          <li key={i} className={i === history.length - 1 ? "current" : ""}>
            <b>{entry.to_status}</b><span>{longDate(entry.changed_at)}</span>
          </li>
        ))}
      </ol>
      {order.shipments.length > 0 && (
        <p className="admin-hint">
          {order.shipments.map((s, i) => (
            <span key={i}>
              {s.courier_name}{s.awb_number ? ` · ${s.awb_number}` : ""}
              {s.tracking_url && <> · <a href={s.tracking_url} target="_blank" rel="noreferrer">Track</a></>}
            </span>
          ))}
        </p>
      )}
    </div>

    <div className="account-panel">
      <h2>Delivered to</h2>
      <p className="admin-hint">{address.name}<br/>{address.line1}<br/>{address.city} {address.pincode}</p>
    </div>

    <div className="account-panel">
      <h2>Something wrong?</h2>
      {order.returns.length > 0 ? (
        <p className="admin-hint">
          Return request raised — status <b>{order.returns[0].status}</b>.<br/>
          <small>{order.returns[0].reason}</small>
        </p>
      ) : (
        <ReturnForm orderId={order.id} items={order.order_items.map(i => ({ id: i.id, title: i.title }))}/>
      )}
    </div>
  </>;
}

export function AddressBook({ addresses }: { addresses: MyAddress[] }) {
  return <>
    {addresses.length === 0
      ? <Empty title="No saved addresses" hint="Save an address to make checkout quicker next time."/>
      : (
        <div className="address-list">
          {addresses.map(a => (
            <div className="address-card" key={a.id}>
              <div>
                <b>{a.name}{a.is_default && <em className="default-flag">Default {a.type}</em>}</b>
                <p>{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br/>{a.city}, {a.state} {a.pincode}<br/>{a.phone}</p>
              </div>
              <AddressControls id={a.id} type={a.type} isDefault={a.is_default}/>
            </div>
          ))}
        </div>
      )}
    <div className="address-add"><AddressForm/></div>
  </>;
}

export function Wishlist({ entries }: { entries: WishlistEntry[] }) {
  if (entries.length === 0) {
    return <Empty title="Nothing saved yet" hint="Tap the heart on any battery to keep it here for later."
      cta={{ label: "Browse batteries", href: "/products" }}/>;
  }

  return (
    <div className="order-list">
      {entries.flatMap(entry => {
        const p = entry.products;
        if (!p) return [];
        const stock = p.product_variants.reduce((n, v) => n + v.stock_quantity, 0);
        return [(
          <div className="account-order" key={entry.id}>
            <div className="order-thumb"><BatteryVisual tone={p.tone} compact/></div>
            <div>
              <span>{stock > 0 ? "In stock" : "Sold out"}</span>
              <b>{p.title}</b>
              <RemoveFromWishlist slug={p.slug}/>
            </div>
            <div className="status-cell">
              <b>{money(p.price)}</b>
              {p.core_charge > 0 && <span>{money(p.price + p.core_charge)} without exchange</span>}
            </div>
            <Link href={`/products/${p.slug}`} aria-label={`View ${p.title}`}><Icon name="chevron" size={16}/></Link>
          </div>
        )];
      })}
    </div>
  );
}

export function WarrantyWallet({ warranties, registerable }: {
  warranties: MyWarranty[]; registerable: RegisterableItem[];
}) {
  const now = Date.now();
  return <>
    {warranties.length === 0
      ? <Empty title="No warranties registered" hint="Register a delivered battery below and we will track its expiry for you."/>
      : (
        <div className="order-list">
          {warranties.map(w => {
            const active = Date.parse(w.expires_at) > now;
            return (
              <div className="account-order" key={w.id}>
                <div className="order-thumb"><BatteryVisual compact/></div>
                <div>
                  <span>{w.order_items?.orders?.order_number ?? "—"}{w.serial_number ? ` · ${w.serial_number}` : ""}</span>
                  <b>{w.order_items?.title ?? "Battery"}</b>
                  <p>Registered {longDate(w.registered_at)}</p>
                </div>
                <div className="status-cell">
                  <b className={active ? "status-success" : ""}>{active ? "Active" : "Expired"}</b>
                  <span>until {longDate(w.expires_at)}</span>
                </div>
                <Icon name="shield" size={16}/>
              </div>
            );
          })}
        </div>
      )}

    <div className="account-panel">
      <h2>Register a battery</h2>
      {registerable.length === 0
        ? <p className="admin-hint">Nothing to register right now. Delivered batteries appear here.</p>
        : <WarrantyForm items={registerable}/>}
    </div>
  </>;
}

export function ReviewList({ reviews }: { reviews: MyReview[] }) {
  if (reviews.length === 0) {
    return <Empty title="No reviews yet" hint="Once an order is delivered you can tell others how it went."/>;
  }
  return (
    <div className="order-list">
      {reviews.map(r => (
        <div className="account-order" key={r.id}>
          <div className="order-thumb"><BatteryVisual compact/></div>
          <div>
            <span>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {longDate(r.created_at)}</span>
            <b>{r.products?.title ?? "Product"}</b>
            <p>{r.title ?? r.body?.slice(0, 80) ?? ""}</p>
          </div>
          <div className="status-cell">
            <b className={r.status === "approved" ? "status-success" : ""}>{r.status}</b>
          </div>
          <Icon name="chevron" size={16}/>
        </div>
      ))}
    </div>
  );
}

export function Overview({ stats, orders }: {
  stats: { activeWarranties: number; ordersThisYear: number; wishlistCount: number; latestWarranty: MyWarranty | null };
  orders: MyOrder[];
}) {
  return <>
    <div className="account-stats">
      <div><span>Active warranties</span><b>{String(stats.activeWarranties).padStart(2, "0")}</b><small>{stats.activeWarranties ? "All protected" : "None registered"}</small></div>
      <div><span>Orders this year</span><b>{String(stats.ordersThisYear).padStart(2, "0")}</b><small>{orders[0]?.status ?? "No orders yet"}</small></div>
      <div><span>Saved products</span><b>{String(stats.wishlistCount).padStart(2, "0")}</b><small>on your wishlist</small></div>
    </div>

    {stats.latestWarranty && (
      <div className="next-delivery">
        <span><Icon name="shield"/></span>
        <div>
          <small>YOUR LATEST WARRANTY</small>
          <h3>{stats.latestWarranty.order_items?.title ?? "Battery"}</h3>
          <p>Active until {longDate(stats.latestWarranty.expires_at)}</p>
        </div>
        <Link href="/account/warranty">View wallet <Icon name="arrow" size={15}/></Link>
      </div>
    )}

    <div className="account-panel">
      <h2>Recent orders</h2>
      {orders.length === 0
        ? <p className="admin-hint">Nothing here yet. <Link href="/battery-finder">Find your battery</Link>.</p>
        : <OrderList orders={orders.slice(0, 3)}/>}
    </div>
  </>;
}

export { Eyebrow };
