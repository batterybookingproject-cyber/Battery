import Link from "next/link";
import { AdminShell, AdminEmpty, money, shortDate } from "./shell";
import { primaryImage, specValue } from "@/lib/catalog/mappers";
import {
  OrderStatusForm, DispatchForm, ProductStatusToggle, StockAdjustForm,
  ReviewModeration, EnquiryStatusForm, TableFilter, CouponToggle, DeleteCoupon,
} from "./forms";
import { ArchiveProduct, DeleteProduct } from "./catalog-forms";
import {
  getOrders, getOrderDetail, getAdminProducts, getCustomers, getInventory,
  getStockMovements, getAuditLog, getCoupons, getReturns, getReviews,
  getEnquiries, getSubscribers, getStaff,
} from "@/lib/admin/queries";

const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"] as const;

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export async function AdminOrders({ query, status }: { query?: string; status?: string }) {
  const orders = await getOrders({ query, status });

  return <AdminShell title="Orders">
    <TableFilter action="/admin/orders" placeholder="Order number or email"
      statuses={ORDER_STATUSES} currentStatus={status} currentQuery={query}/>

    {orders.length === 0 ? <AdminEmpty title="No orders" hint="Orders will appear here as customers check out."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels">
            <span>Order</span><span>Customer</span><span>Total</span><span>Payment</span><span>Status</span>
          </div>
          {orders.map(order => (
            <div className="data-row" key={order.id}>
              <span><Link href={`/admin/orders/${order.order_number}`}>{order.order_number}</Link></span>
              <span>{order.email}</span>
              <span>{money(order.grand_total)}</span>
              <span>{order.payment_status}</span>
              <span>{order.status}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminOrderDetail({ orderNumber }: { orderNumber: string }) {
  const order = await getOrderDetail(orderNumber);

  if (!order) {
    return <AdminShell title="Orders">
      <AdminEmpty title={`Order ${orderNumber} not found`} hint="It may have been removed, or the database is not connected."/>
    </AdminShell>;
  }

  const address = order.shipping_address ?? {};

  return <AdminShell title="Orders" actions={<Link href="/admin/orders" className="button button-light">All orders</Link>}>
    <div className="editor-layout">
      <div className="editor-main">
        <div className="admin-panel">
          <div className="panel-heading">
            <h2>{order.order_number}</h2>
            <span>{order.status} · {order.payment_status}</span>
          </div>
          <div className="data-table order-item-table">
            <div className="data-row labels">
              <span/><span>Item</span><span>SKU</span><span>Qty</span><span>Total</span>
            </div>
            {order.order_items.map(item => {
              const photo = primaryImage(item.products?.product_images);
              const specs = item.products?.product_specifications ?? [];
              const detail = [
                item.products?.brands?.name,
                specValue(specs, "Capacity"),
                parseInt(item.warranty_months, 10) > 0 ? `${item.warranty_months} warranty` : null,
                item.variant_name,
              ].filter(Boolean).join(" · ");

              return (
                <div className="data-row" key={item.id}>
                  <span>
                    {photo
                      ? <img className="image-thumb" src={photo.url} alt="" width={40} height={32}/>
                      : <i className="thumb-empty" aria-hidden="true"/>}
                  </span>
                  <span>
                    {item.products?.slug
                      ? <Link href={`/products/${item.products.slug}`}>{item.title}</Link>
                      : item.title}
                    {detail && <><br/><small>{detail}</small></>}
                  </span>
                  <span>{item.sku}</span>
                  <span>{item.quantity}</span>
                  <span>{money(item.line_total)}</span>
                </div>
              );
            })}
            <div className="data-row"><span/><span/><span/><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
            {order.discount_total > 0 && (
              <div className="data-row"><span/><span/><span/><span>Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}</span><span>− {money(order.discount_total)}</span></div>
            )}
            {order.exchange_old_battery && (
              <div className="data-row"><span/><span/><span/><span>Old battery to collect</span><span><b>Yes</b></span></div>
            )}
            <div className="data-row"><span/><span/><span/><span>Delivery</span><span>{order.shipping_total > 0 ? money(order.shipping_total) : "Free"}</span></div>
            <div className="data-row"><span/><span/><span/><span><b>Total</b></span><span><b>{money(order.grand_total)}</b></span></div>
          </div>
        </div>

        <div className="admin-panel">
          <h2>Status history</h2>
          <div className="data-table">
            <div className="data-row labels"><span>From</span><span>To</span><span>When</span><span>Note</span></div>
            {order.order_status_history
              .slice()
              .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
              .map((entry, i) => (
                <div className="data-row" key={i}>
                  <span>{entry.from_status ?? "—"}</span><span>{entry.to_status}</span>
                  <span>{shortDate(entry.changed_at)}</span><span>{entry.note ?? "—"}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="editor-side">
        <div className="admin-panel">
          <h3>Customer</h3>
          <p className="admin-hint">{order.email}<br/>{order.phone ?? "—"}</p>
          <h3>Delivery address</h3>
          <p className="admin-hint">
            {address.name}<br/>{address.line1}<br/>{address.city} {address.pincode}
          </p>
        </div>

        <div className="admin-panel">
          <h3>📅 Installation Slot</h3>
          {order.installation_slot ? (() => {
            const slot = order.installation_slot;
            const d = new Date(slot.date);
            const dateStr = d.toLocaleDateString("en-IN", {
              weekday: "long", day: "numeric", month: "short", year: "numeric",
            });
            const h = slot.hour % 12 || 12;
            const ampm = slot.hour < 12 ? "AM" : "PM";
            const endH = (slot.hour + 1) % 12 || 12;
            const endAmpm = (slot.hour + 1) < 12 ? "AM" : "PM";
            return (
              <div style={{ padding: "12px", background: "var(--admin-bg-alt, #f0f4ff)", borderRadius: "8px" }}>
                <p style={{ margin: 0, fontWeight: 600, fontSize: "0.95rem" }}>{dateStr}</p>
                <p style={{ margin: "4px 0 0", fontSize: "1.1rem", fontWeight: 700, color: "var(--admin-accent, #2563eb)" }}>
                  🕐 {h}:00 {ampm} – {endH}:00 {endAmpm}
                </p>
              </div>
            );
          })() : (
            <p className="admin-hint">No slot selected</p>
          )}
        </div>

        <div className="admin-panel">
          <h3>Progress this order</h3>
          <OrderStatusForm orderId={order.id} current={order.status}/>
        </div>

        <div className="admin-panel">
          <h3>Delivery</h3>
          {order.shipments.length > 0 ? (
            <p className="admin-hint">
              {order.shipments.map(s => (
                <span key={s.id}>Out for delivery · {shortDate(s.shipped_at)}<br/></span>
              ))}
            </p>
          ) : <DispatchForm orderId={order.id}/>}
        </div>

        <div className="admin-panel">
          <h3>Payment</h3>
          {order.payments.length === 0 ? <p className="admin-hint">No payment recorded.</p> : (
            <p className="admin-hint">
              {order.payments.map((p, i) => (
                <span key={i}>{p.gateway} · {p.status} · {money(p.amount)}<br/>
                  <small>{p.gateway_payment_id ?? "—"}</small><br/></span>
              ))}
            </p>
          )}
        </div>
      </div>
    </div>
  </AdminShell>;
}

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------
export async function AdminProducts({ query, status }: { query?: string; status?: string }) {
  const products = await getAdminProducts({ query, status });

  return <AdminShell title="Catalogue" actions={<>
    <Link className="button button-light" href="/admin/products/export">Export CSV</Link>
    <Link className="button button-dark" href="/admin/products/new">Add product</Link>
  </>}>
    <TableFilter action="/admin/products" placeholder="Title or SKU"
      statuses={["draft", "active", "archived"]} currentStatus={status} currentQuery={query}/>

    {products.length === 0 ? <AdminEmpty title="No products" hint="Run the seed, or add your first product."/> : (
      <div className="admin-panel">
        <div className="data-table full-table product-table">
          <div className="data-row labels" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
            <span>Image</span><span>Product</span><span>Brand</span><span>Price</span><span>Stock</span><span>Status</span><span>Actions</span>
          </div>
          {products.map(product => {
            const stock = product.product_variants.reduce((n, v) => n + v.stock_quantity, 0);
            const photo = primaryImage(product.product_images);
            return (
              <div className="data-row" key={product.id} style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
                <span>
                  {photo
                    ? <img className="image-thumb" src={photo.url} alt="" width={40} height={32}/>
                    : <i className="thumb-empty" aria-hidden="true"/>}
                </span>
                <span><Link href={`/admin/products/${product.id}`}>{product.title}</Link><br/><small>{product.sku}</small></span>
                <span>{product.brands?.name ?? "—"}</span>
                <span>{money(product.price)}</span>
                <span>{stock}</span>
                <span>{product.status} <ProductStatusToggle productId={product.id} status={product.status}/></span>
                <span className="row-actions"><ArchiveProduct productId={product.id} /> <DeleteProduct productId={product.id} /></span>
              </div>
            );
          })}
        </div>
      </div>
    )}
  </AdminShell>;
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------
export async function AdminInventory() {
  const [rows, movements] = await Promise.all([getInventory(), getStockMovements()]);
  const low = rows.filter(r => r.stock_quantity <= r.low_stock_threshold);

  return <AdminShell title="Inventory">
    {low.length > 0 && (
      <div className="inventory-banner">
        <span>!</span>
        <div>
          <b>{low.length} {low.length === 1 ? "variant is" : "variants are"} at or below threshold.</b>
          <p>Adjust stock below, or raise a purchase order with the supplier.</p>
        </div>
      </div>
    )}

    {rows.length === 0 ? <AdminEmpty title="No stock records" hint="Product variants will appear here once the catalogue is seeded."/> : (
      <div className="admin-panel">
        <div className="panel-heading"><h2>Stock on hand</h2></div>
        <div className="data-table full-table">
          <div className="data-row labels">
            <span>Product</span><span>SKU</span><span>On hand</span><span>Threshold</span><span>Adjust</span>
          </div>
          {rows.map(row => (
            <div className="data-row" key={row.id}>
              <span>{row.products?.title ?? "—"}</span>
              <span>{row.sku}</span>
              <span>{row.stock_quantity}</span>
              <span>{row.low_stock_threshold}</span>
              <span><StockAdjustForm variantId={row.id} sku={row.sku}/></span>
            </div>
          ))}
        </div>
      </div>
    )}

    <div className="admin-panel">
      <div className="panel-heading"><h2>Movement log</h2></div>
      {movements.length === 0 ? <p className="admin-hint">No stock movements recorded yet.</p> : (
        <div className="data-table">
          <div className="data-row labels"><span>Product</span><span>Change</span><span>Reason</span><span>When</span></div>
          {movements.map(m => (
            <div className="data-row" key={m.id}>
              <span>{m.product_variants?.products?.title ?? m.product_variants?.sku ?? "—"}</span>
              <span>{m.change_qty > 0 ? `+${m.change_qty}` : m.change_qty}</span>
              <span>{m.reason}{m.note ? ` · ${m.note}` : ""}</span>
              <span>{shortDate(m.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  </AdminShell>;
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------
export async function AdminCustomers() {
  const customers = await getCustomers();

  return <AdminShell title="Customers">
    {customers.length === 0 ? <AdminEmpty title="No customers yet" hint="Accounts appear here after the first sign-up."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels">
            <span>Name</span><span>Email</span><span>Orders</span><span>Lifetime value</span><span>Role</span>
          </div>
          {customers.map(c => (
            <div className="data-row" key={c.id}>
              <span>{c.full_name ?? "—"}</span>
              <span>{c.email}</span>
              <span>{c.orderCount}</span>
              <span>{money(c.lifetimeValue)}</span>
              <span>{c.role.replace(/_/g, " ")}{c.status === "blocked" ? " · blocked" : ""}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

// ---------------------------------------------------------------------------
// Smaller listings
// ---------------------------------------------------------------------------
export async function AdminCoupons() {
  const coupons = await getCoupons();
  return <AdminShell title="Coupons" actions={
    <Link className="button button-dark" href="/admin/coupons/new">Create coupon</Link>
  }>
    {coupons.length === 0 ? <AdminEmpty title="No coupons" hint="Create your first coupon to offer discounts to customers."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels" style={{ gridTemplateColumns: 'repeat(8, 1fr)' }}>
            <span>Code</span><span>Type</span><span>Value</span><span>Min order</span>
            <span>Used</span><span>Expires</span><span>Status</span><span>Actions</span>
          </div>
          {coupons.map(c => (
            <div className="data-row" key={c.id} style={{ gridTemplateColumns: 'repeat(8, 1fr)' }}>
              <span><b>{c.code}</b></span>
              <span>{c.type.replace(/_/g, " ")}</span>
              <span>{c.type === "percentage" ? `${c.value}%` : c.type === "free_shipping" ? "Free ship" : money(c.value)}</span>
              <span>{c.min_order_value > 0 ? money(c.min_order_value) : "—"}</span>
              <span>{c.times_used}{c.usage_limit ? ` / ${c.usage_limit}` : ""}</span>
              <span>{c.ends_at ? shortDate(c.ends_at) : "Never"}</span>
              <span>{c.is_active
                ? <span style={{ color: "var(--admin-success, #22c55e)" }}>● Active</span>
                : <span style={{ color: "var(--admin-muted, #94a3b8)" }}>○ Inactive</span>}
              </span>
              <span className="row-actions">
                <CouponToggle couponId={c.id} isActive={c.is_active}/>
                <DeleteCoupon couponId={c.id}/>
              </span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminReturns() {
  const returns = await getReturns();
  return <AdminShell title="Returns">
    {returns.length === 0 ? <AdminEmpty title="No return requests" hint="Requests raised from a customer's order appear here."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels"><span>Order</span><span>Customer</span><span>Reason</span><span>Status</span><span>Raised</span></div>
          {returns.map(r => (
            <div className="data-row" key={r.id}>
              <span>{r.orders?.order_number ?? "—"}</span><span>{r.orders?.email ?? "—"}</span>
              <span>{r.reason}</span><span>{r.status}</span><span>{shortDate(r.requested_at)}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminReviews() {
  const reviews = await getReviews();
  return <AdminShell title="Reviews">
    {reviews.length === 0 ? <AdminEmpty title="No reviews" hint="Customer reviews awaiting moderation appear here."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels"><span>Product</span><span>Rating</span><span>Review</span><span>Status</span><span>Moderate</span></div>
          {reviews.map(r => (
            <div className="data-row" key={r.id}>
              <span>{r.products?.title ?? "—"}</span>
              <span>{"★".repeat(r.rating)}</span>
              <span>{r.title ?? r.body?.slice(0, 60) ?? "—"}</span>
              <span>{r.status}{r.is_verified_purchase ? " · verified" : ""}</span>
              <span><ReviewModeration reviewId={r.id} status={r.status}/></span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminEnquiries() {
  const enquiries = await getEnquiries();
  return <AdminShell title="Enquiries">
    {enquiries.length === 0 ? <AdminEmpty title="No enquiries" hint="Contact form submissions land here."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels"><span>From</span><span>Subject</span><span>Message</span><span>Received</span><span>Status</span></div>
          {enquiries.map(e => (
            <div className="data-row" key={e.id}>
              <span>{e.name}<br/><small>{e.email}</small></span>
              <span>{e.subject ?? "—"}</span>
              <span>{e.message.slice(0, 60)}</span>
              <span>{shortDate(e.created_at)}</span>
              <span><EnquiryStatusForm enquiryId={e.id} status={e.status}/></span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminSubscribers() {
  const subscribers = await getSubscribers();
  return <AdminShell title="Subscribers">
    {subscribers.length === 0 ? <AdminEmpty title="No subscribers" hint="Newsletter sign-ups appear here."/> : (
      <div className="admin-panel">
        <div className="data-table">
          <div className="data-row labels"><span>Email</span><span>Subscribed</span><span>Since</span><span/></div>
          {subscribers.map(s => (
            <div className="data-row" key={s.id}>
              <span>{s.email}</span><span>{s.is_subscribed ? "yes" : "opted out"}</span>
              <span>{shortDate(s.subscribed_at)}</span><span/>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminStaff() {
  const staff = await getStaff();
  return <AdminShell title="Staff">
    <div className="inventory-banner">
      <span>i</span>
      <div>
        <b>Roles are changed in SQL, not here.</b>
        <p>The schema deliberately blocks self-promotion — update public.profiles.role with the service role or the SQL editor.</p>
      </div>
    </div>
    {staff.length === 0 ? <AdminEmpty title="No staff accounts" hint="Every account is currently a customer."/> : (
      <div className="admin-panel">
        <div className="data-table">
          <div className="data-row labels"><span>Name</span><span>Role</span><span>Status</span><span>Since</span></div>
          {staff.map(s => (
            <div className="data-row" key={s.id}>
              <span>{s.full_name ?? "—"}</span><span>{s.role.replace(/_/g, " ")}</span>
              <span>{s.status}</span><span>{shortDate(s.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

export async function AdminAuditLog() {
  const entries = await getAuditLog();
  return <AdminShell title="Audit log">
    <div className="inventory-banner">
      <span>i</span>
      <div>
        <b>Append-only.</b>
        <p>This table has no UPDATE or DELETE policy, so entries cannot be altered through the API — not even by a super admin.</p>
      </div>
    </div>
    {entries.length === 0 ? <AdminEmpty title="Nothing recorded yet" hint="Administrative actions are logged here as they happen."/> : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels"><span>Action</span><span>Entity</span><span>Reference</span><span>By</span><span>When</span></div>
          {entries.map(e => (
            <div className="data-row" key={e.id}>
              <span>{e.action}</span><span>{e.entity_type}</span>
              <span>{e.entity_id?.slice(0, 8) ?? "—"}</span>
              <span>{e.profiles?.full_name ?? "system"}</span>
              <span>{shortDate(e.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    )}
  </AdminShell>;
}

/** Modules still to be built out — named so the gap is explicit. */
export async function AdminPending({ title, note }: { title: string; note: string }) {
  return <AdminShell title={title}>
    <div className="admin-panel admin-placeholder">
      <span>◌</span>
      <h2>{title}</h2>
      <p>{note}</p>
    </div>
  </AdminShell>;
}
