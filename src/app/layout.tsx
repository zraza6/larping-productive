import type { Metadata, Viewport } from "next";
import { Grandstander, Nunito } from "next/font/google";
import "./globals.css";

const title = Grandstander({ variable: "--font-title", subsets: ["latin"] });
const text = Nunito({ variable: "--font-text", subsets: ["latin"] });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: "LARPing Productive",
  description: "One project. One night. A whole house full of things that feel like work. A pixel-art comedy about looking busy.",
};

export const viewport: Viewport = { themeColor: "#1C1915" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${title.variable} ${text.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}