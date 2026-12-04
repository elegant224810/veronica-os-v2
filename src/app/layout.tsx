import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VERONICA — Your Personal AI Assistant",
  description:
    "Royal violet cosmic AI assistant with multi-model reasoning, Memory Vault, Skills (WOW Map Lab, Coding, Study, AI Creation), Tool Nexus, Quests & Voice.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Veronica",
  },
};

export const viewport: Viewport = {
  themeColor: "#090414",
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
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-[#070312] text-[#f6f0ff] antialiased selection:bg-purple-500/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
