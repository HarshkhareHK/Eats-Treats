import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";
import { LenisProvider } from "@/components/LenisProvider";
import { Navbar } from "@/components/Navbar";
import { CartProvider } from "@/context/CartContext";
import { StoreProvider } from "@/context/StoreContext";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Eats&Treats Delhi — Authentic Indian Veg, Non-Veg, Sweets & Drinks",
  description:
    "Order tandoor-fired Indian classics, royal dum biryani, artisanal sweets, and kulhad drinks directly from our Delhi kitchen.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Syne:wght@600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#0F0F11] font-sans text-stone-100 antialiased transition-colors duration-200">
        <ThemeProvider>
          <StoreProvider>
            <CartProvider>
              <LenisProvider>
                <Navbar />
                <main>{children}</main>
                <Footer />
                <CartDrawer />
              </LenisProvider>
            </CartProvider>
          </StoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
