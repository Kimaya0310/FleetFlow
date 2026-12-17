import bcrypt from 'bcryptjs';
import { prisma } from '../config/database.js';
import { ROLES, RIDER_STATUS } from '../constants/index.js';

async function main() {
  const passwordHash = await bcrypt.hash('FleetFlow@2026', 12);

  await prisma.user.upsert({
    where: { email: 'ops@fleetflow.io' },
    update: {},
    create: {
      email: 'ops@fleetflow.io',
      fullName: 'Vikram Sethi',
      passwordHash,
      role: ROLES.ADMIN,
    },
  });

  const riderUser = await prisma.user.upsert({
    where: { email: 'arjun.rider@fleetflow.io' },
    update: {},
    create: {
      email: 'arjun.rider@fleetflow.io',
      fullName: 'Arjun Mehta',
      passwordHash,
      role: ROLES.RIDER,
    },
  });

  await prisma.rider.upsert({
    where: { userId: riderUser.id },
    update: {},
    create: {
      userId: riderUser.id,
      phone: '+91 98450 11234',
      vehicleNumber: 'KA-01-EV-4821',
      status: RIDER_STATUS.ONLINE,
      latitude: 12.9716,
      longitude: 77.6102,
      speedKmh: 34,
    },
  });

  await prisma.store.createMany({
    skipDuplicates: true,
    data: [
      {
        name: 'FreshBasket Hyperlocal',
        category: 'Grocery',
        zone: 'Central West',
        address: '100 Feet Road, Indiranagar',
        latitude: 12.9716,
        longitude: 77.6102,
      },
      {
        name: 'SpiceRoute Kitchen',
        category: 'Food',
        zone: 'East Corridor',
        address: '12th Main, HAL 2nd Stage',
        latitude: 12.9815,
        longitude: 77.6524,
      },
    ],
  });

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
