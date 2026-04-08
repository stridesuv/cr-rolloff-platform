import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Create House",
  description: "Creative membership ecosystem for bookings, events, discovery, messaging, and in-space experiences.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
