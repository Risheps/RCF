import { fetchWithAuth } from '../utils/api';
import { formatDuration } from '../utils/format';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Users, UserMinus, Clock, Plus, X } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function WorkforceMonitoring() {
  const [logs, setLogs] = useState([]);
  const [individualLogs, setIndividualLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedShop, setSelectedShop] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [allEmployees, setAllEmployees] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState(new Date().toISOString().split('T')[0]);
  const [modalShopId, setModalShopId] = useState('');
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '{}');
  const canEdit = userPermissions.all || (userPermissions.modules && userPermissions.modules.includes('workforce'));

  useEffect(() => {
    const fetchWorkforce = async () => {
      try {
        const [aggRes, indRes, empRes] = await Promise.all([
          fetchWithAuth(`${API_BASE_URL}/workforce/logs`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
          fetchWithAuth(`${API_BASE_URL}/workforce/attendance`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
          fetchWithAuth(`${API_BASE_URL}/workforce/employees`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
        ]);
        const aggData = await aggRes.json();
        const indData = await indRes.json();
        const empData = await empRes.json();
        setLogs(aggData);
        setIndividualLogs(indData);
        setAllEmployees(empData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkforce();
  }, []);

  const fetchUpdatedAttendance = async () => {
    try {
      const [aggRes, indRes] = await Promise.all([
        fetchWithAuth(`${API_BASE_URL}/workforce/logs`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } }),
        fetchWithAuth(`${API_BASE_URL}/workforce/attendance`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      ]);
      setLogs(await aggRes.json());
      setIndividualLogs(await indRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  // Aggregate stats for latest day
  let totalPresent = 0, totalAbsent = 0, totalLeave = 0, totalOvertime = 0;
  
  if (logs.length > 0) {
    const latestDate = logs[0].date;
    const latestLogs = logs.filter(l => l.date === latestDate);
    latestLogs.forEach(l => {
      totalPresent += l.present;
      totalAbsent += l.absent;
      totalLeave += l.on_leave;
      totalOvertime += l.overtime_hours;
    });
  }

  const rawAttendanceData = [
    { name: 'Present', value: totalPresent, color: '#008000' },
    { name: 'Absent', value: totalAbsent, color: '#cc0000' },
    { name: 'On Leave', value: totalLeave, color: '#ff9900' },
  ];
  const attendanceData = rawAttendanceData.filter(d => d.value > 0);

  // Overtime trend (group by date)
  const otMap = {};
  logs.forEach(l => {
    if (!otMap[l.date]) otMap[l.date] = 0;
    otMap[l.date] += l.overtime_hours;
  });
  const otData = Object.keys(otMap).map(d => ({ date: d, overtime: otMap[d] })).sort((a,b) => new Date(a.date) - new Date(b.date)).slice(-14); // Last 14 days

  // Filter Individual Logs
  const filteredIndividualLogs = individualLogs.filter(log => {
    let match = true;
    if (attendanceDate) match = match && log.date === attendanceDate;
    if (selectedShop !== 'All') match = match && log.Shop?.name === selectedShop;
    if (searchQuery.trim() !== '') {
      match = match && log.Employee?.name.toLowerCase().includes(searchQuery.toLowerCase().trim());
    }
    return match;
  });

  const getStatusBadge = (status) => {
    if (status === 'Present') return <span className="px-1.5 py-0.5 bg-success/10 text-success border border-success text-[10px] uppercase font-bold tracking-widest">Present</span>;
    if (status === 'Absent') return <span className="px-1.5 py-0.5 bg-destructive/10 text-destructive border border-destructive text-[10px] uppercase font-bold tracking-widest">Absent</span>;
    if (status === 'Half-Day') return <span className="px-1.5 py-0.5 bg-warning/10 text-warning border border-warning text-[10px] uppercase font-bold tracking-widest">Half-Day</span>;
    return <span className="px-1.5 py-0.5 bg-gray-100 text-gray-700 border border-gray-400 text-[10px] uppercase font-bold tracking-widest">On Leave</span>;
  };

  const uniqueShops = Array.from(new Map(allEmployees.filter(e => e.Shop).map(e => [e.shop_id, e.Shop])).values());

  useEffect(() => {
    if (!modalShopId) return;
    const shopEmployees = allEmployees.filter(e => e.shop_id.toString() === modalShopId.toString());
    
    // Find existing logs for this date
    const existingLogs = individualLogs.filter(log => log.date === modalDate && log.shop_id?.toString() === modalShopId.toString());
    const logMap = {};
    existingLogs.forEach(log => {
      logMap[log.employee_id] = log;
    });

    const initialRecords = {};
    shopEmployees.forEach(emp => {
      if (logMap[emp.id]) {
        const log = logMap[emp.id];
        const ot_h = log.overtime_hours ? Math.floor(log.overtime_hours) : '';
        const ot_m = log.overtime_hours ? Math.round((log.overtime_hours % 1) * 60) : '';
        initialRecords[emp.id] = { 
          status: log.status, 
          ot_h: ot_h === 0 && ot_m === 0 ? '' : ot_h, 
          ot_m: ot_m === 0 && ot_h === 0 ? '' : ot_m 
        };
      } else {
        initialRecords[emp.id] = { status: 'Present', ot_h: '', ot_m: '' };
      }
    });
    setAttendanceRecords(initialRecords);
  }, [modalDate, modalShopId, allEmployees, individualLogs]);

  const handleModalShopChange = (shopId) => {
    setModalShopId(shopId);
  };

  const handleRecordChange = (empId, field, value) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [empId]: { ...prev[empId], [field]: value }
    }));
  };

  const submitAttendance = async () => {
    if (!modalDate || !modalShopId) return alert('Please select a date and a shop');
    setSubmitting(true);
    try {
      const recordsToSubmit = Object.keys(attendanceRecords).map(empId => ({
        employee_id: parseInt(empId),
        status: attendanceRecords[empId].status,
        overtime_hours: (parseInt(attendanceRecords[empId].ot_h)||0) + (parseInt(attendanceRecords[empId].ot_m)||0)/60
      }));

      const res = await fetchWithAuth(`${API_BASE_URL}/workforce/attendance`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({
          date: modalDate,
          shop_id: parseInt(modalShopId),
          records: recordsToSubmit
        })
      });

      if (!res.ok) throw new Error(await res.text());
      setIsModalOpen(false);
      await fetchUpdatedAttendance();
    } catch (err) {
      alert('Error submitting attendance: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Workforce Monitoring</h2>
          <p className="text-xs text-gray-500 mt-0.5">Track employee attendance, shifts, and overtime</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 bg-primary hover:bg-secondary text-white px-3 py-1.5 rounded-sm font-bold text-xs uppercase tracking-wide transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Attendance
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-none rounded-sm border border-success bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-success uppercase tracking-widest">Currently Present</p>
                <h3 className="text-2xl font-bold text-success mt-1">{totalPresent}</h3>
              </div>
              <div className="p-2 bg-white border border-success text-success">
                <Users className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-none rounded-sm border border-destructive bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-destructive uppercase tracking-widest">Absent</p>
                <h3 className="text-2xl font-bold text-destructive mt-1">{totalAbsent}</h3>
              </div>
              <div className="p-2 bg-white border border-destructive text-destructive">
                <UserMinus className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none rounded-sm border border-primary bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Overtime Logged</p>
                <h3 className="text-2xl font-bold text-primary mt-1">{formatDuration(totalOvertime)}</h3>
              </div>
              <div className="p-2 bg-white border border-primary text-primary">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Attendance Distribution</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64 w-full">
              {loading ? <div className="text-center py-10 text-xs font-bold text-gray-500 uppercase tracking-widest">Loading...</div> : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={attendanceData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                      label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {attendanceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{borderRadius: '0px', border: '1px solid #9ca3af'}} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Overtime Trend (Last 14 Days)</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="h-64 w-full">
              {loading ? <div className="text-center py-10 text-xs font-bold text-gray-500 uppercase tracking-widest">Loading...</div> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={otData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1d5db" />
                    <XAxis dataKey="date" tick={{fill: '#4b5563', fontSize: 10}} axisLine={{stroke: '#9ca3af'}} tickLine={false} minTickGap={20} />
                    <YAxis axisLine={{stroke: '#9ca3af'}} tickLine={false} tick={{fill: '#4b5563', fontSize: 11}} />
                    <RechartsTooltip contentStyle={{borderRadius: '0px', border: '1px solid #9ca3af'}} />
                    <Bar dataKey="overtime" name="OT Hours" fill="#003366" radius={[0, 0, 0, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Individual Employee Logs */}
      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between space-y-2 md:space-y-0 bg-gray-100 border-b border-gray-300 p-3">
          <div>
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Individual Employee Attendance</CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input 
              type="text" 
              placeholder="Search employee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 px-2 w-48 text-xs border border-gray-400 rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <input 
              type="date" 
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="h-8 px-2 text-xs border border-gray-400 rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <select
              value={selectedShop}
              onChange={(e) => setSelectedShop(e.target.value)}
              className="h-8 px-2 text-xs border border-gray-400 rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="All">All Departments</option>
              <option value="Bogie Shop">Bogie Shop</option>
              <option value="Wheel Shop">Wheel Shop</option>
              <option value="Furnishing Shop">Furnishing Shop</option>
              <option value="Paint Shop">Paint Shop</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Electrical">Electrical</option>
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto h-[400px] overflow-y-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                <tr>
                  <th className="px-3 py-2 border-r border-gray-300">Employee Name</th>
                  <th className="px-3 py-2 border-r border-gray-300">Designation</th>
                  <th className="px-3 py-2 border-r border-gray-300">Department</th>
                  <th className="px-3 py-2 border-r border-gray-300">Status</th>
                  <th className="px-3 py-2 text-right">Overtime</th>
                </tr>
              </thead>
              <tbody>
                {filteredIndividualLogs.length === 0 && !loading && (
                  <tr><td colSpan="5" className="text-center py-8 text-gray-500 font-bold uppercase text-[10px]">No attendance records found for this date.</td></tr>
                )}
                {filteredIndividualLogs.map((log, i) => (
                  <tr key={i} className="border-b border-gray-300 even:bg-gray-50 hover:bg-blue-50">
                    <td className="px-3 py-2 font-bold text-gray-800 border-r border-gray-300">{log.Employee?.name}</td>
                    <td className="px-3 py-2 text-gray-600 border-r border-gray-300">{log.Employee?.designation}</td>
                    <td className="px-3 py-2 text-gray-600 border-r border-gray-300">{log.Shop?.name}</td>
                    <td className="px-3 py-2 border-r border-gray-300">{getStatusBadge(log.status)}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold">
                      {log.overtime_hours > 0 ? (
                        <span className="text-primary">{formatDuration(log.overtime_hours)}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Record Attendance Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/80 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-sm shadow-none border border-gray-400 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-300 bg-gray-100">
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Record Bulk Attendance</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-500 hover:text-gray-800 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-4 border-b border-gray-300 flex flex-wrap gap-4 items-end bg-white">
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide mb-1">Date</label>
                <input 
                  type="date" 
                  value={modalDate}
                  onChange={(e) => setModalDate(e.target.value)}
                  className="h-8 px-2 border border-gray-400 rounded-sm text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase tracking-wide mb-1">Shop / Department</label>
                <select 
                  value={modalShopId}
                  onChange={(e) => handleModalShopChange(e.target.value)}
                  className="h-8 px-2 border border-gray-400 rounded-sm text-xs focus:outline-none focus:ring-1 focus:ring-primary min-w-[200px]"
                >
                  <option value="" disabled>Select Shop...</option>
                  {uniqueShops.map(shop => (
                    <option key={shop.id} value={shop.id}>{shop.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-0 bg-white">
              {!modalShopId ? (
                <div className="text-center py-12 text-xs font-bold uppercase text-gray-500 tracking-widest">
                  Select a shop to load employees.
                </div>
              ) : (
                <div className="bg-white border-b border-gray-300">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="text-[10px] uppercase bg-gray-200 sticky top-0 border-b border-gray-400 z-10">
                      <tr>
                        <th className="px-3 py-2 border-r border-gray-300">Employee</th>
                        <th className="px-3 py-2 border-r border-gray-300">Designation</th>
                        <th className="px-3 py-2 border-r border-gray-300">Status</th>
                        <th className="px-3 py-2">Overtime (h:m)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allEmployees.filter(e => e.shop_id.toString() === modalShopId.toString()).map(emp => (
                        <tr key={emp.id} className="border-b border-gray-300 hover:bg-blue-50 even:bg-gray-50">
                          <td className="px-3 py-2 font-bold text-gray-800 border-r border-gray-300">{emp.name}</td>
                          <td className="px-3 py-2 text-gray-600 border-r border-gray-300">{emp.designation}</td>
                          <td className="px-3 py-1.5 border-r border-gray-300">
                            <select 
                              value={attendanceRecords[emp.id]?.status || 'Present'}
                              onChange={(e) => handleRecordChange(emp.id, 'status', e.target.value)}
                              className="h-7 px-1 border border-gray-400 rounded-sm bg-white text-xs focus:ring-1 focus:ring-primary w-28 uppercase font-bold tracking-wider"
                            >
                              <option value="Present">Present</option>
                              <option value="Absent">Absent</option>
                              <option value="Half-Day">Half-Day</option>
                              <option value="On Leave">On Leave</option>
                            </select>
                          </td>
                          <td className="px-3 py-1.5">
                            <div className="flex gap-1 items-center">
                              <input 
                                type="number" 
                                min="0"
                                value={attendanceRecords[emp.id]?.ot_h || ''}
                                onChange={(e) => handleRecordChange(emp.id, 'ot_h', e.target.value)}
                                placeholder="H"
                                className="h-7 px-1 border border-gray-400 rounded-sm w-10 text-xs focus:ring-1 focus:ring-primary font-mono font-bold text-center"
                              />
                              <span className="text-gray-500 font-bold">:</span>
                              <input 
                                type="number" 
                                min="0"
                                max="59"
                                value={attendanceRecords[emp.id]?.ot_m || ''}
                                onChange={(e) => handleRecordChange(emp.id, 'ot_m', e.target.value)}
                                placeholder="M"
                                className="h-7 px-1 border border-gray-400 rounded-sm w-10 text-xs focus:ring-1 focus:ring-primary font-mono font-bold text-center"
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                      {allEmployees.filter(e => e.shop_id.toString() === modalShopId.toString()).length === 0 && (
                        <tr><td colSpan="4" className="text-center py-6 text-gray-500 font-bold uppercase tracking-widest text-[10px]">No employees found in this shop.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-gray-300 bg-gray-100 flex justify-end gap-2">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-4 h-8 text-xs font-bold uppercase tracking-wide text-gray-700 bg-white border border-gray-400 hover:bg-gray-50 rounded-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={submitAttendance}
                disabled={!modalShopId || submitting}
                className="px-6 h-8 text-xs font-bold uppercase tracking-wide text-white bg-primary hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed rounded-sm transition-colors flex items-center gap-2"
              >
                {submitting ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
