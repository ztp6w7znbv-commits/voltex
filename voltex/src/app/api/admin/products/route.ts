import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return null;
  return user;
}

const CreateProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(3000),
  price: z.number().nonnegative(),
  compareAtPrice: z.number().nonnegative().nullable().optional(),
  stockQuantity: z.number().int().nonnegative(),
  categoryId: z.string().uuid().nullable().optional(),
  sizes: z.array(z.string().trim().min(1)).min(1),
  colors: z.array(z.string().trim().min(1)).min(1),
  imageUrl: z.string().url(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

const UpdateProductSchema = z.object({
  id: z.string().uuid(),
  stockQuantity: z.number().int().nonnegative().optional(),
  price: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export async function POST(request: Request) {
  const adminUser = await requireAdmin();
  if (!adminUser) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const body = await request.json();
  const parsed = CreateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product data." }, { status: 400 });
  }

  const admin = createAdminClient();
  const uniqueSlug = `${slugify(parsed.data.name)}-${Math.random().toString(36).slice(2, 6)}`;

  const { data, error } = await admin
    .from("products")
    .insert({
      name: parsed.data.name,
      slug: uniqueSlug,
      description: parsed.data.description,
      price: parsed.data.price,
      compare_at_price: parsed.data.compareAtPrice ?? null,
      stock_quantity: parsed.data.stockQuantity,
      category_id: parsed.data.categoryId ?? null,
      sizes: parsed.data.sizes,
      colors: parsed.data.colors,
      image_url: parsed.data.imageUrl,
      is_featured: parsed.data.isFeatured ?? false,
      is_active: parsed.data.isActive ?? true,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const adminUser = await requireAdmin();
  if (!adminUser) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const body = await request.json();
  const parsed = UpdateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.stockQuantity !== undefined) updates.stock_quantity = parsed.data.stockQuantity;
  if (parsed.data.price !== undefined) updates.price = parsed.data.price;
  if (parsed.data.isActive !== undefined) updates.is_active = parsed.data.isActive;
  if (parsed.data.isFeatured !== undefined) updates.is_featured = parsed.data.isFeatured;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("products")
    .update(updates)
    .eq("id", parsed.data.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ product: data });
}
