import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/types/database";
import { ProductCard } from "@/components/ProductCard";

export const revalidate = 30;

interface ShopPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    inStock?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const categorySlug = (params.category ?? "").trim();
  const sort = params.sort ?? "newest";
  const inStockOnly = params.inStock === "true";

  const supabase = await createClient();

  const { data: categoriesData } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });
  const categories = (categoriesData ?? []) as Category[];

  let query = supabase
    .from("products")
    .select("*, categories!inner(*)")
    .eq("is_active", true);

  if (categorySlug) {
    query = query.eq("categories.slug", categorySlug);
  }

  if (q) {
    query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
  }

  if (inStockOnly) {
    query = query.gt("stock_quantity", 0);
  }

  if (sort === "price_asc") {
    query = query.order("price", { ascending: true });
  } else if (sort === "price_desc") {
    query = query.order("price", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data: productsData } = await query;
  const products = (productsData ?? []) as Product[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-zinc-800 pb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">VOLTEX Archive</p>
        <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight text-white">
          Product Catalog
        </h1>
      </div>

      <form
        method="GET"
        className="mt-8 grid gap-4 border border-zinc-800 bg-[#121212] p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search pieces..."
          className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none lg:col-span-2"
        />

        <select
          name="category"
          defaultValue={categorySlug}
          className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-zinc-200 focus:border-zinc-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          name="sort"
          defaultValue={sort}
          className="border border-zinc-800 bg-[#080808] px-3.5 py-2.5 text-sm text-zinc-200 focus:border-zinc-500 focus:outline-none"
        >
          <option value="newest">Sort: Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>

        <button
          type="submit"
          className="bg-zinc-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#080808] hover:bg-white"
        >
          Apply Filters
        </button>

        <label className="flex items-center gap-2 text-xs text-zinc-400 sm:col-span-2 lg:col-span-5">
          <input
            type="checkbox"
            name="inStock"
            value="true"
            defaultChecked={inStockOnly}
            className="h-4 w-4 accent-zinc-100"
          />
          Show only in-stock items
          {(q || categorySlug || inStockOnly) && (
            <Link href="/shop" className="ml-auto text-zinc-300 underline hover:text-white">
              Reset Filters
            </Link>
          )}
        </label>
      </form>

      <p className="mt-6 text-xs uppercase tracking-widest text-zinc-500">
        {products.length} {products.length === 1 ? "Item" : "Items"} Found
      </p>

      {products.length === 0 ? (
        <div className="mt-8 border border-zinc-800 bg-[#121212] p-12 text-center">
          <p className="text-sm text-zinc-400">No products matched your current filter criteria.</p>
          <Link
            href="/shop"
            className="mt-4 inline-block border border-zinc-700 px-5 py-2.5 text-xs uppercase tracking-widest text-white"
          >
            Clear Filters
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
