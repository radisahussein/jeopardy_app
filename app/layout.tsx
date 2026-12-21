import type { Metadata } from "next";
import { Russo_One, Chakra_Petch } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const russoOne = Russo_One({ variable: "--font-russo", subsets: ["latin"], weight: "400", display: "swap" });
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { template: "%s · Jeopardy Host", default: "Jeopardy Host" },
  description: "Build a Jeopardy-style trivia game, run it from your phone and show the board on a TV.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${russoOne.variable} ${chakraPetch.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
