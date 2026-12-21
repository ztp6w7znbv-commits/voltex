export type UserRole = "customer" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  sizes: string[];
  colors: string[];
  image_url: string;
  gallery_urls: string[];
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  price: number;
  image_url: string;
  size: string;
  color: string;
  quantity: number;
  stock_quantity: number;
}

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "in_production"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_image: string;
  unit_price: number;
  quantity: number;
  selected_size: string;
  selected_color: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
  subtotal: number;
  discount_code: string | null;
  discount_amount: number;
  shipping_cost: number;
  total: number;
  shipping_name: string;
  shipping_email: string;
  shipping_phone: string;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  shipping_country: string;
  tracking_code: string | null;
  notes: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

export type CustomOrderStatus =
  | "submitted"
  | "reviewing"
  | "quoted"
  | "approved"
  | "in_production"
  | "completed"
  | "rejected";

export interface CustomOrder {
  id: string;
  request_number: string;
  user_id: string;
  garment_type: string;
  size: string;
  color_preference: string;
  fabric_preference: string | null;
  quantity: number;
  budget: number | null;
  description: string;
  reference_image_url: string | null;
  status: CustomOrderStatus;
  quoted_price: number | null;
  admin_notes: string | null;
  created_at: string;
}
