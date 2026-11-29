import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ScrollProgress } from "@/components/site/motion";
import { AgeGate } from "@/components/site/age-gate";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://nexora-9qjy.onrender.com"),
  alternates: { canonical: "/" },
  title: { default: "NEXORA — Image & Video Studio", template: "%s · NEXORA" },
  description: "NEXORA is a cloud image and video creation studio for photorealistic imagery and cinematic motion. Real model inference, auditable jobs, private libraries and transparent credit accounting.",
  applicationName: "NEXORA",
  category: "technology",
  creator: "NEXORA",
  publisher: "NEXORA",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  keywords: ["AI image generation", "AI video generation", "image to video", "Grok 4.7", "Qwen4-Max", "Qwen Image 3.0 Pro", "Wan 3.0", "photorealistic", "cinematic", "generative media"],
  openGraph: { title: "NEXORA — Image & Video Studio", description: "Photorealistic images. Cinematic video. Real model inference with auditable jobs and transparent credit accounting.", type: "website", url: "https://nexora-9qjy.onrender.com" },
  twitter: { card: "summary_large_image", title: "NEXORA — Image & Video Studio", description: "Create images, edit references and generate cinematic video." },
  manifest: "manifest.webmanifest",
  appleWebApp: { capable: true, title: "NEXORA", statusBarStyle: "black-translucent" },
};

export const viewport = { themeColor: "#0a0913" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${manrope.variable} ${spaceGrotesk.variable} font-sans antialiased`}>
        <AgeGate />
        <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-ink" />
          <div className="absolute inset-0 grid-lines opacity-50" />
        </div>
        <ScrollProgress />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
