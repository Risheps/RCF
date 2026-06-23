import { fetchWithAuth } from '../utils/api';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Package, AlertTriangle, ArrowDown, X, Plus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { API_BASE_URL } from '../config';

export default function MaterialAvailability() {
  const [stock, setStock] = useState([]);
  const [materialsList, setMaterialsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ material_id: '', type: 'consume', amount: '' });

  const userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '{}');
  const canEdit = userPermissions.all || (userPermissions.modules && userPermissions.modules.includes('materials'));

  const fetchData = async () => {
    try {
      const [stockRes, matRes] = await Promise.all([
        fetchWithAuth(`${API_BASE_URL}/materials/stock`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
        fetchWithAuth(`${API_BASE_URL}/materials`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      ]);
      const stockData = await stockRes.json();
      const matData = await matRes.json();
      setStock(stockData);
      setMaterialsList(matData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateStock = async (e) => {
    e.preventDefault();
    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/materials/stock`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setShowModal(false);
        setFormData({ material_id: '', type: 'consume', amount: '' });
        fetchData(); // refresh data
      } else {
        const errorData = await res.json();
        alert(`Error: ${errorData.message}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to update inventory.');
    }
  };

  // Get the most recent stock entry for each material to build the table
  const latestStock = {};
  stock.forEach(s => {
    if (!latestStock[s.material_id] || new Date(s.date) > new Date(latestStock[s.material_id].date)) {
      latestStock[s.material_id] = s;
    }
  });
  
  const currentInventory = Object.values(latestStock);
  const lowStockItems = currentInventory.filter(item => item.current_stock < item.Material.minimum_level);

  // Group stock history for a sample trend chart (material 1)
  const sampleMaterialId = currentInventory.length > 0 ? currentInventory[0].material_id : null;
  const trendData = stock.filter(s => s.material_id === sampleMaterialId).sort((a,b) => new Date(a.date) - new Date(b.date));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Material Availability</h2>
          <p className="text-xs text-gray-500 mt-0.5">Inventory tracking and low-stock alerts</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowModal(true)}
            className="bg-primary hover:bg-secondary text-white px-3 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wide flex items-center transition-colors"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Update Inventory
          </button>
        )}
      </div>

      {lowStockItems.length > 0 && (
        <div className="bg-red-50 border-l-4 border-destructive p-3 rounded-sm border border-red-200">
          <div className="flex items-center">
            <AlertTriangle className="text-destructive w-5 h-5 mr-3" />
            <div>
              <h3 className="text-[10px] uppercase font-bold text-destructive tracking-widest">Critical Stock Alert</h3>
              <p className="text-destructive text-xs mt-0.5 font-bold">
                {lowStockItems.length} materials have fallen below their minimum required levels. Reorder immediately.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <Card className="lg:col-span-2 shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Current Inventory</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto h-[400px] overflow-y-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                  <tr>
                    <th className="px-3 py-2 border-r border-gray-300">Material</th>
                    <th className="px-3 py-2 border-r border-gray-300">Unit</th>
                    <th className="px-3 py-2 text-right border-r border-gray-300">Min Level</th>
                    <th className="px-3 py-2 text-right border-r border-gray-300">Current Stock</th>
                    <th className="px-3 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (<tr><td colSpan="5" className="text-center py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">Loading...</td></tr>) : currentInventory.map((item, i) => {
                    const isLow = item.current_stock < item.Material.minimum_level;
                    return (
                      <tr key={i} className={`border-b border-gray-300 ${isLow ? 'bg-red-50 hover:bg-red-100' : 'even:bg-gray-50 hover:bg-blue-50'}`}>
                        <td className="px-3 py-2 font-bold border-r border-gray-300 text-gray-800 flex items-center">
                          <Package className={`w-3.5 h-3.5 mr-2 ${isLow ? 'text-destructive' : 'text-gray-500'}`}/> 
                          {item.Material.name}
                        </td>
                        <td className="px-3 py-2 border-r border-gray-300 text-gray-600">{item.Material.unit}</td>
                        <td className="px-3 py-2 text-right border-r border-gray-300 font-mono text-gray-600">{item.Material.minimum_level}</td>
                        <td className={`px-3 py-2 text-right border-r border-gray-300 font-mono font-bold ${isLow ? 'text-destructive' : 'text-gray-800'}`}>
                          {item.current_stock.toFixed(0)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {isLow ? (
                            <span className="bg-destructive/10 text-destructive border border-destructive text-[10px] font-bold px-1.5 py-0.5 uppercase tracking-widest flex items-center justify-center w-max mx-auto">
                              LOW STOCK
                            </span>
                          ) : (
                            <span className="bg-success/10 text-success border border-success text-[10px] font-bold px-1.5 py-0.5 uppercase tracking-widest flex items-center justify-center w-max mx-auto">
                              HEALTHY
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Inventory Level Trend</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-[300px] w-full mt-4">
              {loading ? <div className="text-center py-10 text-xs font-bold text-gray-500 uppercase">Loading chart...</div> : trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#004b8d" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#004b8d" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="date" tick={{fill: '#6b7280', fontSize: 11}} axisLine={{stroke: '#d1d5db'}} tickLine={false} minTickGap={20} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 11}} />
                    <RechartsTooltip 
                      contentStyle={{borderRadius: '4px', border: '1px solid #e5e7eb', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', fontSize: '12px', fontWeight: 'bold'}} 
                    />
                    <Area type="monotone" dataKey="current_stock" name="Stock Level" stroke="#003366" strokeWidth={3} fillOpacity={1} fill="url(#colorStock)" activeDot={{ r: 6 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-10 text-xs font-bold text-gray-400 uppercase tracking-widest">No trend data available</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/80 p-4">
          <div className="bg-white rounded-sm shadow-none border border-gray-400 w-full max-w-md overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-300 flex justify-between items-center bg-gray-100">
              <h3 className="font-bold text-xs uppercase tracking-wide text-gray-800 flex items-center">
                <Package className="w-4 h-4 mr-2 text-primary" />
                Update Inventory
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-800 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <form onSubmit={handleUpdateStock} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide">Material</label>
                  <select 
                    required
                    value={formData.material_id}
                    onChange={(e) => setFormData({...formData, material_id: e.target.value})}
                    className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary bg-white"
                  >
                    <option value="">Select Material...</option>
                    {materialsList.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide">Transaction Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className={`cursor-pointer border rounded-sm p-2 flex flex-col items-center justify-center transition-all ${formData.type === 'consume' ? 'border-warning bg-warning/10 text-warning' : 'border-gray-300 hover:bg-gray-50 text-gray-600'}`}>
                      <input type="radio" name="type" value="consume" className="sr-only" checked={formData.type === 'consume'} onChange={(e) => setFormData({...formData, type: e.target.value})} />
                      <span className="font-bold text-xs uppercase tracking-widest">Consume</span>
                    </label>
                    <label className={`cursor-pointer border rounded-sm p-2 flex flex-col items-center justify-center transition-all ${formData.type === 'receive' ? 'border-success bg-success/10 text-success' : 'border-gray-300 hover:bg-gray-50 text-gray-600'}`}>
                      <input type="radio" name="type" value="receive" className="sr-only" checked={formData.type === 'receive'} onChange={(e) => setFormData({...formData, type: e.target.value})} />
                      <span className="font-bold text-xs uppercase tracking-widest">Receive</span>
                    </label>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide">Quantity</label>
                  <input 
                    type="number"
                    required
                    min="0.1"
                    step="any"
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                    placeholder="Enter amount"
                  />
                </div>
                <div className="pt-3 border-t border-gray-200 mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="h-8 px-4 text-xs font-bold uppercase tracking-wide text-gray-700 border border-gray-400 rounded-sm hover:bg-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-8 px-4 text-xs font-bold uppercase tracking-wide text-white bg-primary hover:bg-secondary rounded-sm transition-colors shadow-none"
                  >
                    Confirm Update
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
