import type { Metadata, Viewport } from "next";
import { Bitter, Karla } from "next/font/google";
import "./globals.css";

const bitter = Bitter({
  variable: "--font-bitter",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const karla = Karla({
  variable: "--font-karla",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Warung 88 | Warung Makan di Binjai Utara",
    template: "%s | Warung 88",
  },
  description:
    "Menu, harga, jam buka, dan reservasi meja Warung 88 di Binjai Utara. Buka setiap hari 11.00-22.00 WIB.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${bitter.variable} ${karla.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-putih font-isi text-tinta antialiased">
        {children}
      </body>
    </html>
  );
}
