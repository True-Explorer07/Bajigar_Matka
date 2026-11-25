import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BAJIGAR 365 | Matka Parchi Simulation",
  description: "A free-to-play Matka Parchi number-draw entertainment simulation."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
