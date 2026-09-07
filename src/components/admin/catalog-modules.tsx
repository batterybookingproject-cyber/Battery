import Link from "next/link";
import { AdminShell, AdminEmpty, money } from "./shell";
import {
  ProductForm, ArchiveProduct, VariantForm, DeleteVariant, SpecForm, DeleteSpec,
  CategoryForm, BrandForm, DeleteBrand, TaxClassForm, DeleteTaxClass, DeleteCategory, ZoneForm, RateForm, SettingsForm,
  CmsPageForm, FaqForm, BannerForm, Expandable, PincodeForm, DeletePincode, PincodeToggle,
} from "./catalog-forms";
import { ImageUpload, ImageControls } from "./fitment-forms";
import {
  getProductForEdit, getProductFormOptions, getAdminCategories, getAdminBrands,
  getTaxClasses, getShippingZones, getStoreSettings, getCmsPages, getFaqs, getBanners,
  getServiceablePincodes,
} from "@/lib/admin/catalog-queries";
import { TableFilter } from "./forms";

// ---------------------------------------------------------------------------
// Product editor
// ---------------------------------------------------------------------------

export async function AdminProductNew() {
  const options = await getProductFormOptions();
  return <AdminShell title="Catalogue" actions={<Link className="button button-light" href="/admin/products">All products</Link>}>
    <div className="editor-layout">
      <div className="editor-main"><ProductForm options={options}/></div>
      <div className="editor-side">
        <div className="admin-panel">
          <h3>Before you start</h3>
          <p className="admin-hint">
            Create categories, brands and tax classes first so they can be picked here.
            A product saves as a draft until you set it active.
          </p>
        </div>
      </div>
    </div>
  </AdminShell>;
}

export async function AdminProductEdit({ id }: { id: string }) {
  const [product, options] = await Promise.all([getProductForEdit(id), getProductFormOptions()]);

  if (!product) {
    return <AdminShell title="Catalogue">
      <AdminEmpty title="Product not found" hint="It may have been removed, or the database is not connected."/>
    </AdminShell>;
  }

  // Resolve the category slug from the already-fetched options list
  // (avoids a separate DB join on the products query).
  const categorySlug = options.categories.find(c => c.id === product.category_id)?.slug ?? null;

  // Categories that don't use vehicle fitment — no need to add fitment data.
  const NO_FITMENT_SLUGS = ["inverter-batteries", "solar-batteries", "generator-batteries"];
  const isNoFitment = categorySlug ? NO_FITMENT_SLUGS.includes(categorySlug) : false;


  return <AdminShell title="Catalogue" actions={<>
    <Link className="button button-light" href={`/products/${product.slug}`}>View</Link>
    <Link className="button button-light" href="/admin/products">All products</Link>
  </>}>
    <div className="editor-layout">
      <div className="editor-main">
        <ProductForm product={product} options={options}/>
      </div>

      <div className="editor-side">
        <div className="admin-panel">
          <h3>Variants</h3>
          {product.product_variants.length === 0
            ? <p className="admin-hint">No variants yet.</p>
            : product.product_variants.map(v => (
                <div className="side-row" key={v.id}>
                  <div><b>{v.variant_name}</b><small>{v.sku} · {money(v.price)} · {v.stock_quantity} in stock</small></div>
                  <DeleteVariant productId={product.id} variantId={v.id}/>
                </div>
              ))}
          <Expandable label="Add a variant">
            <VariantForm productId={product.id}/>
          </Expandable>
        </div>

        <div className="admin-panel">
          <h3>Specifications</h3>
          {(() => {
            // For no-fitment categories, hide the fitment group spec — it doesn't apply.
            const isFitmentKey = (k: string) => { const lc = k.toLowerCase(); return lc === "case" || lc === "fitment group"; };
            const visibleSpecs = isNoFitment
              ? product.product_specifications.filter(s => !isFitmentKey(s.spec_key))
              : product.product_specifications;
            return visibleSpecs.length === 0
              ? <p className="admin-hint">No specifications yet. These power the filters and the comparison table.</p>
              : visibleSpecs
                  .slice().sort((a, b) => a.display_order - b.display_order)
                  .map(s => (
                    <div className="side-row" key={s.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <DeleteSpec productId={product.id} specId={s.id}/>
                      </div>
                      <SpecForm productId={product.id} spec={s}/>
                    </div>
                  ));
          })()}
          {isNoFitment && product.product_specifications.some(s => { const lc = s.spec_key.toLowerCase(); return lc === "case" || lc === "fitment group"; }) && (
            <p className="admin-hint" style={{ color: "var(--color-warning, #b45309)", marginBottom: 8 }}>
              ⚠ This product has a &ldquo;Fitment Group&rdquo; spec which doesn&apos;t apply to {categorySlug?.replace("-batteries", "")} batteries. You can delete it.
            </p>
          )}
          <Expandable label="Add a specification">
            <SpecForm productId={product.id}/>
          </Expandable>
        </div>

        <div className="admin-panel">
          <h3>Images</h3>
          {product.product_images.length === 0
            ? <p className="admin-hint">No images yet. The first one you upload becomes the main image.</p>
            : product.product_images
                .slice()
                .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
                .map(i => (
                  <div className="side-row image-row" key={i.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.url} alt={i.alt_text} width={54} height={44} className="image-thumb"/>
                    <div>
                      <b>{i.is_primary ? "Main image" : `Image ${i.sort_order + 1}`}</b>
                      <small>{i.alt_text || "No alt text"}</small>
                    </div>
                    <ImageControls productId={product.id} imageId={i.id} isPrimary={i.is_primary}/>
                  </div>
                ))}
          <Expandable label="Upload an image"><ImageUpload productId={product.id}/></Expandable>
        </div>

        {isNoFitment ? (
          <div className="admin-panel">
            <h3>Vehicle fitment</h3>
            <p className="admin-hint">
              This product is in a <b>no-fitment</b> category (inverter, solar or generator). Vehicle fitment does not apply — customers browse by capacity and brand, not by vehicle model.
            </p>
          </div>
        ) : null}

        <div className="admin-panel">
          <h3>Danger zone</h3>
          <p className="admin-hint">Archiving hides the product from the storefront but keeps order history intact.</p>
          <ArchiveProduct productId={product.id}/>
        </div>
      </div>
    </div>
  </AdminShell>;
}


// ---------------------------------------------------------------------------
// Taxonomy
// ---------------------------------------------------------------------------

export async function AdminCategories() {
  const categories = await getAdminCategories();
  const byId = new Map(categories.map(c => [c.id, c.name]));

  return <AdminShell title="Categories">
    {categories.length === 0
      ? <AdminEmpty title="No categories" hint="Add your first category below."/>
      : (
        <div className="admin-panel">
          <div className="data-table full-table category-table">
            <div className="data-row labels" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}><span>Image</span><span>Name</span><span>Slug</span><span>Parent</span><span>Order</span><span>Visible</span><span>Actions</span></div>
            {categories.map(c => (
              <div className="data-row" key={c.id} style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
                <span>
                  {c.image_url
                    ? <img className="image-thumb" src={c.image_url} alt="" width={40} height={32}/>
                    : <i className="thumb-empty" aria-hidden="true"/>}
                </span>
                <span>{c.name}</span><span>{c.slug}</span>
                <span>{c.parent_id ? byId.get(c.parent_id) ?? "—" : "Top level"}</span>
                <span>{c.sort_order}</span>
                <span>{c.is_active ? "yes" : "no"}</span>
                <span><DeleteCategory categoryId={c.id} /></span>
              </div>
            ))}
          </div>
        </div>
      )}

    <div className="admin-panel">
      <h2>Add or edit a category</h2>
      <CategoryForm parents={categories.map(c => ({ id: c.id, name: c.name }))}/>
      {categories.map(c => (
        <div className="edit-block" key={c.id}>
          <Expandable label={`Edit ${c.name}`}>
            <CategoryForm category={c} parents={categories.map(p => ({ id: p.id, name: p.name }))}/>
          </Expandable>
        </div>
      ))}
    </div>
  </AdminShell>;
}

export async function AdminBrands() {
  const brands = await getAdminBrands();
  return <AdminShell title="Brands">
    {brands.length === 0
      ? <AdminEmpty title="No brands" hint="Add your first brand below."/>
      : (
        <div className="admin-panel">
          <div className="data-table brand-table">
            <div className="data-row labels" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}><span>Logo</span><span>Name</span><span>Slug</span><span>Featured</span><span>Order</span><span>Actions</span></div>
            {brands.map(b => (
              <div className="data-row" key={b.id} style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
                <span>
                  {b.logo_url
                    ? <img className="logo-thumb" src={b.logo_url} alt="" width={40} height={32}/>
                    : <i className="thumb-empty" aria-hidden="true"/>}
                </span>
                <span>{b.name}</span><span>{b.slug}</span>
                <span>{b.is_featured ? "yes" : "no"}</span><span>{b.sort_order}</span>
                <span><DeleteBrand brandId={b.id} /></span>
              </div>
            ))}
          </div>
        </div>
      )}

    <div className="admin-panel">
      <h2>Add or edit a brand</h2>
      <BrandForm/>
      {brands.map(b => (
        <div className="edit-block" key={b.id}>
          <Expandable label={`Edit ${b.name}`}><BrandForm brand={b}/></Expandable>
        </div>
      ))}
    </div>
  </AdminShell>;
}

export async function AdminTax() {
  const classes = await getTaxClasses();
  return <AdminShell title="Tax">
    {classes.length === 0
      ? <AdminEmpty title="No tax classes" hint="Add a GST class so products can be priced correctly."/>
      : (
        <div className="admin-panel">
          <div className="data-table">
            <div className="data-row labels" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}><span>Name</span><span>HSN</span><span>Rate</span><span>Pricing</span><span>Actions</span></div>
            {classes.map(t => (
              <div className="data-row" key={t.id} style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
                <span>{t.name}</span><span>{t.hsn_code ?? "—"}</span>
                <span>{t.rate_percent}%</span><span>{t.is_inclusive ? "inclusive" : "exclusive"}</span>
                <span><DeleteTaxClass taxClassId={t.id} /></span>
              </div>
            ))}
          </div>
        </div>
      )}

    <div className="admin-panel">
      <h2>Add or edit a tax class</h2>
      <TaxClassForm/>
      {classes.map(t => (
        <div className="edit-block" key={t.id}>
          <Expandable label={`Edit ${t.name}`}><TaxClassForm taxClass={t}/></Expandable>
        </div>
      ))}
    </div>
  </AdminShell>;
}

export async function AdminShipping() {
  const zones = await getShippingZones();
  return <AdminShell title="Shipping">
    {zones.length === 0 && <AdminEmpty title="No shipping zones" hint="Add a zone below so checkout can quote delivery."/>}

    {zones.map(zone => (
      <div className="admin-panel" key={zone.id}>
        <div className="panel-heading">
          <h2>{zone.name}</h2>
          <span>{zone.is_active ? "active" : "inactive"} · {zone.pincodes.length ? `${zone.pincodes.length} pincodes` : "catch-all"}</span>
        </div>

        <div className="data-table full-table">
          <div className="data-row labels"><span>Rate</span><span>Type</span><span>Amount</span><span>Free above</span><span>Estimate</span></div>
          {zone.shipping_rates.length === 0
            ? <div className="data-row"><span>No rates yet</span><span/><span/><span/><span/></div>
            : zone.shipping_rates.map(r => (
                <div className="data-row" key={r.id}>
                  <span>{r.name}</span><span>{r.kind.replace(/_/g, " ")}</span>
                  <span>{money(r.amount)}</span>
                  <span>{r.free_above_value ? money(r.free_above_value) : "—"}</span>
                  <span>{r.delivery_estimate ?? "—"}</span>
                </div>
              ))}
        </div>

        <Expandable label="Add a rate"><RateForm zoneId={zone.id}/></Expandable>
        <div className="edit-block">
          <Expandable label={`Edit ${zone.name}`}><ZoneForm zone={zone}/></Expandable>
        </div>
      </div>
    ))}

    <div className="admin-panel">
      <h2>Add a zone</h2>
      <ZoneForm/>
    </div>
  </AdminShell>;
}

export async function AdminSettings() {
  const settings = await getStoreSettings();
  return <AdminShell title="Settings">
    <div className="admin-panel">
      <h2>Store settings</h2>
      <p className="admin-hint">
        Payment and email credentials live in environment variables, never in the database —
        set them in .env.local or your hosting dashboard.
      </p>
      <SettingsForm store={settings.store ?? {}} checkout={settings.checkout ?? {}}/>
    </div>
  </AdminShell>;
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

export async function AdminContent() {
  const [pages, faqs, banners] = await Promise.all([getCmsPages(), getFaqs(), getBanners()]);

  return <AdminShell title="Content">
    <div className="admin-panel">
      <div className="panel-heading"><h2>Banners</h2></div>
      {banners.length === 0
        ? <p className="admin-hint">No banners yet.</p>
        : banners.map(b => (
            <div className="side-row" key={b.id}>
              <div><b>{b.heading ?? b.placement}</b><small>{b.placement.replace(/_/g, " ")} · {b.is_active ? "active" : "hidden"}</small></div>
              <Expandable label="Edit"><BannerForm banner={b}/></Expandable>
            </div>
          ))}
      <Expandable label="Add a banner"><BannerForm/></Expandable>
    </div>

    <div className="admin-panel">
      <div className="panel-heading"><h2>Static pages</h2></div>
      {pages.length === 0
        ? <p className="admin-hint">No pages yet.</p>
        : pages.map(p => (
            <div className="side-row" key={p.id}>
              <div><b>{p.title}</b><small>/{p.slug} · {p.is_published ? "published" : "draft"}</small></div>
              <Expandable label="Edit"><CmsPageForm page={p}/></Expandable>
            </div>
          ))}
      <Expandable label="Add a page"><CmsPageForm/></Expandable>
    </div>

    <div className="admin-panel">
      <div className="panel-heading"><h2>FAQs</h2></div>
      {faqs.length === 0
        ? <p className="admin-hint">No FAQs yet.</p>
        : faqs.map(f => (
            <div className="side-row" key={f.id}>
              <div><b>{f.question}</b><small>{f.category} · {f.is_active ? "visible" : "hidden"}</small></div>
              <Expandable label="Edit"><FaqForm faq={f}/></Expandable>
            </div>
          ))}
      <Expandable label="Add an FAQ"><FaqForm/></Expandable>
    </div>
  </AdminShell>;
}

// ---------------------------------------------------------------------------
// Serviceable pincodes
// ---------------------------------------------------------------------------

export async function AdminPincodes({ query }: { query?: string }) {
  const pincodes = await getServiceablePincodes({ query });
  const active = pincodes.filter(p => p.is_active).length;

  return <AdminShell title="Pincodes">
    <div className="inventory-banner">
      <span>📍</span>
      <div>
        <b>{pincodes.length} {pincodes.length === 1 ? "pincode" : "pincodes"} configured, {active} active.</b>
        <p>Only active pincodes will show as deliverable on the product page. Customers entering an unlisted pincode see &ldquo;Not deliverable to this pincode.&rdquo;</p>
      </div>
    </div>

    <TableFilter action="/admin/pincodes" placeholder="Search by pincode, area or city" currentQuery={query}/>

    {pincodes.length === 0 && !query
      ? <AdminEmpty title="No pincodes yet" hint="Add your first serviceable pincode below."/>
      : pincodes.length === 0
        ? <AdminEmpty title="No matches" hint={`Nothing found for "${query}". Try a different search.`}/>
        : (
      <div className="admin-panel">
        <div className="data-table full-table">
          <div className="data-row labels" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
            <span>Pincode</span><span>Area</span><span>City</span><span>State</span>
            <span>Delivery</span><span>Status</span><span>Actions</span>
          </div>
          {pincodes.map(pin => (
            <div className="data-row" key={pin.id} style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
              <span><b>{pin.pincode}</b></span>
              <span>{pin.area_name ?? "—"}</span>
              <span>{pin.city}</span>
              <span>{pin.state}</span>
              <span>{pin.delivery_estimate ?? "—"}</span>
              <span>{pin.is_active ? "✅ Active" : "⛔ Inactive"}</span>
              <span className="row-actions">
                <PincodeToggle pincodeId={pin.id} isActive={pin.is_active}/>
                <DeletePincode pincodeId={pin.id}/>
              </span>
            </div>
          ))}
        </div>
      </div>
    )}

    <div className="admin-panel">
      <h2>Add a pincode</h2>
      <PincodeForm/>
    </div>

    {pincodes.length > 0 && (
      <div className="admin-panel">
        <h2>Edit pincodes</h2>
        {pincodes.map(pin => (
          <div className="edit-block" key={pin.id}>
            <Expandable label={`Edit ${pin.pincode}${pin.area_name ? ` — ${pin.area_name}` : ""}`}>
              <PincodeForm pincode={pin}/>
            </Expandable>
          </div>
        ))}
      </div>
    )}
  </AdminShell>;
}
