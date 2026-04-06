import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { db } from '../firebase.js';
import { collection, doc, setDoc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_12345';

router.post('/register', [
  body('phone').isMobilePhone('any'),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['customer', 'driver']),
  body('full_name').notEmpty(),
  body('email').isEmail(),
], async (req: express.Request, res: express.Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { phone, password, role, full_name, email, license_number, vehicle_type, vehicle_plate } = req.body;
    
    // Check if phone exists
    const q = query(collection(db, 'users'), where('phone', '==', phone));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) return res.status(400).json({ error: 'Phone number already registered' });

    const password_hash = await bcrypt.hash(password, 10);
    const userId = doc(collection(db, 'users')).id;
    
    const userData = {
      id: userId,
      phone,
      password_hash,
      role,
      full_name,
      email,
      is_verified: false,
      created_at: new Date().toISOString()
    };

    await setDoc(doc(db, 'users', userId), userData);

    if (role === 'driver') {
      if (!license_number || !vehicle_type || !vehicle_plate) {
        return res.status(400).json({ error: 'Driver details required' });
      }
      await setDoc(doc(db, 'drivers', userId), {
        user_id: userId,
        license_number,
        vehicle_type,
        vehicle_plate,
        is_online: false,
        current_lat: 10.5105,
        current_lng: 7.4165,
        rating: 5.0,
        earnings_balance: 0
      });
    }

    const token = jwt.sign({ id: userId, role: role }, JWT_SECRET, { expiresIn: '24h' });
    res.status(201).json({ user: userData, token });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/login', async (req, res) => {
  const { phone, password } = req.body;
  try {
    const q = query(collection(db, 'users'), where('phone', '==', phone));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return res.status(401).json({ error: 'Invalid credentials' });

    const userDoc = querySnapshot.docs[0];
    const user = userDoc.data();

    if (!(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ user, token });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', authenticate, (req: any, res) => {
  res.json(req.user);
});

export default router;
