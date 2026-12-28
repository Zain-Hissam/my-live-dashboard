import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zain Hissam — CS Student Dashboard",
  description: "BS Computer Science (4th Semester, 2nd Year) Student Dashboard built with Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Sharp"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
