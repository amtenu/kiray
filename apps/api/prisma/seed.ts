import slugify from 'slugify';
import { nanoid } from 'nanoid';
import { PrismaClient, PropertyType } from '@prisma/client';

const prisma = new PrismaClient();

// 15 realistic Calgary homes for sale
// buy-focused seed data so the search page looks alive
const listings = [
  {
    title: 'Modern Condo in Beltline',
    description: 'Bright 2 bed condo steps from downtown and 17th Ave shops.',
    price: 385000,
    propertyType: 'CONDO',
    neighborhood: 'Beltline',
    address: '1206 12 Ave SW',
    bedrooms: 2,
    bathrooms: 2,
    squareFeet: 780,
  },
  {
    title: 'Detached Family Home in Tuscany',
    description:
      'Spacious detached home with mountain views and double garage.',
    price: 749000,
    propertyType: 'HOUSE',
    neighborhood: 'Tuscany',
    address: '55 Tuscany Ridge Way NW',
    bedrooms: 4,
    bathrooms: 3,
    squareFeet: 2100,
  },
  {
    title: 'Renovated Bungalow in Bridgeland',
    description: 'Charming bungalow near the river pathways and downtown.',
    price: 615000,
    propertyType: 'HOUSE',
    neighborhood: 'Bridgeland',
    address: '812 McDougall Rd NE',
    bedrooms: 3,
    bathrooms: 2,
    squareFeet: 1350,
  },
  {
    title: 'Townhouse in Auburn Bay',
    description:
      'Lake-access townhouse with attached garage and finished basement.',
    price: 468000,
    propertyType: 'TOWNHOUSE',
    neighborhood: 'Auburn Bay',
    address: '34 Auburn Bay Blvd SE',
    bedrooms: 3,
    bathrooms: 2,
    squareFeet: 1450,
  },
  {
    title: 'Luxury Condo in Eau Claire',
    description:
      'High-rise condo overlooking the Bow River and Prince’s Island.',
    price: 895000,
    propertyType: 'CONDO',
    neighborhood: 'Eau Claire',
    address: '738 3 Ave SW',
    bedrooms: 2,
    bathrooms: 2,
    squareFeet: 1120,
  },
  {
    title: 'Starter Home in Forest Lawn',
    description:
      'Affordable detached home on a large lot, great first purchase.',
    price: 399000,
    propertyType: 'HOUSE',
    neighborhood: 'Forest Lawn',
    address: '2018 38 St SE',
    bedrooms: 3,
    bathrooms: 1,
    squareFeet: 1050,
  },
  {
    title: 'Executive House in Aspen Woods',
    description:
      'Elegant home in a sought-after west-side community near top schools.',
    price: 1150000,
    propertyType: 'HOUSE',
    neighborhood: 'Aspen Woods',
    address: '12 Aspen Ridge Pl SW',
    bedrooms: 5,
    bathrooms: 4,
    squareFeet: 3200,
  },
  {
    title: 'Cozy Condo in Kensington',
    description:
      'Trendy 1 bed condo in the heart of Kensington’s cafes and shops.',
    price: 335000,
    propertyType: 'CONDO',
    neighborhood: 'Kensington',
    address: '212 10 St NW',
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 620,
  },
  {
    title: 'Family Townhouse in Panorama Hills',
    description:
      'Move-in ready townhouse close to schools and shopping in the NW.',
    price: 445000,
    propertyType: 'TOWNHOUSE',
    neighborhood: 'Panorama Hills',
    address: '90 Panatella St NW',
    bedrooms: 3,
    bathrooms: 3,
    squareFeet: 1500,
  },
  {
    title: 'Character Home in Inglewood',
    description:
      'Historic charm in Calgary’s oldest neighbourhood, walk to 9th Ave.',
    price: 685000,
    propertyType: 'HOUSE',
    neighborhood: 'Inglewood',
    address: '1420 9 Ave SE',
    bedrooms: 3,
    bathrooms: 2,
    squareFeet: 1400,
  },
  {
    title: 'New Build in Mahogany',
    description:
      'Brand new detached home in Calgary’s award-winning lake community.',
    price: 725000,
    propertyType: 'HOUSE',
    neighborhood: 'Mahogany',
    address: '150 Masters Ave SE',
    bedrooms: 4,
    bathrooms: 3,
    squareFeet: 2050,
  },
  {
    title: 'Downtown Loft in Victoria Park',
    description:
      'Industrial-style loft near the Stampede grounds and Green Line.',
    price: 412000,
    propertyType: 'CONDO',
    neighborhood: 'Victoria Park',
    address: '525 12 Ave SE',
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 740,
  },
  {
    title: 'Bungalow in Marda Loop',
    description:
      'Updated bungalow in a vibrant, walkable inner-city community.',
    price: 799000,
    propertyType: 'HOUSE',
    neighborhood: 'Marda Loop',
    address: '2033 33 Ave SW',
    bedrooms: 3,
    bathrooms: 2,
    squareFeet: 1300,
  },
  {
    title: 'Condo in University District',
    description:
      'Modern condo near the U of C and Foothills hospital, transit friendly.',
    price: 358000,
    propertyType: 'CONDO',
    neighborhood: 'University District',
    address: '4000 Norford Ave NW',
    bedrooms: 2,
    bathrooms: 1,
    squareFeet: 810,
  },
  {
    title: 'Two-Storey in Cranston',
    description: 'Great value family home near Fish Creek Park and the ridge.',
    price: 559000,
    propertyType: 'HOUSE',
    neighborhood: 'Cranston',
    address: '88 Cranarch Cres SE',
    bedrooms: 4,
    bathrooms: 3,
    squareFeet: 1900,
  },
];

const demoPhotos = [
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800',
  'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800',
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800',
];
async function main() {
  console.log(' Seeding database...');

  //  make sure a user exists to own the listings as Property.postedById is required — a listing needs an owner
  const user = await prisma.user.upsert({
    where: { email: 'seed@kiray.ca' },
    update: {},
    create: {
      email: 'seed@kiray.ca',
      password: 'seed-user-not-a-real-password',
      name: 'Kiray Seed',
      role: 'SELLER',
    },
  });

  // seeds should be idempotent — same result every run
  await prisma.property.deleteMany({ where: { postedById: user.id } });

  //  insert each listing
  for (const item of listings) {
    await prisma.property.create({
      data: {
        ...item,
        propertyType: item.propertyType as PropertyType,
        photos: [demoPhotos[listings.indexOf(item) % demoPhotos.length]],
        // slug: title + short random suffix
        slug: `${slugify(item.title, { lower: true, strict: true })}-${nanoid(6)}`,
        description: item.description,
        priceType: 'ONE_TIME', // buying = one-time price
        action: 'SELL', // buy-focused
        status: 'PUBLISHED', // visible in search
        city: 'Calgary',
        province: 'AB',
        postedById: user.id,
      },
    });
  }

  console.log(`✅ Seeded ${listings.length} Calgary listings`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
