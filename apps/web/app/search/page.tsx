import Link from "next/link";
type Property = {
  id: string;
  slug: string;
  photos: string[];
  title: string;
  description: string;
  price: number;
  propertyType: string;
  action: string;
  city: string;
  province: string;
};

async function getProperties(): Promise<Property[]> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/v1/properties?limit=50`,
    {
      cache: "no-store",
    },
  );

  if (!res.ok) {
    throw new Error("Failed to fetch properties");
  }

  const json = await res.json();

  return json.data;
}

export default async function SearchPage() {
  const properties = await getProperties();

  return (
    <main className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">
          Find a Home in Calgary
        </h1>

        <p className="text-gray-600 mb-8">
          {properties.length} listing{properties.length !== 1 ? "s" : ""} found
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property) => (
            <Link
              key={property.id}
              href={`/listings/${property.slug}`}
              className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition block"
            >
              {property.photos && property.photos.length > 0 && (
                <img
                  src={property.photos[0]}
                  alt={property.title}
                  className="w-full h-48 object-cover rounded-md mb-4"
                />
              )}
              <div className="text-2xl font-bold text-blue-600 mb-2">
                ${property.price.toLocaleString()}
              </div>
              <h2 className="text-lg font-semibold text-gray-900 mb-1">
                {property.title}
              </h2>
              <p className="text-gray-600 text-sm mb-3">
                {property.city}, {property.province} · {property.propertyType}
              </p>
              <p className="text-gray-500 text-sm line-clamp-2">
                {property.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
