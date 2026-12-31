import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";
import { SiteMove } from "@/components/SiteMove";
import { LoadingGate } from "@/components/LoadingGate";
import { RamadanBanner } from "@/components/RamadanBanner";
import { AudioProvider } from "@/modules/khawater/ui/audio/AudioDock";
import "@fontsource/aref-ruqaa/arabic-700.css";
import "@fontsource/el-messiri/arabic-400.css";
import "@fontsource/el-messiri/arabic-700.css";
import "@fontsource/amiri-quran/arabic-400.css";
import "./globals.css";
import "./view-transitions.css";

const description =
  "روابط مجتمع صُحبة: مجالس التدبر والتجويد، ورد القرآن اليومي، دورات السيرة، ولينكات مفيدة في مكان واحد.";

export const viewport: Viewport = {
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/logo.jpg`,
  description,
};

const loadingCoverCss = `
html,body{background:#fbf7ee}
body{isolation:isolate}
html[data-loading="true"]{overflow:hidden}
html[data-loading="true"] .app-content{visibility:hidden!important;pointer-events:none!important}
#boot-cover{position:fixed;inset:0;z-index:2147483646;background:#fbf7ee}
html:not([data-loading="true"]) #boot-cover{display:none}
[data-loading-overlay]{position:fixed;inset:0;z-index:2147483647;background:#fbf7ee;display:grid;place-items:center}
[data-loading-overlay] svg{display:block;height:auto;color:#3f5424}
[data-loading-overlay] path{fill:currentColor}
`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" data-loading="true">
      <head>
        <meta name="theme-color" content="#3f5424" />
        <style dangerouslySetInnerHTML={{ __html: loadingCoverCss }} />
        <noscript>
          <style
            dangerouslySetInnerHTML={{
              __html:
                'html[data-loading="true"] .app-content{visibility:visible!important;pointer-events:auto!important}#boot-cover{display:none!important}',
            }}
          />
        </noscript>
      </head>
      <body>
        <div
          id="boot-cover"
          aria-hidden="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2147483646,
            background: "#fbf7ee",
          }}
        />
        <AudioProvider>
          <LoadingGate>
            <RamadanBanner />
            {children}
          </LoadingGate>
        </AudioProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <SiteMove home={SITE_URL} />
      </body>
    </html>
  );
}
