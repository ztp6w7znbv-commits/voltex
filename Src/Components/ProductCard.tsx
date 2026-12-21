"use client";

import Link from "next/link";
import type { Product } from "@/types/database";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/context/CartContext";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  function handleQuickAdd() {
    if (product.stock_quantity <= 0) return;
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image_url: product.image_url,
      size: product.sizes[0] || "M",
      color: product.colors[0] || "Black",
      quantity: 1,
      stock_quantity: product.stock_quantity,
    });
  }

  return (
    <article className="group flex flex-col justify-between border border-zinc-800/90 bg-[#121212] transition hover:border-zinc-600">
      <div>
        <Link href={`/product/${product.slug}`} className="block overflow-hidden bg-zinc-950">
          <img
            src={product.image_url}
            alt={product.name}
            className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <Link
              href={`/product/${product.slug}`}
              className="text-sm font-semibold uppercase tracking-wide text-white hover:underline"
            >
              {product.name}
            </Link>
            {product.stock_quantity <= 0 && (
              <span className="border border-zinc-700 px-1.5 py-0.5 text-[10px] uppercase text-zinc-400">
                Sold Out
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <span className="font-medium text-zinc-100">{formatCurrency(product.price)}</span>
            {product.compare_at_price && (
              <span className="text-xs text-zinc-500 line-through">
                {formatCurrency(product.compare_at_price)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pb-4">
        <button
          type="button"
          disabled={product.stock_quantity <= 0}
          onClick={handleQuickAdd}
          className="w-full border border-zinc-700 bg-[#181818] py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-100 transition hover:border-zinc-100 hover:bg-zinc-100 hover:text-[#080808] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {product.stock_quantity > 0 ? "Add to Bag" : "Out of Stock"}
        </button>
      </div>
    </article>
  );
}
