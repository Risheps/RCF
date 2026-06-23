import { fetchWithAuth } from '../utils/api';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ShieldAlert } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function SetupPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    if (password !== confirmPassword) {
      setLoading(false);
      return setError('Passwords do not match');
    }
    
    if (password.length < 6) {
      setLoading(false);
      return setError('Password must be at least 6 characters long');
    }

    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/auth/setup-password`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ newPassword: password })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.message || 'Setup failed');
      
      localStorage.setItem('mustChangePassword', 'false');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-warning text-white mb-4 rounded-sm border border-gray-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 uppercase tracking-wider">
            Security Notice
          </h1>
          <p className="text-gray-500 mt-2 font-bold uppercase tracking-widest text-xs">Action Required</p>
        </div>

        <Card className="border border-gray-400 shadow-none rounded-sm bg-white">
          <CardHeader>
            <CardTitle>Welcome to the Dashboard</CardTitle>
            <CardDescription>Because you are logging in with an initial password provided by your Administrator, you must choose a new, private password before continuing.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">New Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full flex h-8 rounded-sm border border-gray-400 bg-transparent px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  placeholder="Enter new password" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Confirm New Password</label>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full flex h-8 rounded-sm border border-gray-400 bg-transparent px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  placeholder="Confirm new password" 
                  required 
                />
              </div>
              <Button type="submit" className="w-full bg-warning hover:bg-yellow-600 text-white rounded-sm h-8 text-xs font-bold uppercase tracking-wide" disabled={loading}>
                {loading ? 'Securing Account...' : 'Set Password & Continue'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
