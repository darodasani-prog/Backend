import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';

import { db } from './src/firebase.js';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import authRoutes from './src/routes/auth.js';
import tripRoutes from './src/routes/trips.js';
import driverRoutes from './src/routes/drivers.js';
import adminRoutes from './src/routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_12345';

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: '*' }
  });

  app.use(cors());
  app.use(express.json());

  console.log('Firebase initialized');

  // API Routes
  app.use('/auth', authRoutes);
  app.use('/trips', tripRoutes);
  app.use('/drivers', driverRoutes);
  app.use('/admin', adminRoutes);

  // Socket.io Authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));
    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) return next(new Error('Authentication error'));
      (socket as any).user = decoded;
      next();
    });
  });

  // Socket.io Handlers
  io.on('connection', (socket) => {
    const user = (socket as any).user;
    console.log(`User connected: ${user.id} (${user.role})`);

    socket.join(user.id); // Join personal room
    if (user.role === 'driver') socket.join('drivers');

    socket.on('driver_location_update', async (data) => {
      const { lat, lng, tripId } = data;
      // Update DB
      const driverRef = doc(db, 'drivers', user.id);
      await updateDoc(driverRef, { current_lat: lat, current_lng: lng });
      
      // Broadcast to customer if trip is active
      if (tripId) {
        const tripDoc = await getDoc(doc(db, 'trips', tripId));
        if (tripDoc.exists()) {
          const trip = tripDoc.data();
          io.to(trip.customer_id).emit('driver_location_update', { lat, lng, tripId });
        }
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${user.id}`);
    });
  });

  // Global Socket Access for Routes
  app.set('io', io);

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
