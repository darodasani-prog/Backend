import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { db } from '../firebase.js';
import { doc, getDoc } from 'firebase/firestore';

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_12345';

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const userDoc = await getDoc(doc(db, 'users', decoded.id));
    if (!userDoc.exists()) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = userDoc.data();
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

export const authorize = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};
