import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono, Noto_Sans_Malayalam } from "next/font/google";
import { Suspense } from "react";
import { AppSkeleton } from "@/components/shell/app-skeleton";
import { BrowserOnly } from "@/components/shell/browser-only";
import { AppShell } from "@/components/shell/app-shell";
import { Providers } from "@/components/shell/providers";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const malayalam = Noto_Sans_Malayalam({ variable: "--font-malayalam", subsets: ["malayalam"] });

export const metadata: Metadata = {
  title: { default: "Snehamanumma · Family Tree", template: "%s · Snehamanumma" },
  description: "Our family, five generations together — tree, map, birthdays and more.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1110" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${malayalam.variable} h-full antialiased`}
    >
      <body className="app-backdrop min-h-full">
        <Providers>
          <Suspense fallback={<AppSkeleton />}>
            <BrowserOnly>
              <AppShell>{children}</AppShell>
            </BrowserOnly>
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
