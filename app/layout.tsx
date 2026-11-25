import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BAJIGAR 007 | Parchi Free-Play",
  description: "A free-to-play Single and Jodi Parchi number-draw simulation for Delhi-NCR and Mumbai."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
