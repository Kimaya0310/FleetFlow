import bcrypt from 'bcryptjs';
import { prisma } from '../config/database.js';
import {
  MAX_ACTIVE_ORDERS_PER_RIDER,
  ORDER_STATUS,
  RIDER_STATUS,
  ROLES,
  VEHICLE_TYPE,
} from '../constants/index.js';
import { haversineDistanceKm } from '../utils/geo.js';

const DEMO_PASSWORD = 'FleetFlow@2026';
const ADMIN_EMAIL = 'ops@fleetflow.io';
const DEMO_RIDER_EMAIL = 'arjun.rider@fleetflow.io';

const stores = [
  { name: 'FreshBasket Hyperlocal', category: 'Grocery', zone: 'Indiranagar', address: '100 Feet Road, Indiranagar', latitude: 12.9716, longitude: 77.6102 },
  { name: 'SpiceRoute Kitchen', category: 'Food', zone: 'HAL 2nd Stage', address: '12th Main, HAL 2nd Stage', latitude: 12.9815, longitude: 77.6524 },
  { name: 'GreenLeaf Organics', category: 'Grocery', zone: 'Koramangala', address: '80 Feet Road, Koramangala', latitude: 12.9352, longitude: 77.6245 },
  { name: 'QuickBite Express', category: 'Food', zone: 'Whitefield', address: 'ITPL Main Road, Whitefield', latitude: 12.9698, longitude: 77.7499 },
  { name: 'UrbanMart 24x7', category: 'Grocery', zone: 'Jayanagar', address: '4th Block, Jayanagar', latitude: 12.9250, longitude: 77.5838 },
];

const riderDefinitions = [
  { name: 'Arjun Mehta', email: DEMO_RIDER_EMAIL, phone: '+91 98450 11234', vehicleType: VEHICLE_TYPE.SCOOTER, vehicleNumber: 'KA-01-EV-4821' },
  { name: 'Nisha Rao', email: 'rider02@fleetflow.io', phone: '+91 98450 11235', vehicleType: VEHICLE_TYPE.MOTORCYCLE, vehicleNumber: 'KA-03-MC-2302' },
  { name: 'Kabir Nair', email: 'rider03@fleetflow.io', phone: '+91 98450 11236', vehicleType: VEHICLE_TYPE.BICYCLE, vehicleNumber: 'KA-05-CY-3103' },
  { name: 'Meera Iyer', email: 'rider04@fleetflow.io', phone: '+91 98450 11237', vehicleType: VEHICLE_TYPE.SCOOTER, vehicleNumber: 'KA-03-EV-4404' },
  { name: 'Rohan Das', email: 'rider05@fleetflow.io', phone: '+91 98450 11238', vehicleType: VEHICLE_TYPE.MOTORCYCLE, vehicleNumber: 'KA-51-MC-5505' },
  { name: 'Tara Kulkarni', email: 'rider06@fleetflow.io', phone: '+91 98450 11239', vehicleType: VEHICLE_TYPE.SCOOTER, vehicleNumber: 'KA-01-EV-6606' },
  { name: 'Dev Menon', email: 'rider07@fleetflow.io', phone: '+91 98450 11240', vehicleType: VEHICLE_TYPE.BICYCLE, vehicleNumber: 'KA-04-CY-7707' },
  { name: 'Ananya Bose', email: 'rider08@fleetflow.io', phone: '+91 98450 11241', vehicleType: VEHICLE_TYPE.MOTORCYCLE, vehicleNumber: 'KA-02-MC-8808' },
  { name: 'Ishaan Shah', email: 'rider09@fleetflow.io', phone: '+91 98450 11242', vehicleType: VEHICLE_TYPE.SCOOTER, vehicleNumber: 'KA-03-EV-9909' },
  { name: 'Pooja Shetty', email: 'rider10@fleetflow.io', phone: '+91 98450 11243', vehicleType: VEHICLE_TYPE.MOTORCYCLE, vehicleNumber: 'KA-04-MC-1010' },
];

const customers = [
  'Ananya Sharma', 'Rohan Kulkarni', 'Meera Nair', 'Vikram Rao', 'Priya Menon',
  'Siddharth Verma', 'Aditi Joshi', 'Karan Reddy', 'Ira Fernandes', 'Neel Kapoor',
];

const minutesBefore = (date, minutes) => new Date(date.getTime() - minutes * 60_000);
const minutesAfter = (date, minutes) => new Date(date.getTime() + minutes * 60_000);

function riderWorkload(index) {
  if (index < 2) return { activeOrdersCount: 2, status: RIDER_STATUS.BUSY };
  if (index < 8) return { activeOrdersCount: 1, status: RIDER_STATUS.AVAILABLE };
  if (index === 8) return { activeOrdersCount: 0, status: RIDER_STATUS.ONLINE };
  return { activeOrdersCount: 0, status: RIDER_STATUS.OFFLINE };
}

function activeAssignment(index) {
  // Two riders have two active orders (capacity); six have one each.
  const riderIndexes = [0, 0, 1, 1, 2, 3, 4, 5, 6, 7];
  return riderIndexes[index] ?? null;
}

function orderPlan(sequence, now, riderRecords, storeRecords) {
  let status;
  if (sequence <= 40) status = ORDER_STATUS.PLACED;
  else if (sequence <= 80) status = ORDER_STATUS.ACCEPTED;
  else if (sequence <= 88) status = ORDER_STATUS.RIDER_ASSIGNED;
  else if (sequence <= 90) status = ORDER_STATUS.PICKED_UP;
  else if (sequence <= 160) status = ORDER_STATUS.DELIVERED;
  else status = ORDER_STATUS.CANCELLED;

  const store = storeRecords[(sequence - 1) % storeRecords.length];
  const activeIndex = status === ORDER_STATUS.RIDER_ASSIGNED
    ? sequence - 81
    : status === ORDER_STATUS.PICKED_UP ? 8 + sequence - 89 : null;
  let rider = activeIndex === null ? null : riderRecords[activeAssignment(activeIndex)];
  if (status === ORDER_STATUS.DELIVERED) rider = riderRecords[(sequence - 91) % riderRecords.length];

  const customerLat = Number((store.latitude + (((sequence % 7) - 3) || 1) * 0.004).toFixed(6));
  const customerLng = Number((store.longitude + (((sequence % 9) - 4) || 1) * 0.004).toFixed(6));
  const distanceKm = Number(haversineDistanceKm(store.latitude, store.longitude, customerLat, customerLng).toFixed(2));
  const createdAt = status === ORDER_STATUS.PLACED
    ? minutesBefore(now, (sequence % 80) / 60)
    : status === ORDER_STATUS.ACCEPTED
      ? minutesBefore(now, 30 + (sequence % 90))
      : status === ORDER_STATUS.RIDER_ASSIGNED || status === ORDER_STATUS.PICKED_UP
        ? minutesBefore(now, 20 + (sequence % 25))
        : status === ORDER_STATUS.DELIVERED
          ? minutesBefore(now, 180 + ((sequence - 91) * 30))
          : minutesBefore(now, 45 + ((sequence - 161) * 20));

  const acceptedAt = [ORDER_STATUS.ACCEPTED, ORDER_STATUS.RIDER_ASSIGNED, ORDER_STATUS.PICKED_UP, ORDER_STATUS.DELIVERED].includes(status)
    || (status === ORDER_STATUS.CANCELLED && sequence > 180)
    ? minutesAfter(createdAt, 3 + (sequence % 5))
    : null;
  const assignedAt = [ORDER_STATUS.RIDER_ASSIGNED, ORDER_STATUS.PICKED_UP, ORDER_STATUS.DELIVERED].includes(status)
    ? minutesAfter(acceptedAt, 2 + (sequence % 4))
    : null;
  const pickedUpAt = [ORDER_STATUS.PICKED_UP, ORDER_STATUS.DELIVERED].includes(status)
    ? minutesAfter(assignedAt, 3 + (sequence % 5))
    : null;
  const deliveredAt = status === ORDER_STATUS.DELIVERED
    ? minutesAfter(pickedUpAt, 15 + (sequence % 35))
    : null;
  const cancelledAt = status === ORDER_STATUS.CANCELLED
    ? minutesAfter(acceptedAt || createdAt, 4 + (sequence % 8))
    : null;

  const history = [{ fromStatus: null, toStatus: ORDER_STATUS.PLACED, createdAt, note: 'Demo order placed' }];
  if (acceptedAt) history.push({ fromStatus: ORDER_STATUS.PLACED, toStatus: ORDER_STATUS.ACCEPTED, createdAt: acceptedAt, note: 'Accepted by operations' });
  if (assignedAt) history.push({ fromStatus: ORDER_STATUS.ACCEPTED, toStatus: ORDER_STATUS.RIDER_ASSIGNED, createdAt: assignedAt, note: 'Assigned to demo rider' });
  if (pickedUpAt) history.push({ fromStatus: ORDER_STATUS.RIDER_ASSIGNED, toStatus: ORDER_STATUS.PICKED_UP, createdAt: pickedUpAt, note: 'Picked up from store' });
  if (deliveredAt) history.push({ fromStatus: ORDER_STATUS.PICKED_UP, toStatus: ORDER_STATUS.DELIVERED, createdAt: deliveredAt, note: 'Delivered to customer' });
  if (cancelledAt) history.push({
    fromStatus: acceptedAt ? ORDER_STATUS.ACCEPTED : ORDER_STATUS.PLACED,
    toStatus: ORDER_STATUS.CANCELLED,
    createdAt: cancelledAt,
    note: 'Cancelled before rider assignment',
  });

  return {
    orderCode: `DEMO-${String(sequence).padStart(4, '0')}`,
    storeId: store.id,
    riderId: rider?.id || null,
    customerName: customers[(sequence - 1) % customers.length],
    customerPhone: `+91 90000 ${String(10000 + sequence).slice(-5)}`,
    deliveryAddress: `${100 + sequence} ${['Market Street', 'Oak Avenue', 'Lakeview Road', 'Garden Lane'][sequence % 4]}, ${store.zone}`,
    deliveryLatitude: customerLat,
    deliveryLongitude: customerLng,
    amount: Number((12 + ((sequence * 7) % 125) + ((sequence % 100) / 100)).toFixed(2)),
    itemCount: 1 + (sequence % 8),
    distanceKm,
    estimatedMinutes: Math.max(8, Math.round(distanceKm * 4.5 + 5)),
    status,
    acceptedAt,
    assignedAt,
    pickedUpAt,
    deliveredAt,
    cancelledAt,
    cancellationReason: cancelledAt ? 'Cancelled before rider assignment' : null,
    createdAt,
    history,
  };
}

async function upsertStore(definition) {
  const existing = await prisma.store.findFirst({ where: { name: definition.name } });
  if (existing) {
    return prisma.store.update({ where: { id: existing.id }, data: { ...definition, isActive: true, deletedAt: null } });
  }
  return prisma.store.create({ data: definition });
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const now = new Date();

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { fullName: 'FleetFlow Admin', passwordHash, role: ROLES.ADMIN, isActive: true, deletedAt: null },
    create: { email: ADMIN_EMAIL, fullName: 'FleetFlow Admin', passwordHash, role: ROLES.ADMIN },
  });

  const storeRecords = [];
  for (const definition of stores) storeRecords.push(await upsertStore(definition));

  const riderRecords = [];
  for (let index = 0; index < riderDefinitions.length; index += 1) {
    const definition = riderDefinitions[index];
    const user = await prisma.user.upsert({
      where: { email: definition.email },
      update: { fullName: definition.name, passwordHash, role: ROLES.RIDER, isActive: true, deletedAt: null },
      create: { email: definition.email, fullName: definition.name, passwordHash, role: ROLES.RIDER },
    });
    const workload = riderWorkload(index);
    const rider = await prisma.rider.upsert({
      where: { userId: user.id },
      update: {
        phone: definition.phone,
        vehicleType: definition.vehicleType,
        vehicleNumber: definition.vehicleNumber,
        status: workload.status,
        activeOrdersCount: workload.activeOrdersCount,
        maximumActiveOrders: MAX_ACTIVE_ORDERS_PER_RIDER,
        latitude: Number((stores[[0, 1, 4, 0, 1, 2, 3, 4, 2, 0][index]].latitude + ((index % 3) - 1) * 0.003).toFixed(6)),
        longitude: Number((stores[[0, 1, 4, 0, 1, 2, 3, 4, 2, 0][index]].longitude + ((index % 4) - 1.5) * 0.003).toFixed(6)),
        speedKmh: workload.activeOrdersCount > 0 ? 28 + (index % 13) : 0,
        heading: (index * 37) % 360,
        lastLocationAt: now,
        lastAssignedAt: index < 8 ? now : null,
        deletedAt: null,
      },
      create: {
        userId: user.id,
        phone: definition.phone,
        vehicleType: definition.vehicleType,
        vehicleNumber: definition.vehicleNumber,
        status: workload.status,
        activeOrdersCount: workload.activeOrdersCount,
        maximumActiveOrders: MAX_ACTIVE_ORDERS_PER_RIDER,
        latitude: Number((stores[[0, 1, 4, 0, 1, 2, 3, 4, 2, 0][index]].latitude + ((index % 3) - 1) * 0.003).toFixed(6)),
        longitude: Number((stores[[0, 1, 4, 0, 1, 2, 3, 4, 2, 0][index]].longitude + ((index % 4) - 1.5) * 0.003).toFixed(6)),
        speedKmh: workload.activeOrdersCount > 0 ? 28 + (index % 13) : 0,
        heading: (index * 37) % 360,
        lastLocationAt: now,
        lastAssignedAt: index < 8 ? now : null,
      },
    });
    riderRecords.push({ ...rider, user });
  }

  const plans = Array.from({ length: 200 }, (_, index) => orderPlan(index + 1, now, riderRecords, storeRecords));
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const completedToday = new Map(riderRecords.map(({ id }) => [id, 0]));
  plans.forEach((plan) => {
    if (plan.deliveredAt && plan.deliveredAt >= startOfDay && plan.riderId) {
      completedToday.set(plan.riderId, completedToday.get(plan.riderId) + 1);
    }
  });
  for (const rider of riderRecords) {
    await prisma.rider.update({ where: { id: rider.id }, data: { deliveriesToday: completedToday.get(rider.id) } });
  }
  const savedOrders = [];
  for (const plan of plans) {
    const { history, ...orderData } = plan;
    const saved = await prisma.order.upsert({
      where: { orderCode: plan.orderCode },
      update: orderData,
      create: orderData,
      select: { id: true, orderCode: true },
    });
    savedOrders.push({ ...saved, plan });
  }

  const orderIds = savedOrders.map(({ id }) => id);
  await prisma.orderHistory.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderAssignmentHistory.deleteMany({ where: { orderId: { in: orderIds } } });
  await prisma.orderHistory.createMany({
    data: savedOrders.flatMap(({ id, plan }) => plan.history.map((item) => ({
      orderId: id,
      fromStatus: item.fromStatus,
      toStatus: item.toStatus,
      changedById: admin.id,
      note: item.note,
      createdAt: item.createdAt,
    }))),
  });
  await prisma.orderAssignmentHistory.createMany({
    data: savedOrders
      .filter(({ plan }) => plan.riderId && plan.assignedAt)
      .map(({ id, plan }) => ({
        orderId: id,
        riderId: plan.riderId,
        changedById: admin.id,
        distanceKm: plan.distanceKm,
        note: 'Seeded demo rider assignment',
        createdAt: plan.assignedAt,
      })),
  });

  const statusCounts = plans.reduce((counts, order) => {
    counts[order.status] = (counts[order.status] || 0) + 1;
    return counts;
  }, {});
  console.log(`Seed complete: ${storeRecords.length} stores, ${riderRecords.length} riders, ${savedOrders.length} orders.`);
  console.log('Order statuses:', statusCounts);
  console.log(`Demo admin: ${ADMIN_EMAIL}`);
  console.log(`Demo rider: ${DEMO_RIDER_EMAIL}`);
  console.log(`Shared demo password: ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
