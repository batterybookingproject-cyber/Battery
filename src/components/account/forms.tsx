"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/ui";
import {
  toggleWishlist, saveAddress, deleteAddress, setDefaultAddress,
  registerWarranty, requestReturn, type AccountState,
} from "@/lib/account/actions";

const EMPTY: AccountState = {};

function Feedback({ state }: { state: AccountState }) {
  if (!state.error && !state.message) return null;
  return (
    <p className={`auth-alert ${state.error ? "auth-alert-error" : "auth-alert-ok"}`}
       role={state.error ? "alert" : "status"}>{state.error ?? state.message}</p>
  );
}

/**
 * The heart on a product card. Renders the saved state when the product is
 * already on the wishlist.
 */
export function WishlistButton({ slug, saved = false }: { slug: string; saved?: boolean }) {
  const [state, action, pending] = useActionState(toggleWishlist, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug}/>
      <button
        className={`wishlist-toggle${saved ? " saved" : ""}`}
        disabled={pending}
        aria-label={saved ? "Remove from wishlist" : "Save product"}
        aria-pressed={saved}
        title={state.error ?? (saved ? "Saved" : "Save for later")}
      >
        <Icon name="heart" size={16}/>
      </button>
    </form>
  );
}

export function RemoveFromWishlist({ slug }: { slug: string }) {
  const [, action, pending] = useActionState(toggleWishlist, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug}/>
      <button className="remove-link" disabled={pending}>{pending ? "Removing…" : "Remove"}</button>
    </form>
  );
}

const INDIAN_STATES = [
  "Karnataka", "Tamil Nadu", "Maharashtra", "Telangana", "Kerala", "Andhra Pradesh",
  "Delhi", "Gujarat", "Rajasthan", "Uttar Pradesh", "West Bengal", "Punjab", "Haryana",
];

export type AddressValues = {
  id?: string; name?: string; phone?: string; line1?: string; line2?: string | null;
  city?: string; state?: string; pincode?: string; type?: string;
};

/** Add or edit an address. Collapsed to a button until opened. */
export function AddressForm({ address, label = "Add a new address" }: { address?: AddressValues; label?: string }) {
  const [state, action, pending] = useActionState(saveAddress, EMPTY);
  const [open, setOpen] = useState(false);

  if (!open) {
    return <button className="button button-light" onClick={() => setOpen(true)}>{label}</button>;
  }

  return (
    <form action={action} className="address-form">
      <Feedback state={state}/>
      {address?.id && <input type="hidden" name="addressId" value={address.id}/>}
      <div className="two-inputs">
        <label>Full name<input name="name" defaultValue={address?.name ?? ""} required/></label>
        <label>Mobile number<input name="phone" defaultValue={address?.phone ?? ""} placeholder="+91" required/></label>
      </div>
      <label>Address line 1<input name="line1" defaultValue={address?.line1 ?? ""} placeholder="Flat, street, locality" required/></label>
      <label>Address line 2<input name="line2" defaultValue={address?.line2 ?? ""} placeholder="Landmark (optional)"/></label>
      <div className="two-inputs">
        <label>City<input name="city" defaultValue={address?.city ?? "Bengaluru"} required/></label>
        <label>Pincode<input name="pincode" defaultValue={address?.pincode ?? ""} inputMode="numeric" required/></label>
      </div>
      <div className="two-inputs">
        <label>State
          <select name="state" defaultValue={address?.state ?? "Karnataka"}>
            {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Address type
          <select name="type" defaultValue={address?.type ?? "shipping"}>
            <option value="shipping">Shipping</option>
            <option value="billing">Billing</option>
          </select>
        </label>
      </div>
      <div className="address-actions">
        <button className="button button-dark" disabled={pending}>
          {pending ? "Saving…" : "Save address"} <Icon name="arrow" size={15}/>
        </button>
        <button type="button" className="reset-link" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

export function AddressControls({ id, type, isDefault }: { id: string; type: string; isDefault: boolean }) {
  const [, removeAction, removing] = useActionState(deleteAddress, EMPTY);
  const [, defaultAction, setting] = useActionState(setDefaultAddress, EMPTY);
  return (
    <div className="address-controls">
      {!isDefault && (
        <form action={defaultAction}>
          <input type="hidden" name="addressId" value={id}/>
          <input type="hidden" name="type" value={type}/>
          <button className="row-action" disabled={setting}>{setting ? "…" : "Make default"}</button>
        </form>
      )}
      <form action={removeAction}>
        <input type="hidden" name="addressId" value={id}/>
        <button className="remove-link" disabled={removing}>{removing ? "Removing…" : "Remove"}</button>
      </form>
    </div>
  );
}

/** Register a delivered battery's warranty. */
export function WarrantyForm({ items }: {
  items: { id: string; title: string; sku: string; orderNumber: string }[];
}) {
  const [state, action, pending] = useActionState(registerWarranty, EMPTY);
  return (
    <form action={action} className="address-form">
      <Feedback state={state}/>
      <label>Battery
        <select name="orderItemId" required>
          {items.map(item => (
            <option key={item.id} value={item.id}>{item.title} — {item.orderNumber}</option>
          ))}
        </select>
      </label>
      <label>Serial number <small>(printed on the battery label, optional)</small>
        <input name="serialNumber" placeholder="e.g. AMR24J09134"/>
      </label>
      <button className="button button-dark" disabled={pending}>
        {pending ? "Registering…" : "Register warranty"} <Icon name="shield" size={15}/>
      </button>
    </form>
  );
}

/** Raise a return or replacement request against an order. */
export function ReturnForm({ orderId, items }: {
  orderId: string; items: { id: string; title: string }[];
}) {
  const [state, action, pending] = useActionState(requestReturn, EMPTY);
  const [open, setOpen] = useState(false);

  if (!open) {
    return <button className="button button-light" onClick={() => setOpen(true)}>Request a return</button>;
  }

  return (
    <form action={action} className="address-form">
      <Feedback state={state}/>
      <input type="hidden" name="orderId" value={orderId}/>
      <label>Which item?
        <select name="orderItemId">
          <option value="">The whole order</option>
          {items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>
      <label>What went wrong?
        <textarea name="reason" rows={4} placeholder="Tell us what the problem is" required/>
      </label>
      <div className="address-actions">
        <button className="button button-dark" disabled={pending}>
          {pending ? "Sending…" : "Raise request"} <Icon name="arrow" size={15}/>
        </button>
        <button type="button" className="reset-link" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
