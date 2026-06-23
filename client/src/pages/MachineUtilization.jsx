import { fetchWithAuth } from '../utils/api';
import { formatDuration } from '../utils/format';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { Settings, Wrench, AlertOctagon, Plus } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function MachineUtilization() {
  const [machines, setMachines] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMachineId, setSelectedMachineId] = useState('');
  const [logForm, setLogForm] = useState({
    date: new Date().toISOString().split('T')[0],
    available_h: 24,
    available_m: 0,
    operating_h: 0,
    operating_m: 0,
    maintenance_h: 0,
    maintenance_m: 0,
    breakdown_h: 0,
    breakdown_m: 0,
    root_cause: ''
  });

  const userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '{}');
  const canEdit = userPermissions.all || (userPermissions.modules && userPermissions.modules.includes('machines'));

  const handleStatusChange = async (machineId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetchWithAuth(`${API_BASE_URL}/machines/${machineId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setMachines(prev => prev.map(m => m.id === machineId ? { ...m, status: newStatus } : m));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      const payload = {
        date: logForm.date,
        root_cause: logForm.root_cause,
        machine_id: selectedMachineId,
        available_hours: (parseInt(logForm.available_h)||0) + (parseInt(logForm.available_m)||0)/60,
        operating_hours: (parseInt(logForm.operating_h)||0) + (parseInt(logForm.operating_m)||0)/60,
        maintenance_hours: (parseInt(logForm.maintenance_h)||0) + (parseInt(logForm.maintenance_m)||0)/60,
        breakdown_hours: (parseInt(logForm.breakdown_h)||0) + (parseInt(logForm.breakdown_m)||0)/60,
      };

      const res = await fetchWithAuth(`${API_BASE_URL}/machines/logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const newLog = await res.json();
        setLogs([newLog, ...logs]);
        setIsModalOpen(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const fetchMachines = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };
        
        const [mRes, lRes] = await Promise.all([
          fetchWithAuth(`${API_BASE_URL}/machines`, { headers }),
          fetchWithAuth(`${API_BASE_URL}/machines/logs`, { headers })
        ]);
        
        setMachines(await mRes.json());
        setLogs(await lRes.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMachines();
  }, []);

  // Prepare stacked bar chart data (aggregated per machine over all logs)
  const aggregated = {};
  logs.forEach(log => {
    const name = log.Machine?.name || 'Unknown';
    if (!aggregated[name]) {
      aggregated[name] = { name, operating: 0, maintenance: 0, breakdown: 0, available: 0 };
    }
    aggregated[name].operating += log.operating_hours;
    aggregated[name].maintenance += log.maintenance_hours;
    aggregated[name].breakdown += log.breakdown_hours;
    aggregated[name].available += log.available_hours;
  });

  const chartData = Object.values(aggregated).map(d => ({
    ...d,
    utilization: ((d.operating / d.available) * 100) || 0
  })).sort((a, b) => b.utilization - a.utilization).slice(0, 10); // Top 10 for chart

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Machine Utilization</h2>
          <p className="text-xs text-gray-500 mt-0.5">Track asset availability, maintenance, and breakdowns</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Stacked Bar Chart */}
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Time Breakdown (Top 10 Machines)</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-80 w-full">
              {loading ? <div className="h-full flex items-center justify-center text-xs font-bold text-gray-500 uppercase tracking-widest">Loading...</div> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1d5db" />
                    <XAxis dataKey="name" tick={{fill: '#4b5563', fontSize: 10}} axisLine={{stroke: '#9ca3af'}} tickLine={false} interval={0} angle={-45} textAnchor="end" height={60} />
                    <YAxis axisLine={{stroke: '#9ca3af'}} tickLine={false} tick={{fill: '#4b5563', fontSize: 11}} tickFormatter={(val) => formatDuration(val)} />
                    <RechartsTooltip formatter={(val) => formatDuration(val)} contentStyle={{borderRadius: '0px', border: '1px solid #9ca3af'}} />
                    <Legend verticalAlign="top" height={36} iconType="square" wrapperStyle={{fontSize: '11px', fontWeight: 'bold'}} />
                    <Bar dataKey="operating" name="Operating" stackId="a" fill="#003366" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="maintenance" name="Maintenance" stackId="a" fill="#ff9900" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="breakdown" name="Breakdown" stackId="a" fill="#cc0000" radius={[0, 0, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Utilization Status List */}
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Utilization Status</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-4 overflow-y-auto h-80 pr-2">
              {loading ? <div className="text-center text-xs font-bold text-gray-500 uppercase">Loading...</div> : Object.values(aggregated).map((m, i) => {
                const util = m.available > 0 ? (m.operating / m.available) * 100 : 0;
                let statusColor = 'text-gray-800';
                let bgColor = 'bg-success';
                let bgSoft = 'bg-gray-50';
                let borderColor = 'border-gray-300';
                
                if (util < 60) {
                  statusColor = 'text-destructive';
                  bgColor = 'bg-destructive';
                  bgSoft = 'bg-red-50';
                  borderColor = 'border-destructive';
                }

                return (
                  <div key={i} className={`p-3 border ${borderColor} ${bgSoft} rounded-sm flex flex-col space-y-2`}>
                    <div className="flex justify-between items-start text-xs">
                      <div>
                        <span className={`font-bold uppercase tracking-wide ${statusColor}`}>{m.name}</span>
                        <div className="text-[10px] text-gray-600 font-bold uppercase tracking-widest mt-0.5">
                           {formatDuration(m.operating)} / {formatDuration(m.available)} <span className="text-gray-400">used</span>
                        </div>
                      </div>
                      <div className={`px-2 py-0.5 bg-white border ${borderColor} rounded-sm font-mono font-bold text-sm ${statusColor} shadow-sm`}>
                        {util.toFixed(1)}%
                      </div>
                    </div>
                    <div className="w-full bg-white border border-gray-300 h-2.5 rounded-sm overflow-hidden">
                      <div className="h-full transition-all duration-500" style={{ width: `${Math.min(util, 100)}%`, backgroundColor: util < 60 ? 'hsl(var(--destructive))' : 'hsl(var(--success))' }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Machine Fleet Management */}
      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="flex flex-row items-center justify-between bg-gray-100 border-b border-gray-300 p-3">
          <div>
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Machine Fleet</CardTitle>
          </div>
          {canEdit && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center px-3 py-1.5 bg-primary text-white rounded-sm text-xs font-bold hover:bg-secondary uppercase tracking-wide"
            >
              <Plus className="w-3 h-3 mr-1" />
              Log Hours
            </button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto h-[300px] overflow-y-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                <tr>
                  <th className="px-3 py-2 border-r border-gray-300">Machine</th>
                  <th className="px-3 py-2 border-r border-gray-300">Shop</th>
                  <th className="px-3 py-2 border-r border-gray-300">Status</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {machines.map((m) => (
                  <tr key={m.id} className="border-b border-gray-300 even:bg-gray-50 hover:bg-blue-50">
                    <td className="px-3 py-2 border-r border-gray-300 font-bold text-gray-800">{m.name}</td>
                    <td className="px-3 py-2 border-r border-gray-300 text-gray-600">{m.Shop?.name}</td>
                    <td className="px-3 py-2 border-r border-gray-300">
                      {canEdit ? (
                        <select 
                          className={`text-[10px] uppercase font-bold tracking-widest border border-gray-400 rounded-sm p-1 focus:outline-none focus:ring-1 focus:ring-primary ${m.status === 'Active' ? 'text-success bg-white' : m.status === 'Broken' ? 'text-destructive bg-white' : 'text-warning bg-white'}`}
                          value={m.status || 'Active'}
                          onChange={(e) => handleStatusChange(m.id, e.target.value)}
                        >
                          <option value="Active">Active</option>
                          <option value="Under Maintenance">Maintenance</option>
                          <option value="Broken">Broken</option>
                        </select>
                      ) : (
                        <span className={`px-1.5 py-0.5 text-[10px] uppercase tracking-widest border font-bold ${m.status === 'Active' ? 'text-success border-success bg-success/10' : m.status === 'Broken' ? 'text-destructive border-destructive bg-destructive/10' : 'text-warning border-warning bg-warning/10'}`}>
                          {m.status || 'Active'}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {canEdit && (
                        <button 
                          onClick={() => {
                            setSelectedMachineId(m.id);
                            setIsModalOpen(true);
                          }}
                          className="text-[10px] text-primary uppercase font-bold hover:underline"
                        >
                          [ Log Hours ]
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
          <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Recent Breakdown Logs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto h-[300px] overflow-y-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                <tr>
                  <th className="px-3 py-2 border-r border-gray-300">Date</th>
                  <th className="px-3 py-2 border-r border-gray-300">Machine</th>
                  <th className="px-3 py-2 border-r border-gray-300">Shop</th>
                  <th className="px-3 py-2 text-right border-r border-gray-300">Down Time</th>
                  <th className="px-3 py-2">Root Cause</th>
                </tr>
              </thead>
              <tbody>
                {logs.filter(l => l.breakdown_hours > 0).map((l, i) => (
                  <tr key={i} className="border-b border-gray-300 even:bg-gray-50 hover:bg-blue-50">
                    <td className="px-3 py-2 border-r border-gray-300 text-gray-600 font-mono">{l.date}</td>
                    <td className="px-3 py-2 border-r border-gray-300 font-bold text-gray-800">{l.Machine?.name}</td>
                    <td className="px-3 py-2 border-r border-gray-300 text-gray-600">{l.Machine?.Shop?.name}</td>
                    <td className="px-3 py-2 text-right border-r border-gray-300 font-bold text-destructive font-mono">{formatDuration(l.breakdown_hours)}</td>
                    <td className="px-3 py-2 text-gray-600 italic">
                      {l.root_cause || 'Unspecified'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Log Hours Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-sm shadow-none border border-gray-400 w-full max-w-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-300 bg-gray-100">
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Log Daily Hours</h3>
            </div>
            <form onSubmit={handleLogSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide mb-1">Machine</label>
                <select 
                  className="w-full bg-white text-gray-800 border border-gray-400 rounded-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" 
                  value={selectedMachineId?.toString() || ''} 
                  onChange={(e) => setSelectedMachineId(e.target.value)}
                  required
                >
                  <option value="" className="text-gray-500">Select Machine...</option>
                  {machines.map(m => <option key={m.id} value={m.id.toString()}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide mb-1">Date</label>
                <input type="date" className="w-full border border-gray-400 rounded-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" value={logForm.date} onChange={(e) => setLogForm({...logForm, date: e.target.value})} required />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-200 pt-3 mt-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide mb-1">Available</label>
                  <div className="flex gap-2">
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" className="w-full border border-gray-400 rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.available_h} onChange={(e) => setLogForm({...logForm, available_h: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-gray-400 rounded-r-sm bg-gray-100 text-[10px] font-bold text-gray-500 uppercase">hrs</span>
                    </div>
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" max="59" className="w-full border border-gray-400 rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.available_m} onChange={(e) => setLogForm({...logForm, available_m: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-gray-400 rounded-r-sm bg-gray-100 text-[10px] font-bold text-gray-500 uppercase">min</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-success uppercase tracking-wide mb-1">Operating</label>
                  <div className="flex gap-2">
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" className="w-full border border-success font-bold text-success rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.operating_h} onChange={(e) => setLogForm({...logForm, operating_h: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-success rounded-r-sm bg-success/10 text-[10px] font-bold text-success uppercase">hrs</span>
                    </div>
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" max="59" className="w-full border border-success font-bold text-success rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.operating_m} onChange={(e) => setLogForm({...logForm, operating_m: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-success rounded-r-sm bg-success/10 text-[10px] font-bold text-success uppercase">min</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-warning uppercase tracking-wide mb-1">Maintenance</label>
                  <div className="flex gap-2">
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" className="w-full border border-warning font-bold text-warning rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.maintenance_h} onChange={(e) => setLogForm({...logForm, maintenance_h: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-warning rounded-r-sm bg-warning/10 text-[10px] font-bold text-warning uppercase">hrs</span>
                    </div>
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" max="59" className="w-full border border-warning font-bold text-warning rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.maintenance_m} onChange={(e) => setLogForm({...logForm, maintenance_m: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-warning rounded-r-sm bg-warning/10 text-[10px] font-bold text-warning uppercase">min</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-destructive uppercase tracking-wide mb-1">Breakdown</label>
                  <div className="flex gap-2">
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" className="w-full border border-destructive font-bold text-destructive rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.breakdown_h} onChange={(e) => setLogForm({...logForm, breakdown_h: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-destructive rounded-r-sm bg-destructive/10 text-[10px] font-bold text-destructive uppercase">hrs</span>
                    </div>
                    <div className="flex w-full shadow-sm">
                      <input type="number" min="0" max="59" className="w-full border border-destructive font-bold text-destructive rounded-l-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary focus:z-10 relative" value={logForm.breakdown_m} onChange={(e) => setLogForm({...logForm, breakdown_m: e.target.value})} required />
                      <span className="flex items-center px-2 border border-l-0 border-destructive rounded-r-sm bg-destructive/10 text-[10px] font-bold text-destructive uppercase">min</span>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide mb-1">Root Cause (if breakdown)</label>
                <input type="text" placeholder="Explain the issue..." className="w-full border border-gray-400 rounded-sm px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary" value={logForm.root_cause} onChange={(e) => setLogForm({...logForm, root_cause: e.target.value})} />
              </div>
              <div className="flex justify-end space-x-2 mt-4 pt-3 border-t border-gray-200">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-1.5 border border-gray-400 rounded-sm text-xs font-bold uppercase tracking-wide text-gray-700 hover:bg-gray-100">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-primary text-white rounded-sm text-xs font-bold uppercase tracking-wide hover:bg-secondary">Save Log</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
