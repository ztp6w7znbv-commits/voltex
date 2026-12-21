"use client";

import { useState } from "react";
import Link from "next/link";
import { UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function CustomOrderPage() {
  const [garmentType, setGarmentType] = useState("Heavyweight Hoodie");
  const [size, setSize] = useState("L");
  const [colorPreference, setColorPreference] = useState("Washed Black");
  const [fabricPreference, setFabricPreference] = useState("450 GSM Cotton Fleece");
  const [quantity, setQuantity] = useState(1);
  const [budget, setBudget] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestNumber, setRequestNumber] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please sign in to submit a custom clothing request.");
        setSubmitting(false);
        return;
      }

      let referenceImageUrl: string | null = null;

      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          setError("Reference image must be 5 MB or smaller.");
          setSubmitting(false);
          return;
        }
        const ext = file.name.split(".").pop() || "png";
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("custom-designs")
          .upload(path, file, { upsert: false });

        if (uploadError) {
          setError(`Image upload failed: ${uploadError.message}`);
          setSubmitting(false);
          return;
        }

        const { data: urlData } = supabase.storage
          .from("custom-designs")
          .getPublicUrl(path);
        referenceImageUrl = urlData.publicUrl;
      }

      const res = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          garmentType,
          size,
          colorPreference,
          fabricPreference,
          quantity: Number(quantity),
          budget: budget ? Number(budget) : null,
          description,
          referenceImageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit custom request.");
        setSubmitting(false);
        return;
      }

      setRequestNumber(data.customOrder.request_number);
    } catch {
      setError("Unexpected error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  }

  if (requestNumber) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="border border-zinc-800 bg-[#121212] p-10">
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-400">Request Logged</p>
          <h1 className="mt-2 text-2xl font-bold uppercase text-white">#{requestNumber}</h1>
          <p className="mt-4 text-sm text-zinc-300">
            Your custom design commission has been submitted to the VOLTEX Atelier team. Track quotes
            and production status inside your customer dashboard.
          </p>
          <Link
            href="/account"
            className="mt-6 inline-block bg-zinc-100 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-[#080808]"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">Bespoke Commissions</p>
      <h1 className="mt-2 text-3xl font-bold uppercase text-white">Custom Clothing Request</h1>
      <p className="mt-2 text-sm text-zinc-400">
        Submit your garment specifications and upload a reference design image (stored securely in
        Supabase Storage).
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-5 border border-zinc-800 bg-[#121212] p-6 sm:p-8"
      >
        {error && (
          <div className="border border-red-900 bg-red-950/60 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs uppercase tracking-wider text-zinc-400">Garment Type</label>
            <input
              required
              value={garmentType}
              onChange={(e) => setGarmentType(e.target.value)}
              className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-zinc-400">Size</label>
            <input
              required
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-zinc-400">Colorway</label>
            <input
              required
              value={colorPreference}
              onChange={(e) => setColorPreference(e.target.value)}
              className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-zinc-400">Fabric</label>
            <input
              value={fabricPreference}
              onChange={(e) => setFabricPreference(e.target.value)}
              className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-zinc-400">Quantity</label>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-zinc-400">
              Target Budget (USD, optional)
            </label>
            <input
              type="number"
              min={1}
              step="0.01"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g. 220"
              className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-zinc-400">
            Design Brief & Measurements
          </label>
          <textarea
            required
            rows={4}
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe print placement, embroidery, fit, hardware, or custom sizing..."
            className="mt-1.5 w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-wider text-zinc-400">
            Reference Image Upload (PNG/JPG/WEBP, max 5MB)
          </label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-3 border border-dashed border-zinc-700 bg-[#080808] px-4 py-6 text-sm text-zinc-400 hover:border-zinc-500">
            <UploadCloud className="h-5 w-5" />
            <span>{file ? file.name : "Click to upload reference artwork or sketch"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-zinc-100 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] hover:bg-white disabled:opacity-50"
        >
          {submitting ? "Uploading & Submitting..." : "Submit Custom Request"}
        </button>
      </form>
    </div>
  );
}
