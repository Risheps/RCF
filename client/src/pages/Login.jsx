import { fetchWithAuth } from '../utils/api';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Train, Lock } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function Login() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('userName', data.name);
      localStorage.setItem('userRole', data.role);
      localStorage.setItem('userPermissions', JSON.stringify(data.permissions));
      localStorage.setItem('mustChangePassword', data.must_change_password);
      
      if (data.must_change_password) {
        navigate('/setup-password');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md bg-white border border-border shadow-sm rounded-sm overflow-hidden">
        
        <div className="bg-primary p-6 text-center border-b border-secondary">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-white rounded-sm text-primary mb-4 shadow-sm border border-gray-200">
            <Train className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-white uppercase tracking-wider">
            Indian Railways
          </h1>
          <p className="text-sm text-gray-300 mt-1 uppercase tracking-widest font-bold">Production Monitoring System</p>
        </div>

        <div className="p-8">
          <h2 className="text-base font-bold text-gray-800 mb-6 uppercase tracking-wide border-b border-gray-200 pb-2">Authorized Access Only</h2>
          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-sm border border-red-200">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-gray-700 uppercase tracking-wide">Username</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full flex h-10 border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="Enter assigned username" 
                required 
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-gray-700 uppercase tracking-wide">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full flex h-10 border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                placeholder="Enter password" 
                required 
              />
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-secondary text-white font-bold tracking-wide uppercase text-sm h-12 mt-2 rounded-sm" disabled={loading}>
              {loading ? 'Authenticating...' : 'Secure Login'}
            </Button>
          </form>
        </div>
        
        <div className="bg-gray-50 border-t border-gray-200 p-4">
          <p className="text-xs text-gray-500 text-center uppercase tracking-widest font-bold">
            Unauthorised access is prohibited
          </p>
        </div>
      </div>
    </div>
  );
}
