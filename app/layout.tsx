import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LoadingGate } from "@/components/LoadingGate";
import { RamadanBanner } from "@/components/RamadanBanner";
import "@fontsource/aref-ruqaa/arabic-700.css";
import "@fontsource/el-messiri/arabic-400.css";
import "@fontsource/el-messiri/arabic-700.css";
import "./globals.css";
import "./view-transitions.css";

const description =
  "روابط مجتمع صُحبة: مجالس التدبر والتجويد، ورد القرآن اليومي، دورات السيرة، ولينكات مفيدة في مكان واحد.";

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://sohba.onrender.com"),
  title: "صُحبة | روابط ثابتة",
  description,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  icons: { icon: "/icon.png", apple: "/icon.png" },
  appleWebApp: { capable: true, title: "صُحبة", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    siteName: "صُحبة",
    title: "صُحبة | روابط ثابتة",
    description,
    url: "/",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "صُحبة | روابط ثابتة",
    description,
    images: ["/og.jpg"],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "صُحبة",
  alternateName: "Sohba",
  url: "https://sohba.onrender.com/",
  logo: "https://sohba.onrender.com/logo.jpg",
  description,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta name="theme-color" content="#3f5424" />
      </head>
      <body>
        <LoadingGate>
          <RamadanBanner />
          {children}
        </LoadingGate>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </body>
    </html>
  );
}
