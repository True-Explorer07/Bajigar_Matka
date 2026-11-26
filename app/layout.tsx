import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BAJIGAR 007 | Single & Jodi",
  description: "Single and Jodi free-play token game for Delhi-NCR and Mumbai. Tokens have no cash value.",
  icons: { icon: { url: "/images/icon_page%20.jpg", type: "image/jpeg" } }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
