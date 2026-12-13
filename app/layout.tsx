import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource-variable/newsreader/opsz.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "Bunk Planner: attendance planner for students",
  description:
    "Enter the classes you attended and held. See how many you can still miss and stay above your attendance target.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={GeistSans.className}>{children}</body>
    </html>
  );
}
