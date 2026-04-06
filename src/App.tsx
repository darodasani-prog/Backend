import React, { useState, useEffect } from 'react';
import { Truck, MapPin, User, Shield, Navigation, Package, DollarSign, Star, LogIn, LogOut, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io } from 'socket.io-client';

const API_URL = ''; // Use relative path for proxy

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [trips, setTrips] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);

  useEffect(() => {
    if (token) {
      fetchUser();
    }
  }, [token]);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchAdminData();
    }
  }, [user]);

  const fetchUser = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        logout();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAdminData = async () => {
    try {
      const [statsRes, tripsRes, driversRes] = await Promise.all([
        fetch(`${API_URL}/admin/dashboard`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/admin/trips`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/admin/drivers`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (tripsRes.ok) setTrips(await tripsRes.json());
      if (driversRes.ok) setDrivers(await driversRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const login = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const phone = formData.get('phone');
    const password = formData.get('password');

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        localStorage.setItem('token', data.token);
        setUser(data.user);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Connection failed');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md"
        >
          <div className="flex items-center justify-center mb-8 gap-3">
            <div className="bg-orange-500 p-3 rounded-xl">
              <Truck className="text-white w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">TruckLogix</h1>
          </div>
          
          <form onSubmit={login} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input 
                name="phone" 
                type="text" 
                placeholder="08011111111"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input 
                name="password" 
                type="password" 
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {loading ? 'Logging in...' : <><LogIn size={20} /> Sign In</>}
            </button>
          </form>
          
          <div className="mt-8 pt-8 border-t border-gray-100 text-center">
            <p className="text-gray-500 text-sm">
              Demo Credentials:<br/>
              Admin: 07011111111 / password123<br/>
              Customer: 08011111111 / password123<br/>
              Driver: 09011111111 / password123
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <Truck className="text-orange-500 w-6 h-6" />
          <span className="text-xl font-bold text-gray-900">TruckLogix</span>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          <NavItem 
            icon={<Activity size={20} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <NavItem 
            icon={<Navigation size={20} />} 
            label="Trips" 
            active={activeTab === 'trips'} 
            onClick={() => setActiveTab('trips')} 
          />
          <NavItem 
            icon={<User size={20} />} 
            label="Drivers" 
            active={activeTab === 'drivers'} 
            onClick={() => setActiveTab('drivers')} 
          />
          <NavItem 
            icon={<Shield size={20} />} 
            label="Admin" 
            active={activeTab === 'admin'} 
            onClick={() => setActiveTab('admin')} 
          />
        </nav>
        
        <div className="p-4 border-t border-gray-100">
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <h2 className="text-xl font-semibold text-gray-800 capitalize">{activeTab}</h2>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{user.full_name}</p>
              <p className="text-xs text-gray-500 capitalize">{user.role}</p>
            </div>
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold">
              {user.full_name[0]}
            </div>
          </div>
        </header>

        <main className="p-8 overflow-y-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {stats && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard icon={<Navigation className="text-blue-500" />} label="Total Trips" value={stats.totalTrips} />
                    <StatCard icon={<Activity className="text-green-500" />} label="Active Trips" value={stats.activeTrips} />
                    <StatCard icon={<User className="text-purple-500" />} label="Online Drivers" value={stats.onlineDrivers} />
                    <StatCard icon={<DollarSign className="text-orange-500" />} label="Total Revenue" value={`₦${stats.totalEarnings.toLocaleString()}`} />
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold mb-4">Recent Trips</h3>
                    <div className="space-y-4">
                      {trips.slice(0, 5).map((trip) => (
                        <div key={trip.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="bg-white p-2 rounded-lg shadow-sm">
                              <Package className="text-gray-400 w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{trip.cargo_type}</p>
                              <p className="text-xs text-gray-500">{trip.pickup_address} → {trip.dropoff_address}</p>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            trip.status === 'completed' ? 'bg-green-100 text-green-700' :
                            trip.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {trip.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold mb-4">Top Drivers</h3>
                    <div className="space-y-4">
                      {drivers.slice(0, 5).map((driver) => (
                        <div key={driver.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm">
                              <Truck className="text-orange-500 w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{driver.vehicle_plate}</p>
                              <div className="flex items-center gap-1">
                                <Star className="text-yellow-400 w-3 h-3 fill-current" />
                                <span className="text-xs text-gray-500">{driver.rating}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">₦{driver.earnings_balance.toLocaleString()}</p>
                            <p className="text-xs text-gray-500">Earnings</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            {/* Add other tab contents as needed */}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        active 
          ? 'bg-orange-50 text-orange-600' 
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
      {active && <motion.div layoutId="activeNav" className="ml-auto w-1.5 h-1.5 bg-orange-600 rounded-full" />}
    </button>
  );
}

function StatCard({ icon, label, value }: { icon: any, label: string, value: string | number }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
      <div className="bg-gray-50 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
        {icon}
      </div>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}
