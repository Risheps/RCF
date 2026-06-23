import React, { useState, useRef, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Bell, User, LogOut, CheckCircle2, AlertTriangle, Info, Settings } from 'lucide-react';
import Sidebar from './Sidebar';
import { fetchWithAuth } from '../utils/api';
import { API_BASE_URL } from '../config';

export default function Layout() {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);
  
  const currentDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const userName = localStorage.getItem('userName') || "Admin User";
  const userRole = localStorage.getItem('userRole') || "Administrator";
  
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const headers = { 'Authorization': `Bearer ${token}` };
        const [machRes, stockRes] = await Promise.all([
          fetchWithAuth(`${API_BASE_URL}/machines`, { headers }),
          fetchWithAuth(`${API_BASE_URL}/materials/stock`, { headers })
        ]);

        const machines = await machRes.json();
        const stock = await stockRes.json();

        const newAlerts = [];

        if (Array.isArray(machines)) {
          machines.filter(m => m.status === 'Broken').forEach(m => {
            newAlerts.push({
              id: `mach-${m.id}`,
              type: 'error',
              title: 'Machine Breakdown',
              message: `${m.name} is currently broken.`
            });
          });
        }

        if (Array.isArray(stock)) {
          const latestStock = {};
          stock.forEach(s => {
            if (!latestStock[s.material_id] || new Date(s.date) > new Date(latestStock[s.material_id].date)) {
              latestStock[s.material_id] = s;
            }
          });
          
          Object.values(latestStock).forEach(item => {
            if (item.current_stock < item.Material?.minimum_level) {
              newAlerts.push({
                id: `mat-${item.id}`,
                type: 'warning',
                title: 'Low Stock Alert',
                message: `${item.Material.name} is below minimum level (${item.current_stock} left).`
              });
            }
          });
        }

        setNotifications(newAlerts);
      } catch (err) {
        console.error("Failed to load notifications", err);
      }
    };

    loadNotifications();

    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    localStorage.removeItem('userRole');
    localStorage.removeItem('mustChangePassword');
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-background text-foreground font-sans">
      {/* Sidebar - fixed left */}
      <div className="relative z-20 flex-shrink-0 border-r border-border bg-white shadow-sm">
        <Sidebar />
      </div>
      
      {/* Main Content wrapper */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        {/* Top Header */}
        <header className="h-14 bg-primary border-b border-secondary flex items-center justify-between px-6 z-50 text-white">
          <div className="flex items-center">
            <h1 className="text-sm font-bold tracking-wider uppercase">Indian Railways Production Monitoring System</h1>
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex flex-col text-right hidden sm:flex">
              <span className="text-[10px] text-gray-300 uppercase tracking-widest">System Status</span>
              <span className="text-sm font-bold text-green-400">ONLINE</span>
            </div>
            <div className="flex flex-col text-right border-l border-secondary pl-6 hidden sm:flex">
              <span className="text-[10px] text-gray-300 uppercase tracking-widest">System Date</span>
              <span className="text-sm font-bold text-white">{currentDate}</span>
            </div>

            <div className="relative border-l border-secondary pl-6 flex items-center h-full" ref={notificationRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative text-gray-300 hover:text-white transition-colors"
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-destructive rounded-sm border border-primary"></span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute top-full right-0 mt-1 w-80 bg-white rounded-sm shadow-lg border border-slate-200 z-50 overflow-hidden text-gray-800">
                  <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex justify-between items-center">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">System Alerts</h3>
                    <span className="text-[10px] bg-primary text-white px-2 py-0.5 rounded-full">{notifications.length}</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-gray-500 text-sm">
                        No new notifications.
                      </div>
                    ) : (
                      notifications.map(alert => (
                        <div key={alert.id} className="p-3 border-b border-slate-100 hover:bg-slate-50 transition-colors flex items-start cursor-pointer">
                          <div className={`mt-0.5 mr-3 p-1.5 rounded-sm flex-shrink-0 ${alert.type === 'error' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>
                            {alert.type === 'error' ? <Settings className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">{alert.title}</p>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{alert.message}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 text-center cursor-pointer hover:bg-slate-100">
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Mark all as read</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex items-center border-l border-secondary pl-6">
              <div className="w-8 h-8 bg-secondary flex items-center justify-center text-white border border-gray-400 rounded-sm">
                <User className="w-4 h-4" />
              </div>
              <div className="ml-3 hidden md:block">
                <p className="text-sm font-bold text-white leading-none">{userName}</p>
                <p className="text-[10px] text-gray-300 mt-1 uppercase tracking-wider">{userRole}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="ml-6 text-gray-300 hover:text-destructive transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-8 relative z-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
