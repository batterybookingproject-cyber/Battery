"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { uploadInlineImage, type InlineBucket } from "@/lib/admin/media-actions";

/**
 * Counts successful saves, for use as part of a `key` on fields that hold their
 * own state.
 *
 * React clears the native inputs after an action, but a component holding a
 * value in useState keeps it, so a picked image would carry over into the next
 * record typed into the same blank form. Changing the key remounts the field,
 * which is deterministic — unlike depending on the form's reset event, which
 * proved unreliable in practice.
 *
 * It deliberately only counts saves that succeeded: incrementing on a failed
 * save would throw away an upload the person still needs after fixing, say, a
 * missing name.
 */
export function useSavedCount(pending: boolean, saved: boolean): number {
  const [count, setCount] = useState(0);
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending && saved) setCount(n => n + 1);
    wasPending.current = pending;
  }, [pending, saved]);

  return count;
}

/**
 * A single-image field that uploads to Supabase Storage instead of asking for
 * a pasted URL.
 *
 * The action is called imperatively rather than through a form action: these
 * fields live inside the category, brand and banner forms, and a nested form is
 * invalid HTML. The uploaded URL is held in a hidden input under the original
 * field name, so the surrounding form saves exactly what it always did.
 */
export function ImageField({
  name,
  bucket,
  folder,
  label,
  hint,
  defaultValue,
}: {
  name: string;
  bucket: InlineBucket;
  folder: string;
  label: string;
  hint: string;
  defaultValue?: string | null;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const picker = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // Secondary safeguard, for an explicit form reset. Clearing after a save is
  // handled by the caller changing this component's key (see useSavedCount) —
  // React's post-action reset did not reliably clear this field on its own.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const onReset = () => { setUrl(defaultValue ?? ""); setError(""); };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultValue]);

  function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    const body = new FormData();
    body.set("bucket", bucket);
    body.set("folder", folder);
    body.set("file", file);

    start(async () => {
      const result = await uploadInlineImage(body);
      if (result.error) setError(result.error);
      else if (result.url) setUrl(result.url);
      // Let the same file be re-picked after a failure.
      if (picker.current) picker.current.value = "";
    });
  }

  return (
    <div className="image-field" ref={root}>
      <span className="image-field-label">{label}</span>

      {/* What the surrounding form actually submits. */}
      <input type="hidden" name={name} value={url}/>

      <div className="image-field-body">
        {/* Plain img, matching the product thumbnails alongside. next/image
            would work — next.config allows the Supabase public storage path —
            but there is nothing to optimise in a 72px admin preview. */}
        {url
          ? <img className="image-field-preview" src={url} alt="" width={72} height={72}/>
          : <span className="image-field-empty" aria-hidden="true">No image</span>}

        <div className="image-field-controls">
          <button
            type="button"
            className="button button-light"
            onClick={() => picker.current?.click()}
            disabled={pending}
          >
            {pending ? "Uploading…" : url ? "Replace image" : "Upload image"}
          </button>

          {url && !pending && (
            <button type="button" className="quick-reset" onClick={() => { setUrl(""); setError(""); }}>
              Remove
            </button>
          )}

          <small>{hint}</small>
        </div>
      </div>

      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={event => choose(event.target.files?.[0])}
      />

      {error && <small className="image-field-error" role="alert">{error}</small>}
    </div>
  );
}
