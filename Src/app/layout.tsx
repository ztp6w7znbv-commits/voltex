import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "VOLTEX — Architectural Fashion & Custom Atelier",
  description:
    "Curated luxury streetwear, tailored outerwear, custom garment commissions, and direct fulfillment.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#080808] font-sans text-zinc-100 antialiased selection:bg-zinc-100 selection:text-[#080808]">
        <CartProvider>
          <Navbar />
          <CartDrawer />
          <main className="min-h-[75vh]">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
