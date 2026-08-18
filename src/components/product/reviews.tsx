"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/ui";
import { submitReview, type DetailState } from "@/lib/catalog/detail-actions";
import type { DetailReview } from "@/lib/catalog/detail";

const EMPTY: DetailState = {};

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Rating summary, review list and the submission form (section 8.2). */
export function ProductReviews({
  slug, reviews, average, count, breakdown, canReview, hasReviewed, signedIn,
}: {
  slug: string;
  reviews: DetailReview[];
  average: number;
  count: number;
  breakdown: { stars: number; count: number }[];
  canReview: boolean;
  hasReviewed: boolean;
  signedIn: boolean;
}) {
  const [state, action, pending] = useActionState(submitReview, EMPTY);
  const [open, setOpen] = useState(false);

  return (
    <div className="reviews-block">
      <div className="reviews-summary">
        <div>
          <b>{count ? average.toFixed(1) : "—"}</b>
          <span className="rating">{stars(Math.round(average))}</span>
          <small>{count} {count === 1 ? "review" : "reviews"}</small>
        </div>
        {count > 0 && (
          <ul className="rating-bars">
            {breakdown.map(row => (
              <li key={row.stars}>
                <span>{row.stars}★</span>
                <i><em style={{ width: `${count ? (row.count / count) * 100 : 0}%` }}/></i>
                <small>{row.count}</small>
              </li>
            ))}
          </ul>
        )}
      </div>

      {state.message && <p className="auth-alert auth-alert-ok" role="status">{state.message}</p>}

      {!state.message && (
        hasReviewed ? <p className="admin-hint">You have already reviewed this battery.</p>
        : !signedIn ? <p className="admin-hint">Sign in to leave a review.</p>
        : !canReview ? <p className="admin-hint">You can review this once a delivered order includes it.</p>
        : !open ? <button className="button button-light" onClick={() => setOpen(true)}>Write a review</button>
        : (
          <form action={action} className="address-form">
            {state.error && <p className="auth-alert auth-alert-error" role="alert">{state.error}</p>}
            <input type="hidden" name="slug" value={slug}/>
            <label>Rating
              <select name="rating" defaultValue="5">
                {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{stars(n)} — {n}</option>)}
              </select>
            </label>
            <label>Headline<input name="title" placeholder="Sums it up in a few words"/></label>
            <label>Your review<textarea name="body" rows={4} placeholder="How has it performed?" required/></label>
            <div className="address-actions">
              <button className="button button-dark" disabled={pending}>
                {pending ? "Sending…" : "Submit review"} <Icon name="arrow" size={15}/>
              </button>
              <button type="button" className="reset-link" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        )
      )}

      {reviews.length > 0 && (
        <ul className="review-list">
          {reviews.map(review => (
            <li key={review.id}>
              <div>
                <span className="rating">{stars(review.rating)}</span>
                {review.isVerified && <em className="verified-flag"><Icon name="check" size={11}/> Verified purchase</em>}
              </div>
              {review.title && <b>{review.title}</b>}
              {review.body && <p>{review.body}</p>}
              <small>{review.author} · {shortDate(review.createdAt)}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
