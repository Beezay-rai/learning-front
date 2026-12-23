import type { Metadata } from "next";
import "./globals.css";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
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
        {/* Collects MUI/Emotion styles during SSR so they ship in the HTML (no flash). */}
        <AppRouterCacheProvider>
          <CommonProvider>
            <AuthProvider>{children}</AuthProvider>
          </CommonProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
