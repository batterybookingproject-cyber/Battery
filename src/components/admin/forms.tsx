"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui";
import {
  updateOrderStatus, markOutForDelivery, setProductStatus, adjustStock,
  setReviewStatus, setEnquiryStatus, createCoupon, toggleCoupon, deleteCoupon,
  type AdminState,
} from "@/lib/admin/actions";

const EMPTY: AdminState = {};

function Feedback({ state }: { state: AdminState }) {
  if (!state.error && !state.message) return null;
  return (
    <p className={`auth-alert ${state.error ? "auth-alert-error" : "auth-alert-ok"}`}
       role={state.error ? "alert" : "status"}>
      {state.error ?? state.message}
    </p>
  );
}

const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled"] as const;

/** Move an order through its lifecycle and leave an internal note. */
export function OrderStatusForm({ orderId, current }: { orderId: string; current: string }) {
  const [state, action, pending] = useActionState(updateOrderStatus, EMPTY);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      <input type="hidden" name="orderId" value={orderId}/>
      <label>Status
        <select name="status" defaultValue={current}>
          {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label>Internal note<input name="note" placeholder="Optional note for the team"/></label>
      <button className="button button-dark" disabled={pending}>
        {pending ? "Saving…" : "Update status"} <Icon name="arrow" size={15}/>
      </button>
    </form>
  );
}

/** Records dispatch by our own team; also moves the order to shipped. */
export function DispatchForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(markOutForDelivery, EMPTY);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      <input type="hidden" name="orderId" value={orderId}/>
      <p className="admin-hint">
        Delivered and installed by our own team, so there is nothing to track.
        The customer is emailed when you mark it out for delivery.
      </p>
      <button className="button button-dark" disabled={pending}>
        {pending ? "Saving…" : "Mark out for delivery"} <Icon name="truck" size={15}/>
      </button>
    </form>
  );
}

/** Publish / unpublish straight from the catalogue row. */
export function ProductStatusToggle({ productId, status }: { productId: string; status: string }) {
  const [state, action, pending] = useActionState(setProductStatus, EMPTY);
  const next = status === "active" ? "draft" : "active";
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={productId}/>
      <input type="hidden" name="status" value={next}/>
      <button className="row-action" disabled={pending} title={state.error ?? ""}>
        {pending ? "…" : next === "active" ? "Publish" : "Unpublish"}
      </button>
    </form>
  );
}

const REASONS = ["adjustment", "purchase", "return", "damage", "initial"] as const;

/** Manual stock correction, always with a reason. */
export function StockAdjustForm({ variantId, sku }: { variantId: string; sku: string }) {
  const [state, action, pending] = useActionState(adjustStock, EMPTY);
  return (
    <form action={action} className="stock-form">
      <input type="hidden" name="variantId" value={variantId}/>
      <input name="delta" type="number" step="1" placeholder="±0" aria-label={`Adjust ${sku}`} required/>
      <select name="reason" aria-label="Reason">
        {REASONS.map(r => <option key={r} value={r}>{r}</option>)}
      </select>
      <button className="row-action" disabled={pending}>{pending ? "…" : "Apply"}</button>
      {state.error && <small className="coupon-error">{state.error}</small>}
      {state.message && <small className="coupon-ok">{state.message}</small>}
    </form>
  );
}

export function ReviewModeration({ reviewId, status }: { reviewId: string; status: string }) {
  const [state, action, pending] = useActionState(setReviewStatus, EMPTY);
  return (
    <form action={action} className="stock-form">
      <input type="hidden" name="reviewId" value={reviewId}/>
      <button className="row-action" name="status" value="approved" disabled={pending || status === "approved"}>Approve</button>
      <button className="row-action" name="status" value="rejected" disabled={pending || status === "rejected"}>Reject</button>
      {state.error && <small className="coupon-error">{state.error}</small>}
    </form>
  );
}

export function EnquiryStatusForm({ enquiryId, status }: { enquiryId: string; status: string }) {
  const [state, action, pending] = useActionState(setEnquiryStatus, EMPTY);
  return (
    <form action={action} className="stock-form">
      <input type="hidden" name="enquiryId" value={enquiryId}/>
      <select name="status" defaultValue={status} aria-label="Enquiry status">
        {["new", "in_progress", "handled", "closed"].map(s => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
      </select>
      <button className="row-action" disabled={pending}>{pending ? "…" : "Save"}</button>
      {state.error && <small className="coupon-error">{state.error}</small>}
    </form>
  );
}

/** Search / filter bar that submits as a GET so the URL stays shareable. */
export function TableFilter({
  action, placeholder, statuses, currentStatus, currentQuery,
}: {
  action: string; placeholder: string;
  statuses?: readonly string[]; currentStatus?: string; currentQuery?: string;
}) {
  return (
    <form className="table-controls" action={action} method="get">
      <label><Icon name="search" size={14}/>
        <input name="q" defaultValue={currentQuery ?? ""} placeholder={placeholder}/>
      </label>
      {statuses && (
        <select name="status" defaultValue={currentStatus ?? "all"} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )}
      <button className="button button-light">Filter</button>
    </form>
  );
}

// ─── Coupon management forms ─────────────────────────────────────────────────

/** Inline toggle: activate or deactivate a coupon from the listing. */
export function CouponToggle({ couponId, isActive }: { couponId: string; isActive: boolean }) {
  const [state, action, pending] = useActionState(toggleCoupon, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="couponId" value={couponId}/>
      <input type="hidden" name="activate" value={isActive ? "false" : "true"}/>
      <button className="row-action" disabled={pending} title={state.error ?? ""}>
        {pending ? "…" : isActive ? "Deactivate" : "Activate"}
      </button>
    </form>
  );
}

/** Inline delete: remove a coupon. */
export function DeleteCoupon({ couponId }: { couponId: string }) {
  const [state, action, pending] = useActionState(deleteCoupon, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="couponId" value={couponId}/>
      <button className="row-action" disabled={pending} title={state.error ?? ""}
        style={{ color: "var(--admin-danger, #ef4444)" }}>
        {pending ? "…" : "Delete"}
      </button>
    </form>
  );
}

/** Full create-coupon form for the /admin/coupons/new page. */
export function CreateCouponForm() {
  const [state, action, pending] = useActionState(createCoupon, EMPTY);
  return (
    <form action={action} className="admin-form coupon-create-form">
      <Feedback state={state}/>

      <label>Coupon code
        <input name="code" placeholder="e.g. SAVE20" required
          style={{ textTransform: "uppercase" }}/>
      </label>

      <label>Discount type
        <select name="type" defaultValue="percentage">
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed amount (₹)</option>
          <option value="free_shipping">Free shipping</option>
        </select>
      </label>

      <label>Value
        <input name="value" type="number" step="0.01" min="0" defaultValue="10" required/>
        <small>For percentage type: enter 10 for 10%. For fixed: enter the rupee amount. For free shipping: enter 0.</small>
      </label>

      <label>Minimum order value (₹)
        <input name="minOrderValue" type="number" step="0.01" min="0" defaultValue="0"/>
        <small>Customer must spend at least this much to use the coupon. 0 = no minimum.</small>
      </label>

      <label>Max discount cap (₹)
        <input name="maxDiscount" type="number" step="0.01" min="0" placeholder="No cap"/>
        <small>Optional. Limits the discount for percentage coupons. Leave blank for no cap.</small>
      </label>

      <label>Usage limit
        <input name="usageLimit" type="number" step="1" min="0" placeholder="Unlimited"/>
        <small>Optional. How many times this coupon can be used in total. Leave blank for unlimited.</small>
      </label>

      <label>Starts at
        <input name="startsAt" type="datetime-local"/>
        <small>Optional. Coupon becomes valid from this date. Leave blank for immediately.</small>
      </label>

      <label>Expires at
        <input name="endsAt" type="datetime-local"/>
        <small>Optional. Coupon expires after this date. Leave blank for no expiry.</small>
      </label>

      <button className="button button-dark" disabled={pending}>
        {pending ? "Creating…" : "Create coupon"} <Icon name="arrow" size={15}/>
      </button>
    </form>
  );
}
