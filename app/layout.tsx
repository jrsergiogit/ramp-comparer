import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  // Isso muda o texto da aba para o nome do seu projeto
  title: "App Dust Sweeper",
  description: "Recover your wallet dust instantly",
  
  // Configuração reforçada do Favicon para forçar a atualização
  icons: {
    icon: [
      { url: "/favicon.ico?v=4" },
      { url: "/favicon.ico" }
    ],
    shortcut: ["/favicon.ico?v=4"],
    apple: [
      { url: "/favicon.ico?v=4" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}