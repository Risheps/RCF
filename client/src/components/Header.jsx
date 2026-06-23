import React, { useState, useEffect, useRef } from 'react';
import { Bell, User, LogOut, AlertTriangle, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { fetchWithAuth } from '../utils/api';
import { API_BASE_URL } from '../config';

export default function Header() {
  const navigate = useNavigate();
  const userName = localStorage.getItem('userName') || 'Admin User';
  const userRole = localStorage.getItem('userRole') || 'Administrator';
  
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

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

        // Check Broken Machines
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

        // Check Low Stock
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

    // Close dropdown when clicking outside
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="h-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between px-6 z-10">
      <div className="flex items-center">
        <div className="text-slate-500 dark:text-slate-400 font-medium">
          {today}
        </div>
      </div>
      
      <div className="flex items-center space-x-6">
        
        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <Bell className="w-6 h-6" />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-slate-900"></span>
            )}
          </button>

          {/* Dropdown Panel */}
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-300 rounded-sm shadow-lg z-50">
              <div className="p-3 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">Notifications</span>
                <span className="text-[10px] bg-primary text-white px-2 py-0.5 rounded-full">{notifications.length}</span>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-gray-500 text-sm">
                    No new notifications.
                  </div>
                ) : (
                  notifications.map(alert => (
                    <div key={alert.id} className="p-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer flex items-start space-x-3">
                      <div className={`mt-0.5 p-1.5 rounded-sm ${alert.type === 'error' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>
                        {alert.type === 'error' ? <Settings className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-800">{alert.title}</p>
                        <p className="text-[11px] text-gray-600 mt-0.5 leading-snug">{alert.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-3 border-l border-slate-200 dark:border-slate-700 pl-6">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            <User className="w-5 h-5" />
          </div>
          <div className="hidden md:block text-right">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-none">{userName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{userRole}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="ml-2 p-2 text-slate-400 hover:text-red-500 transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
