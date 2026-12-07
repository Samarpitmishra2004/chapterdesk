import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Chapterdesk · Study studio",
  description:
    "Turn readings into reviewed CFA and FRM lessons and practise at your own pace.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
