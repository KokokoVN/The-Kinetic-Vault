import type { Metadata, Viewport } from "next";
import { Inter, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { LiquidGlassEngine } from "@/components/liquid-glass-engine";
import { ProductConsultantChatWidget } from "@/components/product-consultant-chat-widget";
import { ProductCompareProvider } from "@/components/product-compare-context";
import { CompareFloatingBar } from "@/components/compare-floating-bar";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#6366f1",
};

export const metadata: Metadata = {
  title: {
    default: "The Kinetic Vault — Hệ Thống Thương Mại Điện Tử",
    template: "%s | The Kinetic Vault",
  },
  description: "Cửa hàng thời trang & phụ kiện cao cấp — The Kinetic Vault E-commerce",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kinetic Vault",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/favicon.svg",
  },
};

import NextTopLoader from "nextjs-toploader";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${inter.variable} ${outfit.variable} ${jakarta.variable}`}>
      <body>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        {/* PWA Service Worker: Disable & Unregister on localhost in dev to prevent reload loops */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
                if (isLocal) {
                  // In local development, unregister any active service worker and clear caches to prevent HMR reload loops
                  navigator.serviceWorker.getRegistrations().then(function(registrations) {
                    for (var i = 0; i < registrations.length; i++) {
                      registrations[i].unregister();
                    }
                  });
                  if ('caches' in window) {
                    caches.keys().then(function(keys) {
                      for (var i = 0; i < keys.length; i++) caches.delete(keys[i]);
                    });
                  }
                } else {
                  window.addEventListener('load', function() {
                    navigator.serviceWorker.register('/sw.js')
                      .then(function(reg) { console.log('[PWA] Service Worker đã đăng ký:', reg.scope); })
                      .catch(function(err) { console.warn('[PWA] Service Worker đăng ký thất bại:', err); });
                  });
                }
              }
            `,
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextTopLoader
            color="#38bdf8"
            initialPosition={0.08}
            crawlSpeed={200}
            height={3}
            crawl={false}
            showSpinner={false}
            easing="ease"
            speed={200}
            shadow="0 0 14px #38bdf8, 0 0 6px #6366f1"
          />
          <LiquidGlassEngine />
          <ProductCompareProvider>
            <div className="relative z-10">{children}</div>
            <CompareFloatingBar />
            <ProductConsultantChatWidget />
          </ProductCompareProvider>
          <Toaster
            theme="system"
            position="top-right"
            expand={true}
            gap={8}
            offset={16}
            toastOptions={{
              duration: 4000,
              classNames: {
                toast:
                  "!rounded-3xl !border !border-white/60 dark:!border-white/20 !bg-white/75 dark:!bg-slate-950/75 !text-slate-900 dark:!text-zinc-100 !shadow-[0_24px_64px_-12px_rgba(15,23,42,0.18),inset_0_1.5px_1px_rgba(255,255,255,0.9)] dark:!shadow-[0_25px_70px_-15px_rgba(0,0,0,0.88),inset_0_1px_1px_rgba(255,255,255,0.28)] !backdrop-blur-2xl !backdrop-saturate-200 !font-sans",
                title: "!font-bold !text-sm !text-slate-900 dark:!text-white",
                description: "!text-xs !text-slate-600 dark:!text-zinc-300",
                actionButton: "!rounded-xl !text-xs !font-bold",
                cancelButton: "!rounded-xl !text-xs",
                closeButton:
                  "!rounded-full !border !border-slate-200/80 dark:!border-white/20 !bg-white/80 dark:!bg-zinc-900/80 !text-slate-500 dark:!text-zinc-400 hover:!text-slate-900 dark:hover:!text-white",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
