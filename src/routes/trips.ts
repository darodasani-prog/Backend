import express from 'express';
import { db } from '../firebase.js';
import { collection, doc, setDoc, getDoc, getDocs, query, where, updateDoc, addDoc } from 'firebase/firestore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { calculateDistance, calculatePrice, generateOTP } from '../utils/helpers.js';

const router = express.Router();

router.post('/request', authenticate, authorize(['customer']), async (req: AuthRequest, res) => {
  try {
    const { pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, pickup_address, dropoff_address, cargo_type, cargo_weight } = req.body;
    
    const distance = calculateDistance(pickup_lat, pickup_lng, dropoff_lat, dropoff_lng);
    const price = calculatePrice(distance);

    const tripId = doc(collection(db, 'trips')).id;
    const tripData = {
      id: tripId,
      customer_id: req.user.id,
      pickup_lat, pickup_lng, dropoff_lat, dropoff_lng,
      pickup_address, dropoff_address,
      cargo_type, cargo_weight,
      price,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    await setDoc(doc(db, 'trips', tripId), tripData);
    res.status(201).json(tripData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/available', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const driverDoc = await getDoc(doc(db, 'drivers', req.user.id));
    if (!driverDoc.exists() || !driverDoc.data().is_online) {
      return res.status(400).json({ error: 'Driver must be online' });
    }

    const q = query(collection(db, 'trips'), where('status', '==', 'pending'));
    const querySnapshot = await getDocs(q);
    const trips = querySnapshot.docs.map(doc => doc.data());
    res.json(trips);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/accept', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const tripRef = doc(db, 'trips', req.params.id);
    const tripDoc = await getDoc(tripRef);
    if (!tripDoc.exists() || tripDoc.data().status !== 'pending') {
      return res.status(400).json({ error: 'Trip not available' });
    }

    const otp_code = generateOTP();
    await updateDoc(tripRef, {
      driver_id: req.user.id,
      status: 'accepted',
      otp_code
    });

    res.json({ ...tripDoc.data(), driver_id: req.user.id, status: 'accepted', otp_code });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/pickup', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const tripRef = doc(db, 'trips', req.params.id);
    const tripDoc = await getDoc(tripRef);
    if (!tripDoc.exists() || tripDoc.data().status !== 'accepted') {
      return res.status(400).json({ error: 'Invalid status' });
    }

    await updateDoc(tripRef, { status: 'picked_up' });
    res.json({ ...tripDoc.data(), status: 'picked_up' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/verify-otp', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const { otp_code } = req.body;
    const tripRef = doc(db, 'trips', req.params.id);
    const tripDoc = await getDoc(tripRef);
    if (!tripDoc.exists() || tripDoc.data().otp_code !== otp_code) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    await updateDoc(tripRef, {
      status: 'delivered',
      otp_verified_at: new Date().toISOString()
    });
    res.json({ ...tripDoc.data(), status: 'delivered', otp_verified_at: new Date().toISOString() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/complete', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const tripRef = doc(db, 'trips', req.params.id);
    const tripDoc = await getDoc(tripRef);
    if (!tripDoc.exists() || tripDoc.data().status !== 'delivered') {
      return res.status(400).json({ error: 'Invalid status' });
    }

    await updateDoc(tripRef, { status: 'completed' });

    // Update driver balance
    const driverRef = doc(db, 'drivers', req.user.id);
    const driverDoc = await getDoc(driverRef);
    const currentBalance = driverDoc.data()?.earnings_balance || 0;
    const earnings = tripDoc.data().price * 0.85;
    await updateDoc(driverRef, { earnings_balance: currentBalance + earnings });

    res.json({ success: true, earnings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
