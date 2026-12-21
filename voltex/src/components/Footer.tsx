import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-zinc-900 bg-[#080808] text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <p className="text-lg font-bold tracking-[0.28em] text-white">VOLTEX</p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-500">
            Architectural streetwear, small-batch outerwear, and bespoke garment commissions crafted for longevity.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-200">
            Collections
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/shop" className="hover:text-white">All Products</Link></li>
            <li><Link href="/shop?category=outerwear" className="hover:text-white">Outerwear</Link></li>
            <li><Link href="/shop?category=tops" className="hover:text-white">Tops & Knitwear</Link></li>
            <li><Link href="/shop?category=accessories" className="hover:text-white">Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-200">
            Client Services
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/custom-order" className="hover:text-white">Custom Clothing Request</Link></li>
            <li><Link href="/account" className="hover:text-white">Order History & Tracking</Link></li>
            <li><Link href="/checkout" className="hover:text-white">Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-200">
            Portal
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/auth/login" className="hover:text-white">Customer Sign In</Link></li>
            <li><Link href="/auth/register" className="hover:text-white">Create Account</Link></li>
            <li><Link href="/admin" className="hover:text-white">Administrator Console</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-900 px-4 py-5 text-center text-xs text-zinc-600">
        © {new Date().getFullYear()} VOLTEX. All rights reserved.
      </div>
    </footer>
  );
}
