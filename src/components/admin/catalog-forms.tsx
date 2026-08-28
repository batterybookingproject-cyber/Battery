"use client";

import { useActionState, useState, isValidElement, cloneElement, useEffect } from "react";
import type { ReactNode, ReactElement } from "react";
import { Icon } from "@/components/ui";
import {
  saveProduct, archiveProduct, saveVariant, deleteVariant,
  saveSpecification, deleteSpecification, saveCategory, saveBrand, deleteBrand,
  saveTaxClass, deleteTaxClass, deleteCategory, saveShippingZone, saveShippingRate, 
  saveStoreSettings, saveCmsPage, saveFaq, saveBanner, savePincode, deletePincode, togglePincode,
  type CatalogState, deleteProduct,
} from "@/lib/admin/catalog-actions";
import type { EditableProduct } from "@/lib/admin/catalog-queries";
import { ImageField, useSavedCount } from "@/components/admin/image-field";

const EMPTY: CatalogState = {};

function Feedback({ state }: { state: CatalogState }) {
  if (!state.error && !state.message) return null;
  return (
    <p className={`auth-alert ${state.error ? "auth-alert-error" : "auth-alert-ok"}`}
       role={state.error ? "alert" : "status"}>{state.error ?? state.message}</p>
  );
}

/** A list row that expands into an edit form. */
export function Expandable({ label, children, open: initial = false }: {
  label: string; children: ReactNode; open?: boolean;
}) {
  const [open, setOpen] = useState(initial);
  const [msg, setMsg] = useState("");

  if (!open) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
        <button className="button button-light" onClick={() => { setOpen(true); setMsg(""); }}>{label}</button>
        {msg && <span className="auth-alert-ok" style={{ margin: 0, padding: '4px 8px', fontSize: '11px', borderRadius: '4px' }}>{msg}</span>}
      </div>
    );
  }

  // Inject onSuccess into the child form if it's a valid React element
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<any>, {
        onSuccess: (m: string) => { setMsg(m); setOpen(false); }
      })
    : children;

  return <div className="admin-inline-form">
    {child}
    <button type="button" className="reset-link" onClick={() => setOpen(false)}>Close</button>
  </div>;
}

// ---------------------------------------------------------------------------

type Options = {
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  taxClasses: { id: string; name: string; rate_percent: number }[];
};

const TONES = ["olive", "blue", "orange", "violet", "teal", "yellow"];

/** Full product editor (documentation section 7, module 4). */
export function ProductForm({ product, options }: { product?: EditableProduct; options: Options }) {
  const [state, action, pending] = useActionState(saveProduct, EMPTY);

  return (
    <form action={action} className="admin-form product-form">
      <Feedback state={state}/>
      {product && <input type="hidden" name="productId" value={product.id}/>}

      <fieldset>
        <legend>Basics</legend>
        <label>Title<input name="title" defaultValue={product?.title ?? ""} required/></label>
        <div className="two-inputs">
          <label>URL slug <small>(auto from title if blank)</small>
            <input name="slug" defaultValue={product?.slug ?? ""} placeholder="amaron-hi-life-55b24r"/>
          </label>
          <label>SKU<input name="sku" defaultValue={product?.sku ?? ""} required/></label>
        </div>
        <label>Short description<input name="short_description" defaultValue={product?.short_description ?? ""} placeholder="45 Ah · B24 case · 380+ CCA"/></label>
        <label>Description<textarea name="description" rows={4} defaultValue={product?.description ?? ""}/></label>
      </fieldset>

      <fieldset>
        <legend>Pricing</legend>
        <div className="two-inputs">
          <label>Selling price (₹)<input name="price" type="number" step="0.01" min="0" defaultValue={product?.price ?? ""} required/></label>
          <label>MRP (₹) <small>must be ≥ selling price</small>
            <input name="compare_at_price" type="number" step="0.01" min="0" defaultValue={product?.compare_at_price ?? ""}/>
          </label>
        </div>
        <div className="two-inputs">
          <label>Cost (₹)<input name="cost" type="number" step="0.01" min="0" defaultValue={product?.cost ?? ""}/></label>
          <label>Core charge (₹) <small>added when no old battery is returned</small>
            <input name="core_charge" type="number" step="0.01" min="0" defaultValue={product?.core_charge ?? 0}/>
          </label>
        </div>
        <label>Tax class
          <select name="tax_class_id" defaultValue={product?.tax_class_id ?? ""}>
            <option value="">No tax class</option>
            {options.taxClasses.map(t => <option key={t.id} value={t.id}>{t.name} ({t.rate_percent}%)</option>)}
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Classification</legend>
        <div className="two-inputs">
          <label>Category
            <select name="category_id" defaultValue={product?.category_id ?? ""}>
              <option value="">Uncategorised</option>
              {options.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Brand
            <select name="brand_id" defaultValue={product?.brand_id ?? ""}>
              <option value="">No brand</option>
              {options.brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
        </div>
        <div className="two-inputs">
          <label>Warranty<input name="warranty_months" type="text" defaultValue={product?.warranty_months ?? ""}/></label>
          <label>Badge <small>e.g. Best seller, Top rated</small>
            <input name="badge" defaultValue={product?.badge ?? ""}/>
          </label>
        </div>
      </fieldset>

      {!product && (
        <fieldset>
          <legend>Opening stock</legend>
          <div className="two-inputs">
            <label>Stock on hand<input name="stock_quantity" type="number" min="0" defaultValue={0}/></label>
            <label>Low-stock threshold<input name="low_stock_threshold" type="number" min="0" defaultValue={5}/></label>
          </div>
          <p className="admin-hint">A &quot;Standard&quot; variant is created automatically. Add more variants after saving.</p>
        </fieldset>
      )}

      <fieldset>
        <legend>Search engines</legend>
        <label>Meta title<input name="meta_title" defaultValue={product?.meta_title ?? ""}/></label>
        <label>Meta description<textarea name="meta_description" rows={2} defaultValue={product?.meta_description ?? ""}/></label>
      </fieldset>

      <fieldset>
        <legend>Visibility</legend>
        <label>Status
          <select name="status" defaultValue={product?.status ?? "active"}>
            <option value="draft">Draft — hidden from the storefront</option>
            <option value="active">Active — on sale</option>
            <option value="archived">Archived</option>
          </select>
        </label>
      </fieldset>

      <button className="button button-dark" disabled={pending}>
        {pending ? "Saving…" : product ? "Save changes" : "Create product"} <Icon name="arrow" size={15}/>
      </button>
    </form>
  );
}

export function ArchiveProduct({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(archiveProduct, EMPTY);
  return (
    <form action={action} className="admin-inline-form">
      <input type="hidden" name="productId" value={productId}/>
      <button className="remove-link" disabled={pending} title={state.error ?? "Hidden from the storefront; order history is kept"}>
        {pending ? "…" : "Archive"}
      </button>
    </form>
  );
}

export function DeleteProduct({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(deleteProduct, EMPTY);
  return (
    <form action={action} className="admin-inline-form" onSubmit={(e) => {
      if (!confirm("Are you sure you want to permanently delete this product?")) {
        e.preventDefault();
      }
    }}>
      <input type="hidden" name="productId" value={productId}/>
      <button className="remove-link" style={{ color: 'var(--brand)' }} disabled={pending} title={state.error ?? "Delete permanently"}>
        {pending ? "…" : "Delete"}
      </button>
    </form>
  );
}

export function VariantForm({ productId, variant, onSuccess }: {
  productId: string;
  variant?: { id: string; variant_name: string; sku: string; price: number; stock_quantity: number; low_stock_threshold: number };
  onSuccess?: (msg: string) => void;
}) {
  const [state, action, pending] = useActionState(saveVariant, EMPTY);
  const saves = useSavedCount(pending, !!state.message);

  useEffect(() => {
    if (state.message && onSuccess) onSuccess(state.message);
  }, [saves, state.message, onSuccess]);

  return (
    <form action={action} className="admin-inline-form">
      <Feedback state={state}/>
      <input type="hidden" name="productId" value={productId}/>
      {variant && <input type="hidden" name="variantId" value={variant.id}/>}
      <div className="variant-grid">
        <input name="variant_name" defaultValue={variant?.variant_name ?? ""} placeholder="Variant name" required/>
        <input name="sku" defaultValue={variant?.sku ?? ""} placeholder="SKU" required/>
        <input name="price" type="number" step="0.01" min="0" defaultValue={variant?.price ?? ""} placeholder="Price"/>
        <input name="stock_quantity" type="number" min="0" defaultValue={variant?.stock_quantity ?? 0} placeholder="Stock"/>
        <input name="low_stock_threshold" type="number" min="0" defaultValue={variant?.low_stock_threshold ?? 5} placeholder="Threshold"/>
        <button className="row-action" disabled={pending}>{pending ? "…" : variant ? "Save" : "Add"}</button>
      </div>
    </form>
  );
}

export function DeleteVariant({ productId, variantId }: { productId: string; variantId: string }) {
  const [state, action, pending] = useActionState(deleteVariant, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={productId}/>
      <input type="hidden" name="variantId" value={variantId}/>
      <button className="remove-link" disabled={pending} title={state.error ?? ""}>{pending ? "…" : "Remove"}</button>
    </form>
  );
}

export function SpecForm({ productId, spec, onSuccess }: {
  productId: string;
  spec?: { id: string; spec_key: string; spec_value: string; spec_unit: string | null; display_order: number; is_filterable: boolean };
  onSuccess?: (msg: string) => void;
}) {
  const [state, action, pending] = useActionState(saveSpecification, EMPTY);
  const saves = useSavedCount(pending, !!state.message);

  useEffect(() => {
    if (state.message && onSuccess) onSuccess(state.message);
  }, [saves, state.message, onSuccess]);

  return (
    <form action={action} className="admin-inline-form">
      <Feedback state={state}/>
      <input type="hidden" name="productId" value={productId}/>
      {spec && <input type="hidden" name="specId" value={spec.id}/>}
      <div className="variant-grid">
        <input name="spec_key" defaultValue={spec?.spec_key ?? ""} placeholder="Name (e.g. Capacity)" required/>
        <input name="spec_value" defaultValue={spec?.spec_value ?? ""} placeholder="Value" required/>
        <input name="spec_unit" defaultValue={spec?.spec_unit ?? ""} placeholder="Unit"/>
        <input name="display_order" type="number" defaultValue={spec?.display_order ?? 0} placeholder="Order"/>
        <label className="check"><input type="checkbox" name="is_filterable" defaultChecked={spec?.is_filterable ?? false}/> Filter</label>
        <button className="row-action" disabled={pending}>{pending ? "…" : "Save"}</button>
      </div>
    </form>
  );
}

export function DeleteSpec({ productId, specId }: { productId: string; specId: string }) {
  const [, action, pending] = useActionState(deleteSpecification, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={productId}/>
      <input type="hidden" name="specId" value={specId}/>
      <button className="remove-link" disabled={pending}>{pending ? "…" : "Remove"}</button>
    </form>
  );
}

// ---------------------------------------------------------------------------

export function CategoryForm({ category, parents, onSuccess }: {
  category?: { id: string; name: string; slug: string; parent_id: string | null; description: string | null; sort_order: number; is_active: boolean; image_url: string | null };
  parents: { id: string; name: string }[];
  onSuccess?: (msg: string) => void;
}) {
  const [state, action, pending] = useActionState(saveCategory, EMPTY);
  const saves = useSavedCount(pending, !!state.message);
  
  useEffect(() => {
    if (state.message && onSuccess) onSuccess(state.message);
  }, [saves, state.message, onSuccess]);

  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {category && <input type="hidden" name="categoryId" value={category.id}/>}
      <div className="two-inputs">
        <label>Name<input name="name" defaultValue={category?.name ?? ""} required/></label>
        <label>Slug<input name="slug" defaultValue={category?.slug ?? ""} placeholder="auto from name"/></label>
      </div>
      <label>Parent category
        <select name="parent_id" defaultValue={category?.parent_id ?? ""}>
          <option value="">Top level</option>
          {parents.filter(p => p.id !== category?.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label>Description<textarea name="description" rows={2} defaultValue={category?.description ?? ""}/></label>
      <label>Sort order<input name="sort_order" type="number" defaultValue={category?.sort_order ?? 0}/></label>
      <ImageField
        key={`${category?.id ?? "new"}-${saves}`}
        name="image_url"
        bucket="banners"
        folder="categories"
        label="Banner image"
        hint="PNG, JPEG, WebP or AVIF up to 8 MB"
        defaultValue={category?.image_url}
      />
      <label className="check"><input type="checkbox" name="is_active" defaultChecked={category?.is_active ?? true}/> Visible on the storefront</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save category"}</button>
    </form>
  );
}

export function DeleteCategory({ categoryId }: { categoryId: string }) {
  const [, action, pending] = useActionState(deleteCategory, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="categoryId" value={categoryId}/>
      <button className="remove-link" disabled={pending}>{pending ? "…" : "Remove"}</button>
    </form>
  );
}

export function BrandForm({ brand, onSuccess }: {
  brand?: { id: string; name: string; slug: string; description: string | null; logo_url: string | null; is_featured: boolean; sort_order: number };
  onSuccess?: (msg: string) => void;
}) {
  const [state, action, pending] = useActionState(saveBrand, EMPTY);
  const saves = useSavedCount(pending, !!state.message);

  useEffect(() => {
    if (state.message && onSuccess) onSuccess(state.message);
  }, [saves, state.message, onSuccess]);

  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {brand && <input type="hidden" name="brandId" value={brand.id}/>}
      <div className="two-inputs">
        <label>Name<input name="name" defaultValue={brand?.name ?? ""} required/></label>
        <label>Slug<input name="slug" defaultValue={brand?.slug ?? ""} placeholder="auto from name"/></label>
      </div>
      <label>Description<textarea name="description" rows={2} defaultValue={brand?.description ?? ""}/></label>
      <label>Sort order<input name="sort_order" type="number" defaultValue={brand?.sort_order ?? 0}/></label>
      <ImageField
        key={`${brand?.id ?? "new"}-${saves}`}
        name="logo_url"
        bucket="brand-logos"
        folder="brands"
        label="Brand logo"
        hint="PNG, JPEG, WebP or SVG up to 2 MB"
        defaultValue={brand?.logo_url}
      />
      <label className="check"><input type="checkbox" name="is_featured" defaultChecked={brand?.is_featured ?? false}/> Featured brand</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save brand"}</button>
    </form>
  );
}

export function DeleteBrand({ brandId }: { brandId: string }) {
  const [, action, pending] = useActionState(deleteBrand, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="brandId" value={brandId}/>
      <button className="remove-link" disabled={pending}>{pending ? "…" : "Remove"}</button>
    </form>
  );
}

export function TaxClassForm({ taxClass }: {
  taxClass?: { id: string; name: string; hsn_code: string | null; rate_percent: number; is_inclusive: boolean };
}) {
  const [state, action, pending] = useActionState(saveTaxClass, EMPTY);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {taxClass && <input type="hidden" name="taxClassId" value={taxClass.id}/>}
      <div className="two-inputs">
        <label>Name<input name="name" defaultValue={taxClass?.name ?? ""} placeholder="GST 28% — Batteries" required/></label>
        <label>HSN code<input name="hsn_code" defaultValue={taxClass?.hsn_code ?? ""} placeholder="8507"/></label>
      </div>
      <label>Rate (%)<input name="rate_percent" type="number" step="0.01" min="0" max="100" defaultValue={taxClass?.rate_percent ?? ""} required/></label>
      <label className="check"><input type="checkbox" name="is_inclusive" defaultChecked={taxClass?.is_inclusive ?? true}/> Prices include this tax</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save tax class"}</button>
    </form>
  );
}

export function DeleteTaxClass({ taxClassId }: { taxClassId: string }) {
  const [, action, pending] = useActionState(deleteTaxClass, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="taxClassId" value={taxClassId}/>
      <button className="remove-link" disabled={pending}>{pending ? "…" : "Remove"}</button>
    </form>
  );
}

export function ZoneForm({ zone }: {
  zone?: { id: string; name: string; country: string; states: string[]; pincodes: string[]; is_active: boolean; sort_order: number };
}) {
  const [state, action, pending] = useActionState(saveShippingZone, EMPTY);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {zone && <input type="hidden" name="zoneId" value={zone.id}/>}
      <div className="two-inputs">
        <label>Zone name<input name="name" defaultValue={zone?.name ?? ""} required/></label>
        <label>Country<input name="country" defaultValue={zone?.country ?? "India"}/></label>
      </div>
      <label>States <small>comma separated</small>
        <input name="states" defaultValue={zone?.states.join(", ") ?? ""} placeholder="Karnataka, Tamil Nadu"/>
      </label>
      <label>Pincodes <small>comma separated; leave blank to make this the catch-all zone</small>
        <textarea name="pincodes" rows={2} defaultValue={zone?.pincodes.join(", ") ?? ""} placeholder="560001, 560002"/>
      </label>
      <label>Sort order<input name="sort_order" type="number" defaultValue={zone?.sort_order ?? 0}/></label>
      <label className="check"><input type="checkbox" name="is_active" defaultChecked={zone?.is_active ?? true}/> Active</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save zone"}</button>
    </form>
  );
}

export function RateForm({ zoneId, rate }: {
  zoneId: string;
  rate?: { id: string; name: string; kind: string; amount: number; free_above_value: number | null; hazmat_surcharge: number; delivery_estimate: string | null; is_active: boolean };
}) {
  const [state, action, pending] = useActionState(saveShippingRate, EMPTY);
  return (
    <form action={action} className="admin-inline-form">
      <Feedback state={state}/>
      <input type="hidden" name="zoneId" value={zoneId}/>
      {rate && <input type="hidden" name="rateId" value={rate.id}/>}
      <div className="variant-grid">
        <input name="name" defaultValue={rate?.name ?? ""} placeholder="Rate name" required/>
        <select name="kind" defaultValue={rate?.kind ?? "flat"}>
          <option value="flat">Flat</option>
          <option value="weight_slab">Weight slab</option>
          <option value="free_above">Free above</option>
        </select>
        <input name="amount" type="number" step="0.01" min="0" defaultValue={rate?.amount ?? 0} placeholder="Amount"/>
        <input name="free_above_value" type="number" step="0.01" min="0" defaultValue={rate?.free_above_value ?? ""} placeholder="Free above"/>
        <input name="hazmat_surcharge" type="number" step="0.01" min="0" defaultValue={rate?.hazmat_surcharge ?? 0} placeholder="Hazmat"/>
        <input name="delivery_estimate" defaultValue={rate?.delivery_estimate ?? ""} placeholder="2-4 business days"/>
        <label className="check"><input type="checkbox" name="is_active" defaultChecked={rate?.is_active ?? true}/> Active</label>
        <button className="row-action" disabled={pending}>{pending ? "…" : "Save"}</button>
      </div>
    </form>
  );
}

export function SettingsForm({ store, checkout }: {
  store: Record<string, unknown>; checkout: Record<string, unknown>;
}) {
  const [state, action, pending] = useActionState(saveStoreSettings, EMPTY);
  const s = (key: string) => String(store[key] ?? "");
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      <fieldset>
        <legend>Store</legend>
        <div className="two-inputs">
          <label>Store name<input name="store_name" defaultValue={s("name") || "BatteryBooking"}/></label>
          <label>City<input name="store_city" defaultValue={s("city") || "Bengaluru"}/></label>
        </div>
        <div className="two-inputs">
          <label>Phone<input name="store_phone" defaultValue={s("phone")}/></label>
          <label>Email<input name="store_email" type="email" defaultValue={s("email")}/></label>
        </div>
        <label>Address<textarea name="store_address" rows={2} defaultValue={s("address")}/></label>
        <label>Business hours<input name="store_hours" defaultValue={s("hours")} placeholder="Mon–Sat, 9:00–19:00"/></label>
      </fieldset>
      <fieldset>
        <legend>Checkout</legend>
        <label>Minimum order value (₹)<input name="min_order_value" type="number" min="0" defaultValue={String(checkout.min_order_value ?? 0)}/></label>
        <label className="check"><input type="checkbox" name="cod_enabled" defaultChecked={checkout.cod_enabled !== false}/> Offer cash on delivery</label>
        <label className="check"><input type="checkbox" name="maintenance_mode" defaultChecked={checkout.maintenance_mode === true}/> Maintenance mode</label>
      </fieldset>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

export function CmsPageForm({ page }: {
  page?: { id: string; slug: string; title: string; content: string | null; meta_title: string | null; meta_description: string | null; is_published: boolean };
}) {
  const [state, action, pending] = useActionState(saveCmsPage, EMPTY);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {page && <input type="hidden" name="pageId" value={page.id}/>}
      <div className="two-inputs">
        <label>Slug<input name="slug" defaultValue={page?.slug ?? ""} placeholder="about" required/></label>
        <label>Title<input name="title" defaultValue={page?.title ?? ""} required/></label>
      </div>
      <label>Content<textarea name="content" rows={8} defaultValue={page?.content ?? ""}/></label>
      <div className="two-inputs">
        <label>Meta title<input name="meta_title" defaultValue={page?.meta_title ?? ""}/></label>
        <label>Meta description<input name="meta_description" defaultValue={page?.meta_description ?? ""}/></label>
      </div>
      <label className="check"><input type="checkbox" name="is_published" defaultChecked={page?.is_published ?? false}/> Published</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save page"}</button>
    </form>
  );
}

export function FaqForm({ faq }: {
  faq?: { id: string; category: string; question: string; answer: string; sort_order: number; is_active: boolean };
}) {
  const [state, action, pending] = useActionState(saveFaq, EMPTY);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {faq && <input type="hidden" name="faqId" value={faq.id}/>}
      <div className="two-inputs">
        <label>Category<input name="category" defaultValue={faq?.category ?? "General"}/></label>
        <label>Sort order<input name="sort_order" type="number" defaultValue={faq?.sort_order ?? 0}/></label>
      </div>
      <label>Question<input name="question" defaultValue={faq?.question ?? ""} required/></label>
      <label>Answer<textarea name="answer" rows={3} defaultValue={faq?.answer ?? ""} required/></label>
      <label className="check"><input type="checkbox" name="is_active" defaultChecked={faq?.is_active ?? true}/> Visible</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save FAQ"}</button>
    </form>
  );
}

export function BannerForm({ banner }: {
  banner?: { id: string; placement: string; heading: string | null; subheading: string | null; cta_text: string | null; cta_link: string | null; image_url: string | null; sort_order: number; is_active: boolean };
}) {
  const [state, action, pending] = useActionState(saveBanner, EMPTY);
  const saves = useSavedCount(pending, !!state.message);
  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {banner && <input type="hidden" name="bannerId" value={banner.id}/>}
      <div className="two-inputs">
        <label>Placement
          <select name="placement" defaultValue={banner?.placement ?? "home_hero"}>
            <option value="home_hero">Home hero</option>
            <option value="home_promo">Home promo</option>
            <option value="category">Category</option>
            <option value="checkout">Checkout</option>
          </select>
        </label>
        <label>Sort order<input name="sort_order" type="number" defaultValue={banner?.sort_order ?? 0}/></label>
      </div>
      <label>Heading<input name="heading" defaultValue={banner?.heading ?? ""}/></label>
      <label>Subheading<input name="subheading" defaultValue={banner?.subheading ?? ""}/></label>
      <div className="two-inputs">
        <label>Button text<input name="cta_text" defaultValue={banner?.cta_text ?? ""}/></label>
        <label>Button link<input name="cta_link" defaultValue={banner?.cta_link ?? ""}/></label>
      </div>
      <ImageField
        key={`${banner?.id ?? "new"}-${saves}`}
        name="image_url"
        bucket="banners"
        folder="banners"
        label="Banner image"
        hint="PNG, JPEG, WebP or AVIF up to 8 MB"
        defaultValue={banner?.image_url}
      />
      <label className="check"><input type="checkbox" name="is_active" defaultChecked={banner?.is_active ?? true}/> Active</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : "Save banner"}</button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Serviceable pincodes
// ---------------------------------------------------------------------------

export function PincodeForm({ pincode, onSuccess }: {
  pincode?: {
    id: string; pincode: string; area_name: string | null; city: string;
    state: string; is_active: boolean; delivery_estimate: string | null;
  };
  onSuccess?: (msg: string) => void;
}) {
  const [state, action, pending] = useActionState(savePincode, EMPTY);
  const saves = useSavedCount(pending, !!state.message);

  useEffect(() => {
    if (state.message && onSuccess) onSuccess(state.message);
  }, [saves, state.message, onSuccess]);

  return (
    <form action={action} className="admin-form">
      <Feedback state={state}/>
      {pincode && <input type="hidden" name="pincodeId" value={pincode.id}/>}
      <div className="two-inputs">
        <label>Pincode<input name="pincode" inputMode="numeric" maxLength={6} defaultValue={pincode?.pincode ?? ""} placeholder="560001" required/></label>
        <label>Area name<input name="area_name" defaultValue={pincode?.area_name ?? ""} placeholder="Koramangala"/></label>
      </div>
      <div className="two-inputs">
        <label>City<input name="city" defaultValue={pincode?.city ?? "Bengaluru"}/></label>
        <label>State<input name="state" defaultValue={pincode?.state ?? "Karnataka"}/></label>
      </div>
      <label>Delivery estimate<input name="delivery_estimate" defaultValue={pincode?.delivery_estimate ?? "Same day / next day"} placeholder="Same day / next day"/></label>
      <label className="check"><input type="checkbox" name="is_active" defaultChecked={pincode?.is_active ?? true}/> Active — delivery available</label>
      <button className="button button-dark" disabled={pending}>{pending ? "Saving…" : pincode ? "Update pincode" : "Add pincode"}</button>
    </form>
  );
}

export function DeletePincode({ pincodeId }: { pincodeId: string }) {
  const [state, action, pending] = useActionState(deletePincode, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="pincodeId" value={pincodeId}/>
      <button className="remove-link" disabled={pending} title={state.error ?? "Remove this pincode"}>
        {pending ? "…" : "Remove"}
      </button>
    </form>
  );
}

export function PincodeToggle({ pincodeId, isActive }: { pincodeId: string; isActive: boolean }) {
  const [, action, pending] = useActionState(togglePincode, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="pincodeId" value={pincodeId}/>
      <input type="hidden" name="is_active" value={isActive ? "0" : "1"}/>
      <button className="reset-link" disabled={pending} title={isActive ? "Deactivate" : "Activate"}>
        {pending ? "…" : isActive ? "Deactivate" : "Activate"}
      </button>
    </form>
  );
}
