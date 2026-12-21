"use client";

import { useState } from "react";
import type { Product } from "@/types/database";
import { useCart } from "@/context/CartContext";
import { formatCurrency } from "@/lib/utils";

export function AddToCartButton({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || "M");
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || "Black");
  const [quantity, setQuantity] = useState(1);

  function handleAdd() {
    if (product.stock_quantity <= 0) return;
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      image_url: product.image_url,
      size: selectedSize,
      color: selectedColor,
      quantity,
      stock_quantity: product.stock_quantity,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
          Size
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {product.sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={`min-w-[48px] border px-3 py-2 text-xs font-medium uppercase transition ${
                selectedSize === size
                  ? "border-zinc-100 bg-zinc-100 text-[#080808]"
                  : "border-zinc-800 bg-[#121212] text-zinc-300 hover:border-zinc-600"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
          Colorway
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {product.colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setSelectedColor(color)}
              className={`border px-3.5 py-2 text-xs font-medium uppercase transition ${
                selectedColor === color
                  ? "border-zinc-100 bg-zinc-100 text-[#080808]"
                  : "border-zinc-800 bg-[#121212] text-zinc-300 hover:border-zinc-600"
              }`}
            >
              {color}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="inline-flex items-center border border-zinc-800 bg-[#121212]">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-3 text-sm text-zinc-300 hover:text-white"
          >
            −
          </button>
          <span className="px-4 text-sm font-medium">{quantity}</span>
          <button
            type="button"
            onClick={() =>
              setQuantity((q) => Math.min(Math.max(1, product.stock_quantity), q + 1))
            }
            className="px-3 py-3 text-sm text-zinc-300 hover:text-white"
          >
            +
          </button>
        </div>

        <button
          type="button"
          disabled={product.stock_quantity <= 0}
          onClick={handleAdd}
          className="flex-1 bg-zinc-100 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {product.stock_quantity > 0
            ? `Add to Bag — ${formatCurrency(Number(product.price) * quantity)}`
            : "Sold Out"}
        </button>
      </div>
    </div>
  );
}
