import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

  return profile?.role === "admin" ? user : null;
}

const UpdateCustomOrderSchema = z.object({
  id: z.string().uuid(),
  status: z.enum([
    "submitted",
    "reviewing",
    "quoted",
    "approved",
    "in_production",
    "completed",
    "rejected",
  ]),
  quotedPrice: z.number().nonnegative().nullable().optional(),
  adminNotes: z.string().trim().max(1000).optional(),
});

export async function PATCH(request: Request) {
  const adminUser = await requireAdmin();
  if (!adminUser) return NextResponse.json({ error: "Forbidden." }, { status: 403 });

  const body = await request.json();
  const parsed = UpdateCustomOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid custom order update." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("custom_orders")
    .update({
      status: parsed.data.status,
      quoted_price: parsed.data.quotedPrice ?? null,
      admin_notes: parsed.data.adminNotes ?? "",
    })
    .eq("id", parsed.data.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ customOrder: data });
}
