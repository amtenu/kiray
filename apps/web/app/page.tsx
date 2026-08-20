import Link from "next/link";
export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-5xl font-bold text-blue-600 mb-4">Kiray</h1>
        <p className="text-xl text-gray-600 mb-8">
          Calgary&lsquo;s Smart Real Estate Marketplace
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/search"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            Find a Home
          </Link>
          <button className="border border-blue-600 text-blue-600 px-6 py-3 rounded-lg hover:bg-blue-50 transition">
            List a Property
          </button>
        </div>
      </div>
    </main>
  );
}
