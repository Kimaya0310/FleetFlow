import {
  PrismaClient,
  RoleType,
  UserStatus,
  RiderAvailability,
  StoreStatus,
  OrderStatus,
  NotificationType,
} from '@prisma/client';
import { randomBytes, scryptSync } from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

const INDIAN_STORES = [
  {
    storeName: 'FleetFlow Hub — Indiranagar, Bengaluru',
    latitude: 12.978369,
    longitude: 77.640836,
    address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    contactNumber: '+91-80-4123-1001',
    city: 'Bengaluru',
  },
  {
    storeName: 'FleetFlow Hub — Bandra West, Mumbai',
    latitude: 19.059559,
    longitude: 72.829529,
    address: 'Hill Road, Bandra West, Mumbai, Maharashtra 400050',
    contactNumber: '+91-22-2640-2002',
    city: 'Mumbai',
  },
  {
    storeName: 'FleetFlow Hub — Connaught Place, New Delhi',
    latitude: 28.631451,
    longitude: 77.216667,
    address: 'Block B, Inner Circle, Connaught Place, New Delhi, Delhi 110001',
    contactNumber: '+91-11-4352-3003',
    city: 'New Delhi',
  },
  {
    storeName: 'FleetFlow Hub — Madhapur, Hyderabad',
    latitude: 17.448294,
    longitude: 78.391487,
    address: 'HITEC City Main Road, Madhapur, Hyderabad, Telangana 500081',
    contactNumber: '+91-40-4012-4004',
    city: 'Hyderabad',
  },
  {
    storeName: 'FleetFlow Hub — Koregaon Park, Pune',
    latitude: 18.536208,
    longitude: 73.893975,
    address: 'Lane 7, Koregaon Park, Pune, Maharashtra 411001',
    contactNumber: '+91-20-2615-5005',
    city: 'Pune',
  },
];

const RIDER_PROFILES = [
  { name: 'Aarav Sharma', email: 'aarav.sharma@fleetflow.in', cityIdx: 0 },
  { name: 'Vikram Nair', email: 'vikram.nair@fleetflow.in', cityIdx: 0 },
  { name: 'Rohan Deshmukh', email: 'rohan.deshmukh@fleetflow.in', cityIdx: 1 },
  { name: 'Siddharth Kulkarni', email: 'siddharth.k@fleetflow.in', cityIdx: 1 },
  { name: 'Kabir Verma', email: 'kabir.verma@fleetflow.in', cityIdx: 2 },
  { name: 'Arjun Malhotra', email: 'arjun.malhotra@fleetflow.in', cityIdx: 2 },
  { name: 'Karthik Reddy', email: 'karthik.reddy@fleetflow.in', cityIdx: 3 },
  { name: 'Pranav Rao', email: 'pranav.rao@fleetflow.in', cityIdx: 3 },
  { name: 'Omkar Joshi', email: 'omkar.joshi@fleetflow.in', cityIdx: 4 },
  { name: 'Nikhil Patil', email: 'nikhil.patil@fleetflow.in', cityIdx: 4 },
];

const CUSTOMER_NAMES = [
  'Ananya Iyer', 'Diya Menon', 'Ishaan Gupta', 'Meera Krishnan',
  'Riya Chatterjee', 'Aditya Joshi', 'Sneha Kapoor', 'Varun Mehta',
  'Pooja Agarwal', 'Rahul Saxena', 'Tanvi Bhat', 'Kunal Bansal',
  'Neha Kulkarni', 'Devansh Patel', 'Shruti Tiwari', 'Manish Sinha',
];

const STATUS_WEIGHTS: { status: OrderStatus; weight: number }[] = [
  { status: OrderStatus.DELIVERED, weight: 90 },
  { status: OrderStatus.PICKED_UP, weight: 25 },
  { status: OrderStatus.RIDER_ASSIGNED, weight: 25 },
  { status: OrderStatus.ACCEPTED, weight: 20 },
  { status: OrderStatus.PLACED, weight: 20 },
  { status: OrderStatus.CANCELLED, weight: 20 },
];

function buildStatusPool(): OrderStatus[] {
  const pool: OrderStatus[] = [];
  for (const item of STATUS_WEIGHTS) {
    for (let i = 0; i < item.weight; i++) {
      pool.push(item.status);
    }
  }
  return pool;
}

async function main() {
  console.log('Seeding FleetFlow database...');

  // 1. Roles
  const adminRole = await prisma.role.upsert({
    where: { name: RoleType.ADMIN },
    update: {},
    create: {
      name: RoleType.ADMIN,
      description: 'Operations administrator with full console access',
      permissions: [
        'orders:read', 'orders:write', 'orders:assign',
        'riders:read', 'riders:write',
        'stores:read', 'stores:write',
        'settings:write', 'logs:read', 'analytics:read',
      ],
    },
  });

  const riderRole = await prisma.role.upsert({
    where: { name: RoleType.RIDER },
    update: {},
    create: {
      name: RoleType.RIDER,
      description: 'Delivery partner with order fulfillment and telemetry access',
      permissions: [
        'orders:read_assigned', 'orders:update_status',
        'rider:update_location', 'rider:update_availability',
      ],
    },
  });

  // 2. Admin User (1 Admin)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@fleetflow.in' },
    update: {},
    create: {
      name: 'FleetFlow Operations Admin',
      email: 'admin@fleetflow.in',
      passwordHash: hashPassword('Admin@FleetFlow2026!'),
      roleId: adminRole.id,
      status: UserStatus.ACTIVE,
      lastLoginAt: new Date(),
    },
  });

  // 3. Stores (5 Stores across Indian metros)
  const stores = [];
  for (let i = 0; i < INDIAN_STORES.length; i++) {
    const s = INDIAN_STORES[i];
    const existing = await prisma.store.findFirst({
      where: { storeName: s.storeName },
    });
    const store =
      existing ??
      (await prisma.store.create({
        data: {
          storeName: s.storeName,
          latitude: s.latitude,
          longitude: s.longitude,
          address: s.address,
          contactNumber: s.contactNumber,
          status: i === 4 ? StoreStatus.ACTIVE : StoreStatus.ACTIVE,
        },
      }));
    stores.push({ ...store, city: s.city });
  }

  // 4. Riders (10 Riders linked to 10 Rider Users)
  const riders = [];
  for (let i = 0; i < RIDER_PROFILES.length; i++) {
    const profile = RIDER_PROFILES[i];
    const store = stores[profile.cityIdx];
    const isOnline = i < 8; // 8 online, 2 offline
    const availability = !isOnline
      ? RiderAvailability.OFFLINE
      : i % 3 === 0
        ? RiderAvailability.BUSY
        : RiderAvailability.AVAILABLE;

    const user = await prisma.user.upsert({
      where: { email: profile.email },
      update: {},
      create: {
        name: profile.name,
        email: profile.email,
        passwordHash: hashPassword('Rider@FleetFlow2026!'),
        roleId: riderRole.id,
        status: UserStatus.ACTIVE,
        lastLoginAt: isOnline ? new Date() : null,
      },
    });

    const rider = await prisma.rider.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        currentLatitude: Number((Number(store.latitude) + randomBetween(-0.025, 0.025)).toFixed(6)),
        currentLongitude: Number((Number(store.longitude) + randomBetween(-0.025, 0.025)).toFixed(6)),
        availability,
        currentSpeed: isOnline ? Number(randomBetween(12, 42).toFixed(2)) : 0,
        activeOrdersCount: 0,
        onlineStatus: isOnline,
        lastLocationAt: isOnline ? new Date() : null,
      },
    });
    riders.push({ rider, user, cityIdx: profile.cityIdx });
  }

  // 5. Orders (200 Orders) + OrderHistory + Notifications
  const existingOrderCount = await prisma.order.count();
  if (existingOrderCount === 0) {
    const statusPool = buildStatusPool();
    const riderActiveCounts = new Map<string, number>();
    const now = Date.now();

    for (let i = 0; i < 200; i++) {
      const storeIdx = i % stores.length;
      const store = stores[storeIdx];
      const cityRiders = riders.filter((r) => r.cityIdx === storeIdx);
      const chosenRider = cityRiders[i % cityRiders.length];

      const status = statusPool[i];
      const needsRider =
        status === OrderStatus.RIDER_ASSIGNED ||
        status === OrderStatus.PICKED_UP ||
        status === OrderStatus.DELIVERED ||
        (status === OrderStatus.CANCELLED && i % 2 === 0);

      const riderId = needsRider ? chosenRider.rider.id : null;
      if (status === OrderStatus.RIDER_ASSIGNED || status === OrderStatus.PICKED_UP) {
        riderActiveCounts.set(chosenRider.rider.id, (riderActiveCounts.get(chosenRider.rider.id) ?? 0) + 1);
      }

      const custLat = Number((Number(store.latitude) + randomBetween(-0.045, 0.045)).toFixed(6));
      const custLng = Number((Number(store.longitude) + randomBetween(-0.045, 0.045)).toFixed(6));
      const distance = Math.max(0.5, haversineKm(Number(store.latitude), Number(store.longitude), custLat, custLng));
      const estimatedTime = Math.max(10, Math.round(distance * 4.5 + randomInt(5, 15)));
      const amount = Number(randomBetween(149, 2499).toFixed(2));

      // Spread timestamps across the last 14 days
      const createdAt = new Date(now - randomInt(5, 14 * 24 * 60) * 60 * 1000);
      const acceptedAt =
        status !== OrderStatus.PLACED ? new Date(createdAt.getTime() + randomInt(1, 5) * 60_000) : null;
      const pickedUpAt =
        status === OrderStatus.PICKED_UP || status === OrderStatus.DELIVERED
          ? new Date((acceptedAt ?? createdAt).getTime() + randomInt(6, 15) * 60_000)
          : null;
      const deliveredAt =
        status === OrderStatus.DELIVERED
          ? new Date((pickedUpAt ?? createdAt).getTime() + randomInt(10, 35) * 60_000)
          : null;
      const cancelledAt =
        status === OrderStatus.CANCELLED
          ? new Date(createdAt.getTime() + randomInt(2, 20) * 60_000)
          : null;

      const orderNumber = `FF-20261216-${String(i + 1).padStart(4, '0')}`;
      const customerName = CUSTOMER_NAMES[i % CUSTOMER_NAMES.length];

      const order = await prisma.order.create({
        data: {
          orderNumber,
          storeId: store.id,
          riderId,
          customerName,
          customerLatitude: custLat,
          customerLongitude: custLng,
          deliveryAddress: `Flat ${randomInt(101, 904)}, Sector ${randomInt(1, 25)}, ${store.city}`,
          amount,
          distance,
          estimatedTime,
          status,
          createdAt,
          acceptedAt,
          pickedUpAt,
          deliveredAt,
          cancelledAt,
        },
      });

      // Build chronological OrderHistory entries
      const transitions: Array<{
        oldStatus: OrderStatus | null;
        newStatus: OrderStatus;
        changedBy: string;
        timestamp: Date;
        reason: string;
      }> = [
        {
          oldStatus: null,
          newStatus: OrderStatus.PLACED,
          changedBy: adminUser.id,
          timestamp: createdAt,
          reason: 'Order placed by customer',
        },
      ];

      if (acceptedAt) {
        transitions.push({
          oldStatus: OrderStatus.PLACED,
          newStatus: OrderStatus.ACCEPTED,
          changedBy: adminUser.id,
          timestamp: acceptedAt,
          reason: 'Store confirmed inventory and accepted order',
        });
      }

      if (
        riderId &&
        (status === OrderStatus.RIDER_ASSIGNED ||
          status === OrderStatus.PICKED_UP ||
          status === OrderStatus.DELIVERED)
      ) {
        transitions.push({
          oldStatus: OrderStatus.ACCEPTED,
          newStatus: OrderStatus.RIDER_ASSIGNED,
          changedBy: adminUser.id,
          timestamp: new Date((acceptedAt ?? createdAt).getTime() + 60_000),
          reason: `Assigned to rider ${chosenRider.user.name}`,
        });
      }

      if (pickedUpAt) {
        transitions.push({
          oldStatus: OrderStatus.RIDER_ASSIGNED,
          newStatus: OrderStatus.PICKED_UP,
          changedBy: chosenRider.user.id,
          timestamp: pickedUpAt,
          reason: 'Rider picked up package from hub',
        });
      }

      if (deliveredAt) {
        transitions.push({
          oldStatus: OrderStatus.PICKED_UP,
          newStatus: OrderStatus.DELIVERED,
          changedBy: chosenRider.user.id,
          timestamp: deliveredAt,
          reason: 'Delivered to customer with OTP verification',
        });
      }

      if (cancelledAt) {
        transitions.push({
          oldStatus: acceptedAt ? OrderStatus.ACCEPTED : OrderStatus.PLACED,
          newStatus: OrderStatus.CANCELLED,
          changedBy: adminUser.id,
          timestamp: cancelledAt,
          reason: i % 2 === 0 ? 'Customer requested cancellation' : 'Store out of stock',
        });
      }

      await prisma.orderHistory.createMany({
        data: transitions.map((t) => ({
          orderId: order.id,
          oldStatus: t.oldStatus,
          newStatus: t.newStatus,
          changedBy: t.changedBy,
          reason: t.reason,
          timestamp: t.timestamp,
        })),
      });

      // Sample notifications for active assignments
      if (status === OrderStatus.RIDER_ASSIGNED && riderId) {
        await prisma.notification.create({
          data: {
            recipientId: chosenRider.user.id,
            type: NotificationType.ORDER_ASSIGNED,
            title: `New Order Assigned: ${orderNumber}`,
            message: `Pick up from ${store.storeName} (${distance} km, ETA ${estimatedTime} min).`,
            read: false,
            createdAt,
          },
        });
      }
    }

    // Sync activeOrdersCount on riders
    for (const [riderId, count] of riderActiveCounts.entries()) {
      await prisma.rider.update({
        where: { id: riderId },
        data: { activeOrdersCount: count },
      });
    }
  }

  // 6. Default Settings
  const defaultSettings = [
    {
      key: 'dispatch.max_active_orders_per_rider',
      value: { limit: 3 },
      category: 'DISPATCH',
      description: 'Maximum concurrent active deliveries allowed per rider',
    },
    {
      key: 'dispatch.auto_assign_radius_km',
      value: { radiusKm: 5.0 },
      category: 'DISPATCH',
      description: 'Maximum radius in kilometers for auto-matching available riders',
    },
    {
      key: 'sla.target_delivery_minutes',
      value: { targetMinutes: 30, warningMinutes: 25 },
      category: 'SLA',
      description: 'Delivery SLA threshold for operations alerts',
    },
  ];

  for (const setting of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: {
        ...setting,
        updatedBy: adminUser.id,
      },
    });
  }

  // 7. System Log
  await prisma.systemLog.create({
    data: {
      userId: adminUser.id,
      action: 'DATABASE_SEEDED',
      entity: 'System',
      description: 'Seeded 1 Admin, 10 Riders, 5 Stores, and 200 Orders across Indian cities.',
      ipAddress: '127.0.0.1',
    },
  });

  // 8. Analytics Cache
  await prisma.analyticsCache.upsert({
    where: { metricKey: 'dashboard:summary:latest' },
    update: {},
    create: {
      metricKey: 'dashboard:summary:latest',
      payload: {
        totalOrders: 200,
        activeRiders: 8,
        activeStores: 5,
      },
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  console.log('FleetFlow seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
