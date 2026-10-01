const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const categories = await prisma.category.findMany();
  console.log('--- DATABASE HEALTH CHECK ---');
  console.log(`Total Categories: ${categories.length}`);
  console.log(`First Category Schema Check:`, Object.keys(categories[0]));
  
  const banners = await prisma.banner.findMany();
  console.log(`Total Banners: ${banners.length}`);
}
main();
