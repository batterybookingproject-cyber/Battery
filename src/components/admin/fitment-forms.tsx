"use client";

import { useActionState, useState, useEffect } from "react";
import { Icon } from "@/components/ui";
import {
  saveVehicle, deleteVehicle, importVehicles, rebuildFitmentLinks, type FitmentState,
} from "@/lib/admin/fitment-actions";
import {
  uploadProductImage, deleteProductImage, setPrimaryImage, type MediaState,
} from "@/lib/admin/media-actions";
import { useSavedCount } from "@/components/admin/image-field";
import { formatVehicleYears } from "@/lib/fitment/years";

const EMPTY_FIT: FitmentState = {};
const EMPTY_MEDIA: MediaState = {};

function Feedback({ state }: { state: { error?: string; message?: string } }) {
  if (!state.error && !state.message) return null;
  return (
    <p className={`auth-alert ${state.error ? "auth-alert-error" : "auth-alert-ok"}`}
       role={state.error ? "alert" : "status"}>{state.error ?? state.message}</p>
  );
}

const VEHICLE_TYPES = [
  ["car", "Car"], ["two_wheeler", "Two-wheeler"], ["inverter", "Inverter"],
  ["solar", "Solar"], ["commercial", "Commercial"], ["marine", "Marine"],
] as const;

export type VehicleRow = {
  id: string; vehicle_type: string; make: string; model: string;
  variant: string | null; year_from: number | null; year_to: number | null; fitment_group: string;
};

/** Add or edit one car / bike / equipment entry. */
export function VehicleForm({ vehicle, groups }: { vehicle?: VehicleRow; groups: string[] }) {
  const [state, action, pending] = useActionState(saveVehicle, EMPTY_FIT);

  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {vehicle && <input type="hidden" name="vehicleId" value={vehicle.id}/>}

      <div className="two-inputs">
        <label>Type
          <select name="vehicle_type" defaultValue={vehicle?.vehicle_type ?? "car"}>
            {VEHICLE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Fitment group <small>matches the product specification</small>
          <input name="fitment_group" list="fitment-groups" defaultValue={vehicle?.fitment_group ?? ""} placeholder="DIN50" required/>
          <datalist id="fitment-groups">
            {groups.map(g => <option key={g} value={g}/>)}
          </datalist>
        </label>
      </div>

      <div className="two-inputs">
        <label>Make<input name="make" defaultValue={vehicle?.make ?? ""} placeholder="Hyundai" required/></label>
        <label>Model<input name="model" defaultValue={vehicle?.model ?? ""} placeholder="Creta" required/></label>
      </div>

      <div className="two-inputs">
        <label>Variant <small>fuel, or load profile for equipment</small>
          <input name="variant" defaultValue={vehicle?.variant ?? ""} placeholder="Petrol"/>
        </label>
        <label>Years <small>optional — leave either or both blank</small>
          <span className="year-pair">
            <input name="year_from" aria-label="Year from (optional)" type="number" min="1900" max="2100" step="1" defaultValue={vehicle?.year_from ?? ""} placeholder="Year from (optional)"/>
            <input name="year_to" aria-label="Year to (optional)" type="number" min="1900" max="2100" step="1" defaultValue={vehicle?.year_to ?? ""} placeholder="Year to (optional)"/>
          </span>
        </label>
      </div>

      <button className="button button-dark" disabled={pending}>
        {pending ? "Saving…" : vehicle ? "Save vehicle" : "Add vehicle"} <Icon name="arrow" size={15}/>
      </button>
    </form>
  );
}

export function DeleteVehicle({ vehicleId }: { vehicleId: string }) {
  const [state, action, pending] = useActionState(deleteVehicle, EMPTY_FIT);
  return (
    <form action={action}>
      <input type="hidden" name="vehicleId" value={vehicleId}/>
      <button className="remove-link" disabled={pending} title={state.error ?? ""}>
        {pending ? "…" : "Remove"}
      </button>
    </form>
  );
}

/** Upload or paste a CSV. Validates the whole file before writing anything. */
export function VehicleImport() {
  const [state, action, pending] = useActionState(importVehicles, EMPTY_FIT);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      <label>Upload CSV file <small>up to 1 MB</small>
        <input name="csv_file" type="file" accept=".csv,text/csv" disabled={pending}/>
      </label>
      <a className="row-action" href="/templates/vehicle-fitment.csv" download>Download sample CSV</a>
      <label>Or paste CSV rows
        <textarea
          name="csv"
          rows={6}
          placeholder={"type,make,model,variant,year_from,year_to,fitment_group\ncar,Hyundai,Creta,Petrol,,,DIN50\ncar,Hyundai,Creta,Diesel,2020,2026,DIN60"}
        />
      </label>
      <p className="admin-hint">
        Use a file or pasted rows. Year from and year to are optional: leave the cells blank,
        or omit their columns when using a header. Make, model and fitment_group are required.
        {" "}
        Nothing is written unless every row is valid. Duplicates are skipped.
      </p>
      <button className="button button-dark" disabled={pending}>
        {pending ? "Importing…" : "Import vehicles"} <Icon name="arrow" size={15}/>
      </button>
    </form>
  );
}

/** Re-links products to vehicles by matching fitment groups. */
export function RebuildLinks() {
  const [state, action, pending] = useActionState(rebuildFitmentLinks, EMPTY_FIT);
  return (
    <form action={action}>
      <Feedback state={state}/>
      <button className="button button-light" disabled={pending}>
        {pending ? "Linking…" : "Rebuild product links"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Product images
// ---------------------------------------------------------------------------

/** Upload a photo straight into the product-images bucket. */
export function ImageUpload({ productId, onSuccess }: { productId: string; onSuccess?: (msg: string) => void }) {
  const [state, action, pending] = useActionState(uploadProductImage, EMPTY_MEDIA);
  const saves = useSavedCount(pending, !!state.message);

  useEffect(() => {
    if (state.message && onSuccess) onSuccess(state.message);
  }, [saves, state.message, onSuccess]);
  return (
    <form action={action} className="admin-inline-form">
      <Feedback state={state}/>
      <input type="hidden" name="productId" value={productId}/>
      <label>Image file <small>PNG, JPEG, WebP or AVIF, up to 5 MB</small>
        <input name="file" type="file" accept="image/png,image/jpeg,image/webp,image/avif" required/>
      </label>

      <button className="button button-dark" disabled={pending}>
        {pending ? "Uploading…" : "Upload image"} <Icon name="arrow" size={15}/>
      </button>
    </form>
  );
}

export function ImageControls({ productId, imageId, isPrimary }: {
  productId: string; imageId: string; isPrimary: boolean;
}) {
  const [, primaryAction, settingPrimary] = useActionState(setPrimaryImage, EMPTY_MEDIA);
  const [removeState, removeAction, removing] = useActionState(deleteProductImage, EMPTY_MEDIA);

  return (
    <div className="address-controls">
      {!isPrimary && (
        <form action={primaryAction}>
          <input type="hidden" name="productId" value={productId}/>
          <input type="hidden" name="imageId" value={imageId}/>
          <button className="row-action" disabled={settingPrimary}>
            {settingPrimary ? "…" : "Make main"}
          </button>
        </form>
      )}
      <form action={removeAction}>
        <input type="hidden" name="productId" value={productId}/>
        <input type="hidden" name="imageId" value={imageId}/>
        <button className="remove-link" disabled={removing} title={removeState.error ?? ""}>
          {removing ? "…" : "Remove"}
        </button>
      </form>
    </div>
  );
}

/**
 * One vehicle in the list, with its editor.
 *
 * The editor is a direct child of the grid row spanning every column, rather
 * than living inside the last cell. Nested in a cell its width counted towards
 * that column's track, which stretched it and crushed make, model and variant
 * into an unreadable strip while editing.
 */
export function EditableVehicleRow({ vehicle, groups }: { vehicle: VehicleRow; groups: string[] }) {
  const [open, setOpen] = useState(false);
  const years = formatVehicleYears(vehicle.year_from, vehicle.year_to) || "—";

  return (
    <div className={`data-row${open ? " is-editing" : ""}`}>
      <span>{vehicle.make}</span>
      <span>{vehicle.model}</span>
      <span>{vehicle.variant ?? "—"}</span>
      <span>{years}</span>
      <span>
        {vehicle.fitment_group}
        <button
          type="button"
          className="button button-light row-edit"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
        >
          {open ? "Close" : "Edit"}
        </button>
        <DeleteVehicle vehicleId={vehicle.id}/>
      </span>

      {open && (
        <div className="row-editor">
          <VehicleForm vehicle={vehicle} groups={groups}/>
        </div>
      )}
    </div>
  );
}
