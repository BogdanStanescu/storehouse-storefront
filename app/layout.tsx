import { Analytics } from "@vercel/analytics/next";
import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import ModalProvider from "@/providers/modal-provider";
import { ToastProvider } from "@/providers/toast-provider";
import type { Metadata } from "next";
import { Urbanist } from "next/font/google";
import "./globals.css";

const font = Urbanist({ subsets: ["latin"] });

// The navbar reads the categories from the admin API on every request.
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Storehouse Storefront",
  description:
    "Browse the catalogue, filter by size and colour, and check out with Stripe.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={font.className}>
        <ToastProvider />
        <ModalProvider />
        <Navbar />

        <div>{children}</div>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
