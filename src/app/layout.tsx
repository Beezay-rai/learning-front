import type { Metadata } from "next";
import "./globals.css";
import AuthProvider from "@/providers/AuthProvider";
import CommonProvider from "@/providers/CommonProvider";
export const metadata: Metadata = {
  title: "FlowX",
  description: "FlowX",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="root">
        <CommonProvider>
          <AuthProvider>{children}</AuthProvider>
        </CommonProvider>
      </body>
    </html>
  );
}
