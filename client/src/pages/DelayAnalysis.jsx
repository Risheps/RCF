import { fetchWithAuth } from '../utils/api';
import { formatDuration } from '../utils/format';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import { Clock, AlertTriangle, Plus, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { API_BASE_URL } from '../config';


export default function DelayAnalysis() {
  const [delays, setDelays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('monthly');
  
  const userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '{}');
  const canEdit = userPermissions.all || (userPermissions.modules && userPermissions.modules.includes('delays'));
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    shop_id: 1,
    delay_type: 'Material Shortage',
    duration_hours: '',
    duration_minutes: '',
    notes: ''
  });

  const [shops] = useState([
    {id: 1, name: 'Mechanical'}, 
    {id: 2, name: 'Electrical'}, 
    {id: 3, name: 'Paint Shop'}
  ]);
  const delayTypes = ['Material Shortage', 'Machine Failure', 'Manpower Shortage', 'Power Outage', 'Other'];

  const fetchDelays = async () => {
    try {
      setLoading(true);
      const res = await fetchWithAuth(`${API_BASE_URL}/delays`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setDelays(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDelays();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    const hrs = parseInt(formData.duration_hours) || 0;
    const mins = parseInt(formData.duration_minutes) || 0;
    const totalDecimalHours = hrs + (mins / 60);

    if (totalDecimalHours <= 0) {
      return setError('Total duration must be greater than 0.');
    }

    try {
      const res = await fetchWithAuth(`${API_BASE_URL}/delays`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...formData,
          duration_hours: totalDecimalHours
        })
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to save delay');
      }
      
      setShowModal(false);
      setFormData({
        date: new Date().toISOString().split('T')[0],
        shop_id: 1,
        delay_type: 'Material Shortage',
        duration_hours: '',
        duration_minutes: '',
        notes: ''
      });
      
      fetchDelays(); // Refresh data instantly
    } catch (err) {
      setError(err.message);
    }
  };

  // Filter delays by time range
  const filteredDelays = delays.filter(d => {
    if (timeRange === 'all') return true;
    const dDate = new Date(d.date);
    const today = new Date();
    const diffDays = Math.floor((today - dDate) / (1000 * 60 * 60 * 24));
    
    if (timeRange === 'daily') return diffDays <= 1;
    if (timeRange === 'weekly') return diffDays <= 7;
    if (timeRange === 'monthly') return diffDays <= 30;
    return true;
  });

  // Aggregate by type
  const typeMap = {};
  let totalHours = 0;
  filteredDelays.forEach(d => {
    typeMap[d.delay_type] = (typeMap[d.delay_type] || 0) + d.duration_hours;
    totalHours += d.duration_hours;
  });
  const pieData = Object.keys(typeMap).map(k => ({ name: k, value: typeMap[k] }));

  // Aggregate by shop
  const shopMap = {};
  filteredDelays.forEach(d => {
    const sName = d.Shop?.name || 'Unknown';
    if (!shopMap[sName]) shopMap[sName] = { name: sName, hours: 0 };
    shopMap[sName].hours += d.duration_hours;
  });
  const barData = Object.values(shopMap).sort((a,b) => b.hours - a.hours);

  const COLORS = ['#cc0000', '#ff9900', '#facc15', '#008000', '#003366'];

  return (
    <div className="space-y-6 relative">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Delay Analysis</h2>
          <p className="text-xs text-gray-500 mt-0.5">Investigate production bottlenecks and downtime causes</p>
        </div>
        <div className="flex items-center space-x-4">
          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)}
            className="h-8 rounded-sm border border-gray-400 bg-white px-2 text-xs font-bold text-gray-800 uppercase"
          >
            <option value="daily">Daily (Last 24h)</option>
            <option value="weekly">Weekly (Last 7 Days)</option>
            <option value="monthly">Monthly (Last 30 Days)</option>
            <option value="all">All Time History</option>
          </select>
          {canEdit && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center px-3 py-1.5 bg-destructive text-white text-xs font-bold rounded-sm hover:bg-red-800 uppercase tracking-wide h-8"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Log New Delay
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-none rounded-sm border border-destructive bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-destructive uppercase tracking-widest">Total Delay Time</p>
                <h3 className="text-2xl font-bold text-destructive mt-1">{formatDuration(totalHours)}</h3>
              </div>
              <div className="p-2 border border-destructive bg-white text-destructive">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* Pie Chart */}
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Delay Breakdown by Type</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64 w-full">
              {loading && filteredDelays.length === 0 ? <div className="h-full flex items-center justify-center text-xs font-bold text-gray-500 uppercase tracking-widest">Loading...</div> : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip formatter={(val) => formatDuration(val)} contentStyle={{borderRadius: '0px', border: '1px solid #9ca3af'}} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Bar Chart */}
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Lost Hours by Department</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64 w-full">
              {loading && filteredDelays.length === 0 ? <div className="h-full flex items-center justify-center text-xs font-bold text-gray-500 uppercase tracking-widest">Loading...</div> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#d1d5db" />
                    <XAxis type="number" axisLine={{stroke: '#9ca3af'}} tickLine={false} tick={{fill: '#4b5563', fontSize: 11}} />
                    <YAxis dataKey="name" type="category" axisLine={{stroke: '#9ca3af'}} tickLine={false} tick={{fill: '#4b5563', fontSize: 11}} width={80} />
                    <RechartsTooltip formatter={(val) => formatDuration(val)} contentStyle={{borderRadius: '0px', border: '1px solid #9ca3af'}} />
                    <Bar dataKey="hours" name="Lost Time" fill="#cc0000" radius={[0, 0, 0, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delay Logs Table */}
      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
          <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Delay Logs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto h-[300px] overflow-y-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                <tr>
                  <th className="px-3 py-2 border-r border-gray-300">Date</th>
                  <th className="px-3 py-2 border-r border-gray-300">Department</th>
                  <th className="px-3 py-2 border-r border-gray-300">Type</th>
                  <th className="px-3 py-2 text-right border-r border-gray-300">Duration</th>
                  <th className="px-3 py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredDelays.length === 0 && !loading && (
                  <tr><td colSpan="5" className="text-center py-8 text-gray-500 font-bold text-sm">No delays recorded for this time range.</td></tr>
                )}
                {filteredDelays.map((d, i) => (
                  <tr key={i} className="border-b border-gray-300 even:bg-gray-50 hover:bg-blue-50">
                    <td className="px-3 py-2 border-r border-gray-300 text-gray-600 font-mono">{d.date}</td>
                    <td className="px-3 py-2 border-r border-gray-300 font-bold text-gray-800">{d.Shop?.name}</td>
                    <td className="px-3 py-2 border-r border-gray-300">
                      <span className={`px-1.5 py-0.5 text-[10px] uppercase tracking-widest border font-bold flex w-max items-center ${d.delay_type === 'Material Shortage' ? 'bg-warning/10 text-warning border-warning' : d.delay_type === 'Machine Failure' ? 'bg-destructive/10 text-destructive border-destructive' : 'bg-gray-100 text-gray-700 border-gray-400'}`}>
                         {d.delay_type}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right border-r border-gray-300 font-bold text-destructive font-mono whitespace-nowrap">{formatDuration(d.duration_hours)}</td>
                    <td className="px-3 py-2 text-gray-600 italic max-w-xs truncate">{d.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-900/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-gray-400 rounded-sm shadow-none w-full max-w-md">
            <div className="flex items-center justify-between p-3 border-b border-gray-300 bg-gray-100">
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Log New Delay</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {error && <div className="p-3 bg-red-50 text-destructive border border-red-200 rounded-sm text-[10px] uppercase font-bold tracking-widest">{error}</div>}
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">Date</label>
                <input 
                  type="date" 
                  name="date" 
                  value={formData.date} 
                  onChange={handleInputChange} 
                  className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" 
                  required 
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">Department</label>
                <select 
                  name="shop_id" 
                  value={formData.shop_id} 
                  onChange={handleInputChange} 
                  className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" 
                  required
                >
                  {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">Delay Type</label>
                <select 
                  name="delay_type" 
                  value={formData.delay_type} 
                  onChange={handleInputChange} 
                  className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" 
                  required
                >
                  {delayTypes.map(type => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">Duration (Hours)</label>
                  <input 
                    type="number" 
                    min="0"
                    name="duration_hours" 
                    value={formData.duration_hours} 
                    onChange={handleInputChange} 
                    placeholder="e.g. 1"
                    className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">Duration (Minutes)</label>
                  <input 
                    type="number" 
                    min="0"
                    max="59"
                    name="duration_minutes" 
                    value={formData.duration_minutes} 
                    onChange={handleInputChange} 
                    placeholder="e.g. 30"
                    className="w-full h-8 rounded-sm border border-gray-400 px-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" 
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">Notes</label>
                <textarea 
                  name="notes" 
                  value={formData.notes} 
                  onChange={handleInputChange} 
                  rows="3"
                  className="w-full rounded-sm border border-gray-400 px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary resize-none" 
                  placeholder="Provide context or details about the delay..."
                ></textarea>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <Button type="button" variant="outline" className="h-8 text-xs font-bold uppercase rounded-sm border-gray-400" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" className="h-8 text-xs font-bold uppercase tracking-wide rounded-sm bg-destructive hover:bg-red-800 text-white">Save Delay Log</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

