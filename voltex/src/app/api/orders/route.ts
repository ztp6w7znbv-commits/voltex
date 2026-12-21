import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateReferenceCode } from "@/lib/utils";

const OrderItemSchema = z.object({
  productId: z.string().uuid(),
  size: z.string().min(1).max(20),
  color: z.string().min(1).max(40),
  quantity: z.number().int().positive().max(25),
});

const CreateOrderSchema = z.object({
  items: z.array(OrderItemSchema).min(1),
  discountCode: z.string().trim().optional().nullable(),
  shippingName: z.string().trim().min(2).max(120),
  shippingEmail: z.string().email(),
  shippingPhone: z.string().trim().min(6).max(40),
  shippingAddress: z.string().trim().min(5).max(250),
  shippingCity: z.string().trim().min(2).max(100),
  shippingPostalCode: z.string().trim().min(3).max(30),
  shippingCountry: z.string().trim().min(2).max(80).default("Brazil"),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = CreateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all shipping fields.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const productIds = [...new Set(parsed.data.items.map((i) => i.productId))];

    const { data: products, error: productError } = await admin
      .from("products")
      .select("*")
      .in("id", productIds)
      .eq("is_active", true);

    if (productError || !products || products.length !== productIds.length) {
      return NextResponse.json({ error: "One or more products are unavailable." }, { status: 400 });
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const normalizedItems = [];

    for (const item of parsed.data.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json({ error: "Product not found." }, { status: 400 });
      }
      if (product.stock_quantity < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}. Only ${product.stock_quantity} left.` },
          { status: 400 }
        );
      }

      const lineTotal = Number(product.price) * item.quantity;
      subtotal += lineTotal;

      normalizedItems.push({
        product_id: product.id,
        product_name: product.name,
        product_image: product.image_url,
        unit_price: Number(product.price),
        quantity: item.quantity,
        selected_size: item.size,
        selected_color: item.color,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    let discountAmount = 0;
    let appliedCode: string | null = null;

    if (parsed.data.discountCode) {
      const code = parsed.data.discountCode.toUpperCase();
      const { data: discount } = await admin
        .from("discount_codes")
        .select("*")
        .eq("code", code)
        .eq("is_active", true)
        .maybeSingle();

      if (
        discount &&
        (!discount.expires_at || new Date(discount.expires_at) >= new Date()) &&
        (discount.max_uses === null || discount.uses_count < discount.max_uses) &&
        subtotal >= Number(discount.min_order_amount)
      ) {
        const raw =
          discount.discount_type === "percentage"
            ? (subtotal * Number(discount.discount_value)) / 100
            : Number(discount.discount_value);
        discountAmount = Math.min(subtotal, Number(raw.toFixed(2)));
        appliedCode = discount.code;

        await admin
          .from("discount_codes")
          .update({ uses_count: discount.uses_count + 1 })
          .eq("id", discount.id);
      }
    }

    const shippingCost = subtotal - discountAmount >= 250 ? 0 : 18;
    const total = Number((subtotal - discountAmount + shippingCost).toFixed(2));
    const orderNumber = generateReferenceCode("VTX");

    const { data: createdOrder, error: orderError } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        status: "pending_payment",
        subtotal,
        discount_code: appliedCode,
        discount_amount: discountAmount,
        shipping_cost: shippingCost,
        total,
        shipping_name: parsed.data.shippingName,
        shipping_email: parsed.data.shippingEmail,
        shipping_phone: parsed.data.shippingPhone,
        shipping_address: parsed.data.shippingAddress,
        shipping_city: parsed.data.shippingCity,
        shipping_postal_code: parsed.data.shippingPostalCode,
        shipping_country: parsed.data.shippingCountry,
        notes: parsed.data.notes ?? "",
      })
      .select()
      .single();

    if (orderError || !createdOrder) {
      return NextResponse.json({ error: "Could not create order record." }, { status: 500 });
    }

    const itemsPayload = normalizedItems.map((item) => ({
      ...item,
      order_id: createdOrder.id,
    }));

    const { error: itemsError } = await admin.from("order_items").insert(itemsPayload);
    if (itemsError) {
      return NextResponse.json({ error: "Failed to save order items." }, { status: 500 });
    }

    for (const item of normalizedItems) {
      const product = productMap.get(item.product_id);
      if (product) {
        await admin
          .from("products")
          .update({ stock_quantity: Math.max(0, product.stock_quantity - item.quantity) })
          .eq("id", product.id);
      }
    }

    return NextResponse.json({
      order: createdOrder,
      message:
        "Order saved with status pending_payment. No payment has been charged—complete payment instructions via the store administrator.",
    });
  } catch {
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }
}
