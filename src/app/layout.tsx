import type { Metadata } from "next";
import { Lilita_One, Nunito, Space_Mono } from "next/font/google";
import "./globals.css";

// Display: fat cartoon poster face. Body: rounded + friendly. Data: arcade mono.
const display = Lilita_One({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

const body = Nunito({
  variable: "--font-body",
  weight: ["400", "600", "700", "800", "900"],
  subsets: ["latin"],
});

const mono = Space_Mono({
  variable: "--font-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Panicasso — draw fast, panic faster",
  description: "A frantic head-to-head drawing duel for two. Sketch 16 lookalikes against the clock, then prove you know your own scribbles.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#FF4D2E",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
