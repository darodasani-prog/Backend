import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs, query, where, deleteDoc } from 'firebase/firestore';
import bcrypt from 'bcryptjs';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function seed() {
  console.log('Seeding Firestore...');

  const password_hash = await bcrypt.hash('password123', 10);

  // Seed Customers
  const customers = [
    { id: 'cust1', phone: '08011111111', password_hash, role: 'customer', full_name: 'John Customer', email: 'john@example.com', is_verified: true },
    { id: 'cust2', phone: '08022222222', password_hash, role: 'customer', full_name: 'Jane Customer', email: 'jane@example.com', is_verified: true },
  ];

  for (const c of customers) {
    await setDoc(doc(db, 'users', c.id), { ...c, created_at: new Date().toISOString() });
  }

  // Seed Drivers
  const driversData = [
    { id: 'driver1', name: 'Driver One', phone: '09011111111', email: 'driver1@example.com', license: 'ABC12345', plate: 'KAD-001-AA' },
    { id: 'driver2', name: 'Driver Two', phone: '09022222222', email: 'driver2@example.com', license: 'DEF67890', plate: 'KAD-002-BB' },
    { id: 'driver3', name: 'Driver Three', phone: '09033333333', email: 'driver3@example.com', license: 'GHI11223', plate: 'KAD-003-CC' },
  ];

  for (const d of driversData) {
    await setDoc(doc(db, 'users', d.id), {
      phone: d.phone,
      password_hash,
      role: 'driver',
      full_name: d.name,
      email: d.email,
      is_verified: true,
      created_at: new Date().toISOString()
    });

    await setDoc(doc(db, 'drivers', d.id), {
      user_id: d.id,
      license_number: d.license,
      vehicle_type: 'Flatbed Truck',
      vehicle_plate: d.plate,
      is_online: true,
      current_lat: 10.5105,
      current_lng: 7.4165,
      rating: 4.8,
      earnings_balance: 0
    });
  }

  // Seed Admin
  await setDoc(doc(db, 'users', 'admin1'), {
    phone: '07011111111',
    password_hash,
    role: 'admin',
    full_name: 'Admin User',
    email: 'admin@trucklogix.com',
    is_verified: true,
    created_at: new Date().toISOString()
  });

  console.log('Seeding completed successfully');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
