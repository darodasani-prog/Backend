import express from 'express';
import { db } from '../firebase.js';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

router.get('/location', authenticate, async (req: AuthRequest, res) => {
  try {
    const driverDoc = await getDoc(doc(db, 'drivers', req.user.id));
    if (!driverDoc.exists()) return res.status(404).json({ error: 'Driver not found' });
    const data = driverDoc.data();
    res.json({ lat: data.current_lat, lng: data.current_lng });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/location', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const { lat, lng } = req.body;
    const driverRef = doc(db, 'drivers', req.user.id);
    await updateDoc(driverRef, { current_lat: lat, current_lng: lng });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/toggle-online', authenticate, authorize(['driver']), async (req: AuthRequest, res) => {
  try {
    const { is_online } = req.body;
    const driverRef = doc(db, 'drivers', req.user.id);
    await updateDoc(driverRef, { is_online });
    res.json({ is_online });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
