import Link from "next/link";
import { Icon, Eyebrow, Breadcrumb, BatteryVisual } from "@/components/ui";
import { CheckoutForm } from "@/components/checkout-form";
import { CartQuantity, RemoveLine, CouponForm, ExchangeToggle } from "@/components/cart-line";
import { CartPincodeGate } from "@/components/cart-pincode-gate";
import { getCart } from "@/lib/cart/queries";

import { trackOrderAction } from "@/lib/orders/track";
import { useActionState } from "react";

/** Cart, checkout and order tracking. */
export async function PurchasePage({ page, error }: { page: string, error?: string }) {
  if (page === "track-order") {
    return <main className="simple-page">
      <Breadcrumb items={["Track order"]}/>
      <div className="track-card">
        <Eyebrow>ORDER TRACKING</Eyebrow>
        <h1>Where&apos;s my battery?</h1>
        <p>Enter your order number and email address to see the latest delivery status.</p>
        
        {error === "not_found" && (
          <div className="form-error">We couldn&apos;t find an order with that number and email combination.</div>
        )}
        {error === "missing_fields" && (
          <div className="form-error">Order number and email are required.</div>
        )}

        <form action={trackOrderAction}>
          <label>Order number<input name="orderNumber" required placeholder="e.g. BB-10284"/></label>
          <label>Email address<input name="email" type="email" required placeholder="you@example.com"/></label>
          <button type="submit" className="button button-dark wide">Track order <Icon name="arrow"/></button>
        </form>
      </div>
    </main>;
  }

  const checkout = page === "checkout";
  const cart = await getCart();
  const empty = cart.lines.length === 0;

  return <main className="page-wrap purchase-page">
    <Breadcrumb items={[checkout ? "Checkout" : "Cart"]}/>
    <div className="purchase-title">
      <Eyebrow>{checkout ? "SECURE CHECKOUT" : "YOUR CART"}</Eyebrow>
      <h1>{checkout ? "Almost ready to power up." : empty ? "Your cart is empty." : "Your selected batteries."}</h1>
    </div>

    {empty && !checkout ? (
      <div className="account-empty">
        <span>⌁</span>
        <h2>Nothing in your cart yet</h2>
        <p>Find the battery built for your vehicle, then add it here.</p>
        <Link className="button button-dark" href="/battery-finder">Find your battery <Icon name="arrow"/></Link>
      </div>
    ) : (
      <div className="purchase-grid">
        <section className="purchase-main">
          {checkout ? <CheckoutForm/> : <>
            {cart.lines.map(line => (
              <div className="cart-item" key={line.variantId}>
                <div className={`cart-image ${line.tone}${line.image ? " has-photo" : ""}`}>
                  {line.image
                    ? <img className="product-photo" src={line.image} alt={line.title} loading="lazy"/>
                    : <BatteryVisual tone={line.tone} compact/>}
                </div>
                <div>
                  <small>{line.category}</small>
                  <h3>{line.title}</h3>
                  <p>{line.capacity}{line.capacity && " · "}{line.warrantyMonths} months warranty</p>
                  <RemoveLine variantId={line.variantId}/>
                </div>
                <CartQuantity variantId={line.variantId} quantity={line.quantity} stock={line.stock}/>
                <strong>{line.lineTotal.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })}</strong>
              </div>
            ))}
            {cart.exchangeSavings > 0 && (
              <ExchangeToggle
                exchanging={cart.exchangeOldBattery}
                savings={cart.exchangeSavings.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })}
              />
            )}
            <CouponForm applied={cart.totals.couponCode} error={cart.totals.couponError}/>
            <Link className="continue-shopping" href="/products">← Continue shopping</Link>
          </>}
        </section>

        <aside className="order-summary">
          <h2>Order summary</h2>
          <div><span>Subtotal</span><b>{cart.display.subtotal}</b></div>
          <div><span>Delivery &amp; installation</span><b className={cart.totals.shippingTotal > 0 ? "" : "green-text"}>{cart.display.shipping}</b></div>
          {cart.totals.discountTotal > 0 && (
            <div className="discount-line"><span>{cart.totals.couponCode ?? "Discount"}</span><b>{cart.display.discount}</b></div>
          )}
          {cart.exchangeOldBattery && cart.exchangeSavings > 0 && (
            <div className="discount-line"><span>Old battery exchange</span><b>Applied</b></div>
          )}
          <hr/>
          <div className="total-line"><span>Total</span><strong>{cart.display.total}</strong></div>
          <small>Inclusive of GST ({cart.display.tax})</small>
          {!checkout && <CartPincodeGate/>}
        </aside>
      </div>
    )}
  </main>;
}
