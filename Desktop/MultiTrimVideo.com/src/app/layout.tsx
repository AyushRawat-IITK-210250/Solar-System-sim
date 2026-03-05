import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import GoogleAnalytics from "@/components/GoogleAnalytics";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://multitrimvideo.com'),
  title: {
    default: "MultiTrimVideo | Free Online Multi-Clip Video Trimmer",
    template: "%s | MultiTrimVideo"
  },
  description: "Trim multiple clips from a video instantly in your browser. No watermark, no signup, privacy-first local processing powered by FFmpeg WASM.",
  keywords: ["video trimmer", "cut video", "multi trim", "online video editor", "ffmpeg wasm", "privacy focused"],
  authors: [{ name: "MultiTrimVideo" }],
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: { url: '/favicon.png', sizes: '192x192', type: 'image/png' },
  },
  openGraph: {
    title: "MultiTrimVideo | Free Online Multi-Clip Video Trimmer",
    description: "Trim multiple clips from a video instantly in your browser. No watermark, no signup.",
    url: "https://multitrimvideo.com",
    siteName: "MultiTrimVideo",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/favicon.png",
        width: 512,
        height: 512,
        alt: "MultiTrimVideo Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MultiTrimVideo | Trim Videos Fast & Free",
    description: "Trim multiple clips locally in your browser. No uploads needed.",
  },
  robots: {
    index: true,
    follow: true,
  }
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        <script src="https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.js"></script>

      </head>
      <body className="bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 min-h-screen font-display">
        <GoogleAnalytics />
        {children}
      </body>
    </html>
  );
}
