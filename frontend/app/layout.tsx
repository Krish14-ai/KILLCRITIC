import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KILLCRITIC — AI-Powered HIDS",
  description:
    "KILLCRITIC is an AI-powered Host Intrusion Detection System that classifies syscall traces as normal or attack using XGBoost and ONNX inference.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
