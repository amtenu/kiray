// the shape of one full listing from the API
type Property = {
  id: string;
  slug: string;
  photos: string[];
  title: string;
  description: string;
  price: number;
  propertyType: string;
  action: string;
  address: string;
  city: string;
  province: string;
  neighborhood: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  squareFeet: number | null;
};

//fetch ONE listing by its slug the detail page needs the specific listing the user clicked
async function getProperty(slug: string): Promise<Property> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/v1/properties/${slug}`,
    {
      cache: "no-store",
    },
  );

  if (!res.ok) {
    throw new Error("Failed to fetch property");
  }

  return res.json();
}

//the page. Next passes the URL's [slug] in via params  that's how the page knows WHICH listing to show
export default async function ListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property = await getProperty(slug);

  return (
    <main className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        {property.photos && property.photos.length > 0 && (
          <img
            src={property.photos[0]}
            alt={property.title}
            className="w-full h-80 object-cover rounded-lg mb-6"
          />
        )}
        <div className="text-3xl font-bold text-blue-600 mb-2">
          ${property.price.toLocaleString()}
        </div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">
          {property.title}
        </h1>
        <p className="text-gray-600 mb-6">
          {property.neighborhood ? `${property.neighborhood}, ` : ""}
          {property.city}, {property.province} · {property.propertyType}
        </p>

        <div className="flex gap-6 text-sm text-gray-700 mb-6 border-y border-gray-200 py-4">
          <span>{property.bedrooms ?? "—"} bed</span>
          <span>{property.bathrooms ?? "—"} bath</span>
          <span>
            {property.squareFeet ? `${property.squareFeet} sqft` : "— sqft"}
          </span>
        </div>

        <p className="text-gray-700 leading-relaxed mb-8">
          {property.description}
        </p>

        <p className="text-sm text-gray-500">{property.address}</p>
      </div>
    </main>
  );
}
