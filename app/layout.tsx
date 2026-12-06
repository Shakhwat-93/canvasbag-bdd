import type { Metadata } from "next";
import Script from "next/script";
import { Poppins, Hind_Siliguri, Outfit } from "next/font/google";
import { Toaster } from "sonner";
import { CartProvider } from "@/components/providers/cart-provider";
import { NavigationTracker } from "@/components/store/navigation-tracker";
import { supabaseCatalogService } from "@/lib/supabase";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
  preload: true,
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
  preload: false,
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://canvasbagbd.com"),
  title: "CanvasBag Bangladesh | Premium Carry",
  description:
    "Premium canvas bags built for everyday movement in Bangladesh. Confident carry, minimal styling, and nationwide cash on delivery.",
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon.png", type: "image/png" },
    ],
  },
};

function getThemeStyles(color: string) {
  let primary = "#ff6b35";
  let gradient = "linear-gradient(135deg, #ff804e 0%, #ff6b35 100%)";
  let foreground = "#ffffff";

  if (!color || color === "lime" || color === "orange" || color === "purple" || color === "blue" || color === "pink") {
    primary = "#ff6b35";
    gradient = "linear-gradient(135deg, #ff804e 0%, #ff6b35 100%)";
    foreground = "#ffffff";
  } else if (color.startsWith("gradient:")) {
    const parts = color.substring(9).split(",");
    const start = parts[0] || "#ff804e";
    const end = parts[1] || "#ff6b35";
    const fgType = parts[2] || "light";
    primary = start;
    gradient = `linear-gradient(135deg, ${start} 0%, ${end} 100%)`;
    foreground = fgType === "dark" ? "#111827" : "#ffffff";
  } else if (color.startsWith("hex:")) {
    const parts = color.substring(4).split(",");
    const hex = parts[0] || "#ff6b35";
    const fgType = parts[1] || "light";
    primary = hex;
    gradient = `linear-gradient(135deg, ${hex} 0%, ${hex} 100%)`;
    foreground = fgType === "dark" ? "#111827" : "#ffffff";
  }

  return { primary, gradient, foreground };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await supabaseCatalogService.getSettings();
  const gtmId = (settings.gtmId || process.env.NEXT_PUBLIC_GTM_ID || "").trim();
  const ga4Id = (settings.ga4Id || process.env.GA4_MEASUREMENT_ID || "G-KF0PE2GR6K").trim();
  const pixelId = (settings.pixelId || process.env.FACEBOOK_PIXEL_ID || "1614327189772228").trim();
  const fbTestCode = (settings.fbTestCode?.trim() || process.env.FACEBOOK_TEST_EVENT_CODE || "").trim();
  const tiktokPixelId = (
    settings.tiktokPixelId !== undefined
      ? settings.tiktokPixelId
      : process.env.TIKTOK_PIXEL_ID || "DBVJMJJC77U7CBT6B0U0"
  ).trim();
  const tiktokTestCode = (
    settings.tiktokTestCode !== undefined
      ? settings.tiktokTestCode
      : process.env.TIKTOK_TEST_EVENT_CODE || "TEST50481"
  ).trim();
  const savedTheme = settings.themeColor || "gradient:#ff804e,#ff6b35,light";

  const { primary, gradient, foreground } = getThemeStyles(savedTheme);
  const themeCss = `:root { --primary: ${primary}; --primary-gradient: ${gradient}; --primary-foreground: ${foreground}; --primary-hover: #e55520; --price-color: #047857; --badge-color: #000000; }`;

  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={`${poppins.variable} ${hindSiliguri.variable} ${outfit.variable}`}
    >
      <head>
        {/* Preconnect to High-Priority Asset Origins */}
        <link rel="preconnect" href="https://pub-c87cf7c070ae4a08a702a89ea3340662.r2.dev" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://pub-c87cf7c070ae4a08a702a89ea3340662.r2.dev" />

        {/* Server-Injected Theme Variables */}
        <style id="theme-variables" dangerouslySetInnerHTML={{ __html: themeCss }} />

        {/* Theme Engine Runtime Script for Live Admin Previews */}
        <Script
          id="theme-engine-runtime"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                window.applyTheme = function(color) {
                  let primary = "#ff6b35";
                  let gradient = "linear-gradient(135deg, #ff804e 0%, #ff6b35 100%)";
                  let foreground = "#ffffff";

                  if (!color || color === "lime" || color === "orange" || color === "purple" || color === "blue" || color === "pink") {
                    primary = "#ff6b35";
                    gradient = "linear-gradient(135deg, #ff804e 0%, #ff6b35 100%)";
                    foreground = "#ffffff";
                  } else if (color.startsWith("gradient:")) {
                    const parts = color.substring(9).split(",");
                    const start = parts[0] || "#ff804e";
                    const end = parts[1] || "#ff6b35";
                    const fgType = parts[2] || "light";
                    primary = start;
                    gradient = "linear-gradient(135deg, " + start + " 0%, " + end + " 100%)";
                    foreground = fgType === "dark" ? "#111827" : "#ffffff";
                  } else if (color.startsWith("hex:")) {
                    const parts = color.substring(4).split(",");
                    const hex = parts[0] || "#ff6b35";
                    const fgType = parts[1] || "light";
                    primary = hex;
                    gradient = "linear-gradient(135deg, " + hex + " 0%, " + hex + " 100%)";
                    foreground = fgType === "dark" ? "#111827" : "#ffffff";
                  }

                  const css = ":root { --primary: " + primary + "; --primary-gradient: " + gradient + "; --primary-foreground: " + foreground + "; --primary-hover: #e55520; --price-color: #047857; --badge-color: #000000; }";
                  let styleEl = document.getElementById("theme-variables");
                  if (!styleEl) {
                    styleEl = document.createElement("style");
                    styleEl.id = "theme-variables";
                    document.head.appendChild(styleEl);
                  }
                  styleEl.textContent = css;
                };
              })();
            `,
          }}
        />

        {/* Synchronous Base Analytics, GA4 & Meta Pixel Initialization with Single-Source Protection */}
        <Script
          id="base-analytics-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
              window.fbTestCode = "${fbTestCode}";
              window._fbPixelId = "${pixelId}";
              window.ttTestCode = "${tiktokTestCode}";
              window._ttPixelId = "${tiktokPixelId}";
              ${
                pixelId
                  ? `
              !function(f,b,e,v,n,t,s) {
                if(f.fbq)return;
                n=f.fbq=function(){
                  var args = Array.prototype.slice.call(arguments);
                  var cmd = args[0];
                  // Guard 1: Allow init only once per pixel ID
                  if (cmd === 'init') {
                    var pid = args[1];
                    if (f.__cb_inited_pixels && f.__cb_inited_pixels[pid]) {
                      return;
                    }
                    f.__cb_inited_pixels = f.__cb_inited_pixels || {};
                    f.__cb_inited_pixels[pid] = true;
                  }
                  // Guard 2: Prevent GTM Simo template re-init and agent tampering
                  if (cmd === 'set' && args[1] === 'agent' && typeof args[2] === 'string' && args[2].indexOf('tmSimo') !== -1) {
                    return;
                  }
                  // Guard 3: Prevent duplicate external trackSingle calls (e.g. from GTM template)
                  if (cmd === 'trackSingle' || cmd === 'trackSingleCustom') {
                    return;
                  }
                  // Guard 4: Prevent duplicate Purchase events (same eventID or rogue GTM Purchase without eventID)
                  if (cmd === 'track' && args[1] === 'Purchase') {
                    var pPayload = args[2] || {};
                    var pOpts = args[3] || {};
                    var pEventId = pOpts.eventID || (pPayload.order_id ? ('order_' + pPayload.order_id) : null);
                    f.__cb_fired_purchases = f.__cb_fired_purchases || {};
                    if (pEventId) {
                      if (f.__cb_fired_purchases[pEventId]) {
                        return;
                      }
                      f.__cb_fired_purchases[pEventId] = true;
                      f.__cb_has_verified_purchase = true;
                    } else if (f.__cb_has_verified_purchase) {
                      // Block untagged/rogue Purchase calls (e.g. stray GTM tag) when verified Purchase already fired
                      return;
                    }
                  }
                  n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments);
                };
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s);
              }(window, document,'script', 'https://connect.facebook.net/en_US/fbevents.js');
              fbq('set', 'autoConfig', false, '${pixelId}');
              fbq('init', '${pixelId}');
              `
                  : ""
              }
              ${
                tiktokPixelId
                  ? `
              !function (w, d, t) {
                if (w.__cb_ttq_loaded) return;
                w.__cb_ttq_loaded = true;
                w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
                ttq.load('${tiktokPixelId}');
              }(window, document, 'ttq');
              `
                  : ""
              }
            `,
          }}
        />

        {/* GTM Script */}
        {gtmId && (
          <Script
            id="gtm-script"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${gtmId}');
              `,
            }}
          />
        )}

        {/* Google Analytics 4 (gtag.js) */}
        {ga4Id && (
          <>
            <Script
              id="ga4-script"
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
            />
            <Script
              id="ga4-init"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  window.gtag = gtag;
                  gtag('js', new Date());
                  gtag('config', '${ga4Id}', {
                    send_page_view: false
                  });
                `,
              }}
            />
          </>
        )}
      </head>
      <body suppressHydrationWarning className="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden text-slate-800 antialiased font-poppins selection:bg-[var(--primary)] selection:text-[var(--primary-foreground)]">
        {gtmId && (
          <noscript>
            <iframe
              title="Google Tag Manager"
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        {pixelId && (
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        )}

        <CartProvider>
          <NavigationTracker />
          {children}
          <Toaster position="top-center" richColors closeButton />
        </CartProvider>
      </body>
    </html>
  );
}