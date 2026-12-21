import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";
import { ProductCard } from "@/components/ProductCard";

export const revalidate = 60;

export default async function HomePage() {
  const supabase = await createClient();
  const { data: featured } = await supabase
    .from("products")
    .select("*, categories(*)")
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(4);

  const products = (featured ?? []) as Product[];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-zinc-900 bg-[#080808]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="relative mx-auto flex min-h-[72vh] max-w-7xl flex-col justify-end px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
            Autumn / Winter Edition
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold uppercase tracking-tight text-white sm:text-6xl">
            VOLTEX Collection
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            Curated monochrome silhouettes, heavy-gauge textiles, and bespoke custom garments built for precision.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/shop"
              className="bg-zinc-100 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] transition hover:bg-white"
            >
              Shop Now
            </Link>
            <Link
              href="/custom-order"
              className="border border-zinc-600 bg-[#121212]/90 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:border-zinc-200"
            >
              Request Custom Piece
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">Featured Drop</p>
            <h2 className="mt-1 text-2xl font-bold uppercase tracking-wide text-white">
              Core Essentials
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300 underline-offset-4 hover:text-white hover:underline"
          >
            View All Catalog →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      <section className="border-t border-zinc-900 bg-[#101010]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-zinc-400">Made to Spec</p>
            <h2 className="mt-2 text-2xl font-bold uppercase text-white">
              VOLTEX Custom Atelier
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-400">
              Upload your reference artwork, specify fabrics and measurements, and track production directly from your dashboard.
            </p>
          </div>
          <Link
            href="/custom-order"
            className="border border-zinc-200 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-zinc-100 hover:text-[#080808]"
          >
            Start Custom Request
          </Link>
        </div>
      </section>
    </div>
  );
}
