import express from 'express';
import { db } from '../firebase.js';
import { collection, getDocs, query, where, doc, getDoc } from 'firebase/firestore';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/dashboard', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const tripsSnapshot = await getDocs(collection(db, 'trips'));
    const driversSnapshot = await getDocs(collection(db, 'drivers'));

    const trips = tripsSnapshot.docs.map(doc => doc.data());
    const drivers = driversSnapshot.docs.map(doc => doc.data());

    const totalTrips = trips.length;
    const activeTrips = trips.filter(t => ['accepted', 'picked_up', 'delivered'].includes(t.status)).length;
    const onlineDrivers = drivers.filter(d => d.is_online).length;
    const totalEarnings = trips.filter(t => t.status === 'completed').reduce((sum, t) => sum + t.price, 0);
    const platformCommission = totalEarnings * 0.15;

    res.json({
      totalTrips,
      activeTrips,
      onlineDrivers,
      totalEarnings,
      platformCommission
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/trips', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const { status } = req.query;
    let q = query(collection(db, 'trips'));
    if (status) q = query(collection(db, 'trips'), where('status', '==', status));

    const querySnapshot = await getDocs(q);
    const trips = querySnapshot.docs.map(doc => doc.data());
    res.json(trips);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/drivers', authenticate, authorize(['admin']), async (req, res) => {
  try {
    const querySnapshot = await getDocs(collection(db, 'drivers'));
    const drivers = querySnapshot.docs.map(doc => doc.data());
    res.json(drivers);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
