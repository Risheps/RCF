import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config';

export default function InactivityWrapper({ children }) {
  const navigate = useNavigate();
  const [showWarning, setShowWarning] = useState(false);
  const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

  useEffect(() => {
    let timeout;
    
    const resetTimer = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        handleLogout();
      }, TIMEOUT_MS);
    };

    const handleLogout = async () => {
      try {
        await fetch(`${API_BASE_URL}/auth/logout`, { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') })
        });
      } catch (e) {}
      localStorage.clear();
      setShowWarning(true);
    };

    const events = ['load', 'mousemove', 'mousedown', 'click', 'scroll', 'keypress'];
    events.forEach(e => window.addEventListener(e, resetTimer));
    resetTimer();

    return () => {
      events.forEach(e => window.removeEventListener(e, resetTimer));
      clearTimeout(timeout);
    };
  }, []);

  if (showWarning) {
    return (
      <div className="fixed inset-0 bg-[#0f172a]/90 backdrop-blur-md z-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md text-center">
          <h2 className="text-2xl font-bold text-slate-800 mb-3">Session Expired</h2>
          <p className="text-slate-600 mb-6">For your security, you have been logged out due to 30 minutes of inactivity.</p>
          <button 
            onClick={() => { setShowWarning(false); navigate('/'); }}
            className="bg-orange-500 text-white px-6 py-2 rounded-lg font-medium w-full hover:bg-orange-600 transition-colors"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return children;
}
