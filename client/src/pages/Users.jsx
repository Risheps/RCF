import { fetchWithAuth } from '../utils/api';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Shield, UserPlus, Trash2, KeyRound, X } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Forms state
  const [addForm, setAddForm] = useState({ name: '', username: '', password: '', role_id: 2 });
  const [passwordForm, setPasswordForm] = useState({ password: '' });

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/users`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  async function fetchRoles() {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/users/roles`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setRoles(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/users`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(addForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create user');
      
      setSuccess(data.message);
      setShowAddModal(false);
      setAddForm({ name: '', username: '', password: '', role_id: 2 });
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/users/${selectedUser.id}/password`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(passwordForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update password');
      
      setSuccess(data.message);
      setShowPasswordModal(false);
      setPasswordForm({ password: '' });
      setSelectedUser(null);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) return;
    setError(''); setSuccess('');
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/users/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete user');
      
      setSuccess(data.message);
      fetchUsers();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">User Management</h2>
          <p className="text-xs text-gray-500 mt-0.5">Manage system access and role permissions</p>
        </div>
        <Button className="flex items-center" onClick={() => setShowAddModal(true)}>
          <UserPlus className="w-4 h-4 mr-2"/> Add User
        </Button>
      </div>

      {error && <div className="p-3 bg-red-100 text-red-700 rounded border border-red-200">{error}</div>}
      {success && <div className="p-3 bg-emerald-100 text-emerald-700 rounded border border-emerald-200">{success}</div>}

      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
          <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">System Accounts</CardTitle>
          <CardDescription className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">All registered staff with dashboard access</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-y border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-medium">Name</th>
                  <th className="px-6 py-4 font-medium">Username</th>
                  <th className="px-6 py-4 font-medium">Role</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="4" className="text-center py-8">Loading users...</td></tr>
                ) : users.map(u => (
                  <tr key={u.id} className="bg-white border-b hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">{u.name}</td>
                    <td className="px-6 py-4 text-slate-500">{u.username}</td>
                    <td className="px-6 py-4">
                      <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded flex items-center w-max">
                        <Shield className="w-3 h-3 mr-1"/> {u.Role?.name || 'No Role'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                      <Button variant="ghost" size="sm" className="text-blue-500 hover:text-blue-700 hover:bg-blue-50" onClick={() => { setSelectedUser(u); setShowPasswordModal(true); }}>
                        <KeyRound className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDeleteUser(u.id, u.name)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md shadow-2xl border-0">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
              <div>
                <CardTitle>Add New Employee</CardTitle>
                <CardDescription>Create a new account with specific role access</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowAddModal(false)}><X className="w-4 h-4"/></Button>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleAddUser} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Full Name</label>
                  <input type="text" value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} className="w-full h-10 rounded-md border px-3" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Username</label>
                  <input type="text" value={addForm.username} onChange={e => setAddForm({...addForm, username: e.target.value})} className="w-full h-10 rounded-md border px-3" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Initial Password</label>
                  <input type="password" value={addForm.password} onChange={e => setAddForm({...addForm, password: e.target.value})} className="w-full h-10 rounded-md border px-3" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">System Role</label>
                  <select value={addForm.role_id} onChange={e => setAddForm({...addForm, role_id: e.target.value})} className="w-full h-10 rounded-md border px-3" required>
                    {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <Button type="submit" className="w-full mt-4">Create Account</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && selectedUser && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-sm shadow-2xl border-0">
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
              <div>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>Reset password for {selectedUser.name}</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => { setShowPasswordModal(false); setSelectedUser(null); }}><X className="w-4 h-4"/></Button>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">New Password</label>
                  <input type="password" value={passwordForm.password} onChange={e => setPasswordForm({password: e.target.value})} className="w-full h-10 rounded-md border px-3" required />
                </div>
                <Button type="submit" className="w-full mt-4 bg-yellow-500 hover:bg-yellow-600 text-white">Update Password</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
