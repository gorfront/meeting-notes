import type { Metadata, Viewport } from "next";
import { Golos_Text } from "next/font/google";
import "./globals.css";

const golos = Golos_Text({ subsets: ["cyrillic", "latin"] });

export const metadata: Metadata = {
  title: "Договорились: итоги встречи из расшифровки",
  description:
    "Вставьте текст встречи и получите краткое резюме и список задач: кто, что и к какому сроку делает.",
};

export const viewport: Viewport = { themeColor: "#dbe3ee" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={golos.className}>
      <body>{children}</body>
    </html>
  );
}
