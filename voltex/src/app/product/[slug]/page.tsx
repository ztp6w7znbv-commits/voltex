import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";
import { formatCurrency } from "@/lib/utils";
import { AddToCartButton } from "@/components/AddToCartButton";

export const revalidate = 30;

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("products")
    .select("*, categories(*)")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!data) notFound();

  const product = data as Product;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/shop"
        className="text-xs uppercase tracking-[0.2em] text-zinc-400 hover:text-white"
      >
        ← Back to Catalog
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-2">
        <div className="border border-zinc-800 bg-[#121212]">
          <img
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/5] w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-center space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-zinc-500">
              {product.categories?.name ?? "VOLTEX Edition"}
            </p>
            <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-4 flex items-center gap-3">
              <span className="text-2xl font-semibold text-white">
                {formatCurrency(product.price)}
              </span>
              {product.compare_at_price && (
                <span className="text-base text-zinc-500 line-through">
                  {formatCurrency(product.compare_at_price)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">{product.description}</p>

          <div className="border-y border-zinc-800 py-4 text-xs uppercase tracking-wider text-zinc-400">
            Inventory Status:{" "}
            <span className="text-zinc-100">
              {product.stock_quantity > 0
                ? `${product.stock_quantity} units available`
                : "Sold Out"}
            </span>
          </div>

          <AddToCartButton product={product} />
        </div>
      </div>
    </div>
  );
}
