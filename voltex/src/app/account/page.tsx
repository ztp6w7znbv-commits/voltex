"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { CustomOrder, Order, Profile } from "@/types/database";
import { formatCurrency } from "@/lib/utils";

export default function AccountDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/auth/login?next=/account");
        return;
      }

      const [profileRes, ordersRes, customRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
          .from("orders")
          .select("*, order_items(*)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("custom_orders")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      setProfile(profileRes.data as Profile | null);
      setOrders((ordersRes.data ?? []) as Order[]);
      setCustomOrders((customRes.data ?? []) as CustomOrder[]);
      setLoading(false);
    }

    load();
  }, [router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-zinc-400">
        Loading your VOLTEX account...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">Customer Dashboard</p>
          <h1 className="mt-1 text-3xl font-bold uppercase text-white">
            {profile?.full_name || "VOLTEX Client"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">{profile?.email}</p>
        </div>
        <div className="flex gap-3">
          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className="border border-zinc-600 bg-zinc-900 px-4 py-2 text-xs uppercase tracking-widest text-white"
            >
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="border border-zinc-800 px-4 py-2 text-xs uppercase tracking-widest text-zinc-300 hover:border-zinc-500 hover:text-white"
          >
            Sign Out
          </button>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-semibold uppercase tracking-wide text-white">
          Order History & Tracking
        </h2>
        {orders.length === 0 ? (
          <div className="mt-4 border border-zinc-800 bg-[#121212] p-8 text-sm text-zinc-400">
            No orders yet.{" "}
            <Link href="/shop" className="text-white underline">
              Explore the catalog
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="border border-zinc-800 bg-[#121212] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
                  <div>
                    <p className="text-sm font-semibold text-white">#{order.order_number}</p>
                    <p className="text-xs text-zinc-500">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] uppercase tracking-wider text-zinc-200">
                      {order.status.replace("_", " ")}
                    </span>
                    <span className="text-sm font-semibold text-white">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>

                {order.tracking_code && (
                  <p className="mt-3 text-xs text-zinc-300">
                    Tracking Code:{" "}
                    <span className="font-mono text-white">{order.tracking_code}</span>
                  </p>
                )}

                <div className="mt-3 space-y-1 text-xs text-zinc-400">
                  {order.order_items?.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.product_name} ({item.selected_size} / {item.selected_color}) ×{" "}
                        {item.quantity}
                      </span>
                      <span>{formatCurrency(item.unit_price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold uppercase tracking-wide text-white">
            Custom Clothing Requests
          </h2>
          <Link
            href="/custom-order"
            className="text-xs uppercase tracking-widest text-zinc-300 underline hover:text-white"
          >
            + New Request
          </Link>
        </div>

        {customOrders.length === 0 ? (
          <div className="mt-4 border border-zinc-800 bg-[#121212] p-8 text-sm text-zinc-400">
            You have not submitted any custom design commissions yet.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {customOrders.map((req) => (
              <div key={req.id} className="border border-zinc-800 bg-[#121212] p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">#{req.request_number}</p>
                    <p className="text-xs text-zinc-400">
                      {req.garment_type} · {req.size} · {req.color_preference}
                    </p>
                  </div>
                  <span className="border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] uppercase text-zinc-200">
                    {req.status.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-3 text-xs text-zinc-300">{req.description}</p>
                {req.quoted_price && (
                  <p className="mt-2 text-xs text-emerald-400">
                    Atelier Quote: {formatCurrency(req.quoted_price)}
                  </p>
                )}
                {req.admin_notes && (
                  <p className="mt-1 text-xs text-zinc-400">Notes: {req.admin_notes}</p>
                )}
                {req.reference_image_url && (
                  <a
                    href={req.reference_image_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-xs text-zinc-300 underline hover:text-white"
                  >
                    View Uploaded Reference →
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
