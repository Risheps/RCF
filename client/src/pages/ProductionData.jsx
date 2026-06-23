import { fetchWithAuth } from '../utils/api';
import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Factory, Upload, Save, FileSpreadsheet } from 'lucide-react';
import { API_BASE_URL } from '../config';
import * as XLSX from 'xlsx';

export default function ProductionData() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);
  
  // Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    shop_id: 1,
    product_id: 1,
    target_qty: '',
    achieved_qty: '',
    rejected_qty: ''
  });

  const [shops, setShops] = useState([{id: 1, name: 'Mechanical'}, {id: 2, name: 'Electrical'}, {id: 3, name: 'Paint Shop'}]);
  const [products, setProducts] = useState([{id: 1, name: 'LHB AC 3-Tier'}, {id: 2, name: 'Vande Bharat'}]);

  const userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '{}');
  const canEdit = userPermissions.all || (userPermissions.modules && userPermissions.modules.includes('production'));

  useEffect(() => {
    fetchEntries();
  }, []);

  async function fetchEntries() {
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/production`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setEntries(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (parseInt(formData.achieved_qty) + parseInt(formData.rejected_qty) > parseInt(formData.target_qty)) {
      return setError(`FRONTEND DEBUG: Achieved(${formData.achieved_qty}) + Rejected(${formData.rejected_qty}) > Target(${formData.target_qty})`);
    }

    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/production`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });
      
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to save entry');
      }
      
      setSuccess('Entry saved successfully!');
      fetchEntries();
      setFormData({...formData, target_qty: '', achieved_qty: '', rejected_qty: ''});
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        if (data.length === 0) throw new Error('The uploaded file is empty.');
        if (data.length > 500) throw new Error('Maximum 500 rows allowed per upload.');

        // Transform headers to DB fields
        const records = data.map(row => ({
          date: row.Date || new Date().toISOString().split('T')[0],
          shop_id: row.ShopID || 1,
          product_id: row.ProductID || 1,
          target_qty: row.Target || 0,
          achieved_qty: row.Achieved || 0,
          rejected_qty: row.Rejected || 0
        }));

        const res = await fetchWithAuth(`${API_BASE_URL}/production/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({ records })
        });
        
        if (!res.ok) throw new Error('Bulk upload failed');
        setSuccess(`Successfully uploaded ${records.length} records!`);
        fetchEntries();
        setTimeout(() => setSuccess(''), 4000);
      } catch (err) {
        setError(err.message);
      }
    };
    reader.readAsBinaryString(file);
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Production Data Entry</h2>
          <p className="text-xs text-gray-500 mt-0.5">Record daily production counts and manage entries</p>
        </div>
        {canEdit && (
          <div className="flex space-x-3">
            <input 
              type="file" 
              accept=".xlsx, .xls" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileUpload} 
            />
            <Button variant="outline" className="flex items-center rounded-sm text-xs font-bold uppercase tracking-wider h-8" onClick={() => fileInputRef.current?.click()}>
              <FileSpreadsheet className="w-3.5 h-3.5 mr-2 text-success"/> Upload Excel
            </Button>
          </div>
        )}
      </div>

      {error && <div className="p-3 bg-red-100 text-red-700 rounded border border-red-200">{error}</div>}
      {success && <div className="p-3 bg-emerald-100 text-emerald-700 rounded border border-emerald-200">{success}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Card */}
        {canEdit && (
        <Card className="lg:col-span-1 shadow-none rounded-sm border border-gray-300 h-fit">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">New Entry</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wide text-gray-700">Date</label>
                <input type="date" name="date" value={formData.date} onChange={handleInputChange} className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm" required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wide text-gray-700">Shop / Department</label>
                <select name="shop_id" value={formData.shop_id} onChange={handleInputChange} className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm" required>
                  {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wide text-gray-700">Coach Type</label>
                <select name="product_id" value={formData.product_id} onChange={handleInputChange} className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm" required>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-gray-200 pt-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wide text-gray-700">Target</label>
                  <input type="number" min="0" name="target_qty" value={formData.target_qty} onChange={handleInputChange} className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm" required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wide text-success">Achieved</label>
                  <input type="number" min="0" name="achieved_qty" value={formData.achieved_qty} onChange={handleInputChange} className="w-full h-8 rounded-sm border border-success px-2 text-sm font-bold text-success" required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wide text-destructive">Rejected</label>
                  <input type="number" min="0" name="rejected_qty" value={formData.rejected_qty} onChange={handleInputChange} className="w-full h-8 rounded-sm border border-destructive px-2 text-sm font-bold text-destructive" required />
                </div>
              </div>
              <Button type="submit" className="w-full mt-4 h-8 text-xs rounded-sm font-bold uppercase tracking-wide"><Save className="w-3.5 h-3.5 mr-2"/> Save Record</Button>
            </form>
          </CardContent>
        </Card>
        )}

        <Card className={`shadow-none rounded-sm border border-gray-300 ${canEdit ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Recent Entries (Last 100)</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto h-[450px] overflow-y-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                  <tr>
                    <th className="px-3 py-2 border-r border-gray-300">Date</th>
                    <th className="px-3 py-2 border-r border-gray-300">Shop</th>
                    <th className="px-3 py-2 border-r border-gray-300">Product</th>
                    <th className="px-3 py-2 text-right border-r border-gray-300">Target</th>
                    <th className="px-3 py-2 text-right border-r border-gray-300 text-success">Achieved</th>
                    <th className="px-3 py-2 text-right text-destructive">Rejected</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="6" className="text-center py-8 text-sm font-bold">Loading data...</td></tr>
                  ) : entries.map((entry, idx) => (
                    <tr key={idx} className="border-b border-gray-300 even:bg-gray-50 hover:bg-blue-50">
                      <td className="px-3 py-2 border-r border-gray-300 text-gray-600 font-mono">{entry.date}</td>
                      <td className="px-3 py-2 border-r border-gray-300 font-bold text-gray-800">{entry.Shop?.name || 'Unknown'}</td>
                      <td className="px-3 py-2 border-r border-gray-300 text-gray-700">{entry.Product?.name || 'Unknown'}</td>
                      <td className="px-3 py-2 text-right border-r border-gray-300 font-mono text-gray-600">{entry.target_qty}</td>
                      <td className="px-3 py-2 text-right border-r border-gray-300 text-success font-bold font-mono">{entry.achieved_qty}</td>
                      <td className="px-3 py-2 text-right text-destructive font-mono">{entry.rejected_qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
