"use client";

import { useActionState } from "react";
import { Icon } from "@/components/ui";
import {
  updateOrderStatus, markOutForDelivery, setProductStatus, adjustStock,
  setReviewStatus, setEnquiryStatus, type AdminState,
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
