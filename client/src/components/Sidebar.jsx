import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Factory, 
  TrendingUp, 
  Activity, 
  Settings, 
  Package, 
  Users, 
  Clock, 
  FileText,
  Train,
  UserCog
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Production Entry', path: '/production' },
  { name: 'Trend Analysis', path: '/trends' },
  { name: 'Performance', path: '/performance' },
  { name: 'Machine Util.', path: '/machines' },
  { name: 'Materials', path: '/materials' },
  { name: 'Workforce', path: '/workforce' },
  { name: 'Delays', path: '/delays' },
  { name: 'Reports', path: '/reports' },
  { name: 'User Access', path: '/users', adminOnly: true },
];

export default function Sidebar() {
  const location = useLocation();
  const userRole = localStorage.getItem('userRole');

  return (
    <div className="flex flex-col w-56 bg-[#f8f9fa] text-gray-800 shadow-sm h-full border-r border-gray-300">
      <div className="p-4 border-b border-gray-300 bg-[#e5e7eb]">
        <h1 className="font-bold text-gray-900 tracking-wide uppercase text-sm">Finixpa ERP</h1>
        <p className="text-[10px] font-bold text-gray-500 tracking-widest uppercase">Internal System</p>
      </div>
      
      <div className="overflow-y-auto overflow-x-hidden flex-1 py-4">
        {navItems.filter(item => {
          if (item.adminOnly && userRole !== 'Admin' && userRole !== 'Administrator') return false;
          const userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '{}');
          if (userPermissions.all) return true;
          const moduleName = item.path.replace('/', '');
          if (moduleName === 'dashboard') return true;
          return userPermissions.modules && userPermissions.modules.includes(moduleName);
        }).map((item, index) => {
          const isActive = location.pathname === item.path;
          const num = String(index + 1).padStart(2, '0');
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-2 border-l-4 transition-none ${
                isActive 
                  ? 'border-primary bg-blue-50 text-primary font-bold' 
                  : 'border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 font-medium'
              }`}
            >
              <span className={`text-[10px] font-mono ${isActive ? 'text-primary' : 'text-gray-400'}`}>[{num}]</span>
              <span className="text-sm">{item.name}</span>
            </NavLink>
          );
        })}
      </div>
      
      <div className="p-3 border-t border-gray-300 bg-[#e5e7eb]">
        <div className="text-[9px] uppercase tracking-wider text-gray-500 text-center font-bold">
          Railway MIS v1.0<br/>Secure Connection
        </div>
      </div>
    </div>
  );
}
