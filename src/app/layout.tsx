import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import { SITE } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "AKTN STORE — Revengers X marketplace", template: "%s · AKTN STORE" },
  description: "Your trusted Revengers X marketplace. Yen, crates and exclusive items — paid in Robux, handled by real staff in Discord.",
  icons: { icon: "/icon.png" },
  openGraph: { images: ["/og.jpg"], siteName: "AKTN STORE" },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#050304" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        {children}
        <Toaster
          theme="dark"
          position="bottom-center"
          toastOptions={{
            classNames: {
              toast: "!bg-[#14070a]/90 !backdrop-blur-xl !border !border-white/10 !rounded-2xl !text-paper !shadow-2xl",
              description: "!text-silver-dim",
              actionButton: "!bg-crimson !text-white !rounded-full",
            },
          }}
        />
      </body>
    </html>
  );
}
