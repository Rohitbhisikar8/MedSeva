import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthDialog } from "@/components/auth-dialog";
import { AppProviders } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Med Seva | Your neighbourhood pharmacy, delivered",
  description:
    "Order genuine medicines and healthcare essentials from verified local pharmacies with live delivery tracking.",
  keywords: [
    "pharmacy",
    "medicine delivery",
    "healthcare",
    "Med Seva",
    "hyperlocal",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProviders>
          {children}
          <AuthDialog />
        </AppProviders>
      </body>
    </html>
  );
}
