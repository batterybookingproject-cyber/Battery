import Link from "next/link";
import { Icon, Eyebrow, Breadcrumb, ProductCard } from "@/components/ui";
import { ProductGallery } from "@/components/product/gallery";
import { BuyBox, PincodeCheck } from "@/components/product/buy-box";
import { ProductReviews } from "@/components/product/reviews";
import { getRelatedProducts, type ProductDetailData } from "@/lib/catalog/detail";
import { getSessionUser } from "@/lib/auth/session";
import { getWishlistSlugs } from "@/lib/account/queries";
import { getCompareSlugs } from "@/lib/catalog/compare";
import { WishlistButton } from "@/components/account/forms";
import { CompareButton } from "@/components/compare-controls";

/**
 * Product detail (documentation section 8.2). A server component: everything
 * is read here and the interactive pieces receive it as props.
 */
export async function ProductDetail({ product }: { product: ProductDetailData }) {
  const [related, user, saved, comparing] = await Promise.all([
    getRelatedProducts(product.slug, product.categorySlug),
    getSessionUser(),
    getWishlistSlugs(),
    getCompareSlugs(),
  ]);

  const inStock = product.variants.some(v => v.stock > 0);

  return <main className="page-wrap product-page-new">
    <Breadcrumb items={[product.category, product.title]}/>

    <section className="product-detail-new">
      <ProductGallery images={product.images} tone={product.tone} title={product.title}/>

      <div className="product-detail-copy">
        <Eyebrow>{product.category} · {inStock ? "IN STOCK" : "OUT OF STOCK"}</Eyebrow>
        <div className="detail-title-row">
          <h1>{product.title}</h1>
          <WishlistButton slug={product.slug} saved={saved.has(product.slug)}/>
        </div>
        {product.brand && <p className="detail-brand">by {product.brand}</p>}

        {product.ratingCount > 0 && (
          <p className="rating">
            ★ {product.ratingAverage.toFixed(1)}{" "}
            <u>{product.ratingCount} {product.ratingCount === 1 ? "review" : "reviews"}</u>
          </p>
        )}

        <div className="detail-price">
          <strong>{product.priceLabel}</strong>
          {product.comparePriceLabel && <del>{product.comparePriceLabel}</del>}
          {product.discountLabel && <b>{product.discountLabel}</b>}
        </div>
        <small>Inclusive of all taxes.{product.coreCharge > 0 && " Exchange value applies when you return the old battery."}</small>

        <BuyBox
          variants={product.variants}
          coreCharge={product.coreCharge}
          priceWithoutExchange={product.priceWithoutExchangeLabel}
        />

        <PincodeCheck/>

        <div className="detail-compare">
          <CompareButton slug={product.slug} active={comparing.includes(product.slug)} wide/>
          {comparing.length > 1 && (
            <Link className="text-link" href="/compare">
              Compare {comparing.length} batteries <Icon name="arrow" size={14}/>
            </Link>
          )}
        </div>

        <div className="product-assurances">
          <span><Icon name="truck" size={16}/> Free delivery</span>
          <span><Icon name="shield" size={16}/> {product.warrantyMonths} months warranty</span>
          <span><Icon name="bolt" size={16}/> Certified installation</span>
        </div>

        {product.isHazmat && (
          <p className="hazmat-note">
            <Icon name="shield" size={13}/> Regulated goods — some couriers and delivery regions are restricted.
          </p>
        )}

        {product.documents.length > 0 && (
          <ul className="datasheet-list">
            {product.documents.map(doc => (
              <li key={doc.url}>
                <a href={doc.url} target="_blank" rel="noreferrer">
                  <Icon name="arrow" size={14}/> {doc.title} <small>({doc.type})</small>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>

    <section className="product-detail-lower">
      <div>
        <Eyebrow>RELIABLE EVERYDAY POWER</Eyebrow>
        <h2>Made for the moments<br/>you cannot put on hold.</h2>
        <p>{product.description ?? "Every BatteryBooking battery is genuine, performance-checked and supported with simple installation and exchange options."}</p>

        {product.fitment.length > 0 && (
          <div className="fitment-list">
            <h3>Fits these vehicles</h3>
            <ul>
              {product.fitment.slice(0, 12).map((f, i) => (
                <li key={i}>{f.make} {f.model}{f.variant ? ` · ${f.variant}` : ""}{f.years ? ` · ${f.years}` : ""}</li>
              ))}
            </ul>
            {product.fitment.length > 12 && (
              <p><Link href="/battery-finder">Check your exact vehicle in the finder →</Link></p>
            )}
          </div>
        )}
      </div>

      <div className="spec-table">
        <h3>Technical specifications</h3>
        {product.specs.length > 0
          ? product.specs.map(spec => (
              <div key={spec.key}><span>{spec.key}</span><b>{spec.value}</b></div>
            ))
          : <div><span>Specifications</span><b>To be published</b></div>}
        <div><span>Warranty</span><b>{product.warrantyMonths} months</b></div>
        <div><span>Installation</span><b>Included in Bengaluru</b></div>
        <div><span>Old battery exchange</span><b>{product.coreCharge > 0 ? "Available" : "Not applicable"}</b></div>
      </div>
    </section>

    <section className="content-section reviews-section">
      <Eyebrow>WHAT OWNERS SAY</Eyebrow>
      <h2>Reviews</h2>
      <ProductReviews
        slug={product.slug}
        reviews={product.reviews}
        average={product.ratingAverage}
        count={product.ratingCount}
        breakdown={product.ratingBreakdown}
        canReview={product.canReview}
        hasReviewed={product.hasReviewed}
        signedIn={Boolean(user)}
      />
    </section>

    {related.length > 0 && (
      <section className="content-section related-section">
        <Eyebrow>YOU MIGHT ALSO CONSIDER</Eyebrow>
        <h2>Related batteries</h2>
        <div className="battery-product-grid">
          {related.map(p => (
            <ProductCard key={p.slug} product={p} saved={saved.has(p.slug)} comparing={comparing.includes(p.slug)}/>
          ))}
        </div>
      </section>
    )}
  </main>;
}
