import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Kiray | Calgary's Smart Real Estate Marketplace",
  description: "Find your perfect home or list your property in Calgary",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <header className="border-b">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-blue-600">Kiray</h1>
            <nav className="flex gap-6">
              <a href="#" className="text-gray-600 hover:text-blue-600">
                Buy
              </a>
              <a href="#" className="text-gray-600 hover:text-blue-600">
                Rent
              </a>
              <a href="#" className="text-gray-600 hover:text-blue-600">
                Roommates
              </a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="border-t mt-16 py-8">
          <div className="container mx-auto px-4 text-center text-gray-500">
            <p>&copy; {new Date().getFullYear()} Kiray. All rights reserved.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
