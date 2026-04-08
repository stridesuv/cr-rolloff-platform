import type { Metadata } from "next";
import "@/app/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://crwaste.local"),
  title: {
    default: "C&R Container Services | Roll-Off Platform",
    template: "%s | C&R Container Services",
  },
  description:
    "Modern roll-off dumpster booking, dispatch, driver, asset tracking, billing, and reporting platform for C&R Container Services.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="app-body">{children}</body>
    </html>
  );
}
