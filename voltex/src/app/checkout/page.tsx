"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { formatCurrency } from "@/lib/utils";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();

  const [shippingName, setShippingName] = useState("");
  const [shippingEmail, setShippingEmail] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("Brazil");
  const [notes, setNotes] = useState("");

  const [discountInput, setDiscountInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [discountMsg, setDiscountMsg] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(null);

  const discountAmount = appliedDiscount?.discountAmount ?? 0;
  const shippingCost = subtotal - discountAmount >= 250 || items.length === 0 ? 0 : 18;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingCost);

  async function handleValidateDiscount() {
    setDiscountMsg(null);
    if (!discountInput.trim()) return;

    const res = await fetch("/api/discounts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: discountInput.trim(), subtotal }),
    });
    const data = await res.json();

    if (!res.ok) {
      setAppliedDiscount(null);
      setDiscountMsg(data.error || "Invalid discount code.");
      return;
    }

    setAppliedDiscount({ code: data.code, discountAmount: data.discountAmount });
    setDiscountMsg(`Applied ${data.code}: -${formatCurrency(data.discountAmount)}`);
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        })),
        discountCode: appliedDiscount?.code ?? null,
        shippingName,
        shippingEmail,
        shippingPhone,
        shippingAddress,
        shippingCity,
        shippingPostalCode,
        shippingCountry,
        notes,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not submit order.");
      setSubmitting(false);
      return;
    }

    clearCart();
    setCreatedOrderNumber(data.order.order_number);
    setSubmitting(false);
  }

  if (createdOrderNumber) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="border border-zinc-800 bg-[#121212] p-10">
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-400">Order Recorded</p>
          <h1 className="mt-2 text-3xl font-bold uppercase text-white">
            #{createdOrderNumber}
          </h1>
          <p className="mt-4 text-sm text-zinc-300">
            Your order is saved with status{" "}
            <strong className="text-white">pending_payment</strong>. Because no live payment
            gateway is connected yet, no card has been charged. You can track this order inside
            your customer dashboard.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <button
              type="button"
              onClick={() => router.push("/account")}
              className="bg-zinc-100 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-[#080808]"
            >
              View My Orders
            </button>
            <Link
              href="/shop"
              className="border border-zinc-700 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold uppercase text-white">Your Bag is Empty</h1>
        <p className="mt-2 text-sm text-zinc-400">Add items from the catalog before checking out.</p>
        <Link
          href="/shop"
          className="mt-6 inline-block bg-zinc-100 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-[#080808]"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold uppercase tracking-tight text-white">Checkout</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        <form
          onSubmit={handleSubmitOrder}
          className="space-y-5 border border-zinc-800 bg-[#121212] p-6 lg:col-span-2"
        >
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300">
            Shipping Details
          </h2>

          {error && (
            <div className="border border-red-900 bg-red-950/60 p-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="Full Name"
              value={shippingName}
              onChange={(e) => setShippingName(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
            <input
              required
              type="email"
              placeholder="Email Address"
              value={shippingEmail}
              onChange={(e) => setShippingEmail(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
            <input
              required
              placeholder="Phone / WhatsApp"
              value={shippingPhone}
              onChange={(e) => setShippingPhone(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
            <input
              required
              placeholder="Country"
              value={shippingCountry}
              onChange={(e) => setShippingCountry(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <input
            required
            placeholder="Street Address, Number, Apt"
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            className="w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="City / State"
              value={shippingCity}
              onChange={(e) => setShippingCity(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
            <input
              required
              placeholder="Postal Code"
              value={shippingPostalCode}
              onChange={(e) => setShippingPostalCode(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
            />
          </div>

          <textarea
            rows={3}
            placeholder="Delivery notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white focus:border-zinc-500 focus:outline-none"
          />

          <p className="border border-zinc-800 bg-[#0d0d0d] p-3 text-xs text-zinc-400">
            Note: Placing this order reserves inventory with status{" "}
            <strong className="text-zinc-200">pending_payment</strong>. No fake payment is processed.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-zinc-100 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] hover:bg-white disabled:opacity-50"
          >
            {submitting ? "Submitting Order..." : `Place Order — ${formatCurrency(finalTotal)}`}
          </button>
        </form>

        <aside className="space-y-6 border border-zinc-800 bg-[#121212] p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300">
            Order Summary
          </h2>

          <div className="space-y-3 border-b border-zinc-800 pb-4">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-medium text-white">
                    {item.name} × {item.quantity}
                  </p>
                  <p className="text-zinc-500">
                    {item.size} / {item.color}
                  </p>
                </div>
                <span className="text-zinc-200">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wider text-zinc-400">
              Discount Code (try VOLTEX10)
            </label>
            <div className="flex gap-2">
              <input
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="Enter code"
                className="flex-1 border border-zinc-800 bg-[#080808] px-3 py-2 text-xs uppercase text-white focus:border-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleValidateDiscount}
                className="border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs uppercase text-white hover:border-zinc-500"
              >
                Apply
              </button>
            </div>
            {discountMsg && <p className="text-xs text-zinc-300">{discountMsg}</p>}
          </div>

          <div className="space-y-2 border-t border-zinc-800 pt-4 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span>−{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-400">
              <span>Shipping</span>
              <span>{shippingCost === 0 ? "Free" : formatCurrency(shippingCost)}</span>
            </div>
            <div className="flex justify-between border-t border-zinc-800 pt-2 text-base font-semibold text-white">
              <span>Total</span>
              <span>{formatCurrency(finalTotal)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
