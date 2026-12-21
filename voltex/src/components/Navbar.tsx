"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag, User, Menu, X, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { itemCount, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUserEmail(user?.email ?? null);
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        setIsAdmin(profile?.role === "admin");
      } else {
        setIsAdmin(false);
      }
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#080808]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="text-xl font-bold tracking-[0.28em] text-white hover:text-zinc-300"
          >
            VOLTEX
          </Link>
          <nav className="hidden items-center gap-6 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400 md:flex">
            <Link href="/shop" className="transition hover:text-white">
              Catalog
            </Link>
            <Link href="/shop?category=outerwear" className="transition hover:text-white">
              Outerwear
            </Link>
            <Link href="/custom-order" className="transition hover:text-white">
              Custom Atelier
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          {isAdmin && (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs uppercase tracking-wider text-zinc-100 transition hover:border-zinc-500 sm:inline-flex"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}

          <Link
            href={userEmail ? "/account" : "/auth/login"}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-300 transition hover:text-white"
            aria-label="Account"
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">{userEmail ? "Account" : "Sign In"}</span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex items-center gap-2 border border-zinc-800 bg-[#121212] px-3 py-1.5 text-xs uppercase tracking-wider text-zinc-100 transition hover:border-zinc-600"
            aria-label="Open Cart"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Bag</span>
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-[#080808]">
              {itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center p-1.5 text-zinc-300 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-zinc-800 bg-[#0d0d0d] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-xs font-medium uppercase tracking-[0.18em] text-zinc-300">
            <Link href="/shop" onClick={() => setMobileOpen(false)} className="py-1">
              Catalog
            </Link>
            <Link href="/shop?category=outerwear" onClick={() => setMobileOpen(false)} className="py-1">
              Outerwear
            </Link>
            <Link href="/custom-order" onClick={() => setMobileOpen(false)} className="py-1">
              Custom Atelier
            </Link>
            <Link href="/account" onClick={() => setMobileOpen(false)} className="py-1">
              Customer Dashboard
            </Link>
            {isAdmin && (
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="py-1 text-white">
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
