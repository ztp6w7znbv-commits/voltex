"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Category, CustomOrder, Order, Product, Profile } from "@/types/database";
import { formatCurrency } from "@/lib/utils";

type Tab = "overview" | "products" | "orders" | "customers" | "custom";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("120");
  const [stock, setStock] = useState("15");
  const [categoryId, setCategoryId] = useState("");
  const [imageUrl, setImageUrl] = useState(
    "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80"
  );

  const loadAll = useCallback(async () => {
    const supabase = createClient();
    const [pRes, cRes, oRes, uRes, coRes] = await Promise.all([
      supabase.from("products").select("*, categories(*)").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("name"),
      supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("custom_orders").select("*").order("created_at", { ascending: false }),
    ]);

    setProducts((pRes.data ?? []) as Product[]);
    setCategories((cRes.data ?? []) as Category[]);
    setOrders((oRes.data ?? []) as Order[]);
    setCustomers((uRes.data ?? []) as Profile[]);
    setCustomOrders((coRes.data ?? []) as CustomOrder[]);
  }, []);

  useEffect(() => {
    async function verifyAndLoad() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login?next=/admin");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        setAuthorized(false);
        setLoading(false);
        return;
      }

      setAuthorized(true);
      await loadAll();
      setLoading(false);
    }

    verifyAndLoad();
  }, [router, loadAll]);

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);

    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        price: Number(price),
        stockQuantity: Number(stock),
        categoryId: categoryId || null,
        sizes: ["S", "M", "L", "XL"],
        colors: ["Black"],
        imageUrl,
        isFeatured: false,
        isActive: true,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Failed to add product.");
      return;
    }

    setName("");
    setDescription("");
    setStatusMsg(`Created product "${data.product.name}".`);
    await loadAll();
  }

  async function handleStockChange(productId: string, nextStock: number) {
    await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: productId, stockQuantity: Math.max(0, nextStock) }),
    });
    await loadAll();
  }

  async function handleOrderUpdate(orderId: string, status: string, trackingCode: string) {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, status, trackingCode }),
    });
    if (res.ok) {
      setStatusMsg("Order updated.");
      await loadAll();
    }
  }

  async function handleCustomOrderUpdate(
    id: string,
    status: string,
    quotedPrice: number | null,
    adminNotes: string
  ) {
    const res = await fetch("/api/admin/custom-orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, quotedPrice, adminNotes }),
    });
    if (res.ok) {
      setStatusMsg("Custom request updated.");
      await loadAll();
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-zinc-400">
        Verifying administrator access...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="border border-red-900 bg-red-950/30 p-8">
          <h1 className="text-xl font-bold uppercase text-white">Access Denied</h1>
          <p className="mt-2 text-sm text-zinc-300">
            This console requires an account with role <code>admin</code> in Supabase.
          </p>
        </div>
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + Number(o.total), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-zinc-800 pb-6">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">VOLTEX Operations</p>
        <h1 className="mt-1 text-3xl font-bold uppercase text-white">Admin Dashboard</h1>
      </div>

      {statusMsg && (
        <div className="mt-4 border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs text-zinc-200">
          {statusMsg}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
        {(
          [
            ["overview", "Overview"],
            ["products", `Products & Inventory (${products.length})`],
            ["orders", `Orders (${orders.length})`],
            ["customers", `Customers (${customers.length})`],
            ["custom", `Custom Orders (${customOrders.length})`],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`border px-4 py-2 text-xs uppercase tracking-wider transition ${
              tab === key
                ? "border-zinc-100 bg-zinc-100 font-semibold text-[#080808]"
                : "border-zinc-800 bg-[#121212] text-zinc-300 hover:border-zinc-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-zinc-800 bg-[#121212] p-5">
            <p className="text-xs uppercase text-zinc-500">Order Volume</p>
            <p className="mt-2 text-2xl font-bold text-white">{formatCurrency(totalRevenue)}</p>
          </div>
          <div className="border border-zinc-800 bg-[#121212] p-5">
            <p className="text-xs uppercase text-zinc-500">Orders</p>
            <p className="mt-2 text-2xl font-bold text-white">{orders.length}</p>
          </div>
          <div className="border border-zinc-800 bg-[#121212] p-5">
            <p className="text-xs uppercase text-zinc-500">Active Products</p>
            <p className="mt-2 text-2xl font-bold text-white">{products.length}</p>
          </div>
          <div className="border border-zinc-800 bg-[#121212] p-5">
            <p className="text-xs uppercase text-zinc-500">Custom Requests</p>
            <p className="mt-2 text-2xl font-bold text-white">{customOrders.length}</p>
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className="mt-8 space-y-8">
          <form
            onSubmit={handleCreateProduct}
            className="grid gap-4 border border-zinc-800 bg-[#121212] p-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <h2 className="text-xs font-semibold uppercase tracking-widest text-white sm:col-span-2 lg:col-span-3">
              Add New Product
            </h2>
            <input
              required
              placeholder="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="number"
              step="0.01"
              placeholder="Price (USD)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <input
              required
              type="number"
              placeholder="Stock Qty"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-zinc-200"
            >
              <option value="">Category (optional)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Image URL"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white sm:col-span-2"
            />
            <textarea
              required
              placeholder="Product description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border border-zinc-800 bg-[#080808] px-3 py-2 text-sm text-white sm:col-span-2 lg:col-span-3"
              rows={2}
            />
            <button
              type="submit"
              className="bg-zinc-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#080808]"
            >
              Create Product
            </button>
          </form>

          <div className="overflow-x-auto border border-zinc-800 bg-[#121212]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 bg-[#0d0d0d] uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Inventory</th>
                  <th className="px-4 py-3">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-white">{p.name}</td>
                    <td className="px-4 py-3 text-zinc-300">{formatCurrency(p.price)}</td>
                    <td className="px-4 py-3 text-zinc-200">{p.stock_quantity}</td>
                    <td className="px-4 py-3 space-x-2">
                      <button
                        type="button"
                        onClick={() => handleStockChange(p.id, p.stock_quantity - 1)}
                        className="border border-zinc-700 px-2 py-1 hover:bg-zinc-800"
                      >
                        −1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStockChange(p.id, p.stock_quantity + 5)}
                        className="border border-zinc-700 px-2 py-1 hover:bg-zinc-800"
                      >
                        +5
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="border border-zinc-800 bg-[#121212] p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">#{order.order_number}</p>
                  <p className="text-zinc-400">
                    {order.shipping_name} · {order.shipping_email} · {order.shipping_city}
                  </p>
                </div>
                <p className="text-sm font-semibold text-white">{formatCurrency(order.total)}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <select
                  defaultValue={order.status}
                  onChange={(e) =>
                    handleOrderUpdate(order.id, e.target.value, order.tracking_code ?? "")
                  }
                  className="border border-zinc-700 bg-[#080808] px-3 py-1.5 text-zinc-100"
                >
                  <option value="pending_payment">pending_payment</option>
                  <option value="confirmed">confirmed</option>
                  <option value="in_production">in_production</option>
                  <option value="shipped">shipped</option>
                  <option value="delivered">delivered</option>
                  <option value="cancelled">cancelled</option>
                </select>
                <input
                  defaultValue={order.tracking_code ?? ""}
                  placeholder="Tracking code (blur to save)"
                  onBlur={(e) => handleOrderUpdate(order.id, order.status, e.target.value)}
                  className="border border-zinc-700 bg-[#080808] px-3 py-1.5 text-white"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "customers" && (
        <div className="mt-8 overflow-x-auto border border-zinc-800 bg-[#121212]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-[#0d0d0d] uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 text-white">{c.full_name || "—"}</td>
                  <td className="px-4 py-3 text-zinc-300">{c.email}</td>
                  <td className="px-4 py-3 uppercase text-zinc-400">{c.role}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "custom" && (
        <div className="mt-8 space-y-4">
          {customOrders.map((req) => (
            <div key={req.id} className="border border-zinc-800 bg-[#121212] p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">#{req.request_number}</p>
                  <p className="text-zinc-400">
                    {req.garment_type} · {req.size} · {req.color_preference} · Qty {req.quantity}
                  </p>
                  <p className="mt-2 text-zinc-300">{req.description}</p>
                </div>
                {req.reference_image_url && (
                  <a
                    href={req.reference_image_url}
                    target="_blank"
                    rel="noreferrer"
                    className="border border-zinc-700 px-3 py-1.5 text-zinc-200 hover:bg-zinc-800"
                  >
                    View Reference
                  </a>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <select
                  defaultValue={req.status}
                  onChange={(e) =>
                    handleCustomOrderUpdate(
                      req.id,
                      e.target.value,
                      req.quoted_price,
                      req.admin_notes ?? ""
                    )
                  }
                  className="border border-zinc-700 bg-[#080808] px-3 py-1.5 text-zinc-100"
                >
                  <option value="submitted">submitted</option>
                  <option value="reviewing">reviewing</option>
                  <option value="quoted">quoted</option>
                  <option value="approved">approved</option>
                  <option value="in_production">in_production</option>
                  <option value="completed">completed</option>
                  <option value="rejected">rejected</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  defaultValue={req.quoted_price ?? ""}
                  placeholder="Quote USD (blur to save)"
                  onBlur={(e) =>
                    handleCustomOrderUpdate(
                      req.id,
                      req.status,
                      e.target.value ? Number(e.target.value) : null,
                      req.admin_notes ?? ""
                    )
                  }
                  className="border border-zinc-700 bg-[#080808] px-3 py-1.5 text-white"
                />
                <input
                  defaultValue={req.admin_notes ?? ""}
                  placeholder="Admin notes (blur to save)"
                  onBlur={(e) =>
                    handleCustomOrderUpdate(req.id, req.status, req.quoted_price, e.target.value)
                  }
                  className="flex-1 border border-zinc-700 bg-[#080808] px-3 py-1.5 text-white"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
