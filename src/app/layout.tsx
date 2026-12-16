import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { IptvProvider } from "@/context/IptvContext";
import { AuthProvider } from "@/context/AuthContext";
import { DeviceProvider } from "@/hooks/useDeviceMode";
import { PwaRegistrar } from "@/components/layout/PwaRegistrar";
import { ChristmasSplash } from "@/components/layout/ChristmasSplash";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "TV Pato — TV en Vivo de Argentina, Latinoamérica y el Mundo",
  description:
    "Aplicación web progresiva (PWA) de televisión en vivo y listas IPTV. Disfrutá canales abiertos de Argentina, Latinoamérica y todo el mundo en modo oscuro inmersivo.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TV Pato",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#060911",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});});}`,
          }}
        />
      </head>
      <body className={`${jakarta.className} bg-[#060911] text-slate-100 antialiased`}>
        <DeviceProvider>
          <AuthProvider>
            <IptvProvider>
              <PwaRegistrar />
              <ChristmasSplash />
              {children}
            </IptvProvider>
          </AuthProvider>
        </DeviceProvider>
      </body>
    </html>
  );
}
