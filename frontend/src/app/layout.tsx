import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Educhain - Decentralized Academic Credential Verification",
  description:
    "Blockchain-based system for issuing, managing, and verifying academic credentials",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body className="antialiased" suppressHydrationWarning={true}>
        {children}
      </body>
    </html>
  );
}
