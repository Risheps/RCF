import { fetchWithAuth } from '../utils/api';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Factory, TrendingUp, Settings, Users, ArrowUpRight, ArrowDownRight, Clock, Download, Filter, MoreHorizontal, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config';

export default function Dashboard() {
  const [kpi, setKpi] = useState({ todaysTarget: 0, todaysAchieved: 0, activeMachines: 0, totalMachines: 0, workforcePresent: 0 });
  const [shopData, setShopData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataViewMode, setDataViewMode] = useState('default');
  const [showViewDropdown, setShowViewDropdown] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };
        
        const [kpiRes, shopRes] = await Promise.all([
          fetchWithAuth(`${API_BASE_URL}/dashboard/kpi`, { headers }),
          fetchWithAuth(`${API_BASE_URL}/dashboard/shop-production`, { headers })
        ]);
        
        const kpiData = await kpiRes.json();
        const shopJson = await shopRes.json();
        
        if (!kpiRes.ok) throw new Error(kpiData.message || 'Failed to load KPI data');
        if (!shopRes.ok) throw new Error(shopJson.message || 'Failed to load Shop data');
        
        setKpi(kpiData);
        setShopData(shopJson);
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
        setShopData([]); // Fallback to empty array to prevent crash
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const achievementRate = kpi.todaysTarget > 0 ? ((kpi.todaysAchieved / kpi.todaysTarget) * 100).toFixed(1) : 0;
  
  const handleExport = () => {
    // Generate CSV data from shopData
    const headers = "Shop,Target,Achieved,Performance\n";
    const rows = shopData.map(row => {
      const perf = row.target > 0 ? ((row.achieved / row.target) * 100).toFixed(1) : 0;
      return `${row.shop},${row.target},${row.achieved},${perf}%`;
    }).join("\n");
    const kpiSummary = `\n\nKPI SUMMARY\nTotal Output,${kpi.todaysAchieved}\nTotal Target,${kpi.todaysTarget}\nEfficiency,${achievementRate}%\nActive Machines,${kpi.activeMachines}\nWorkforce Present,${kpi.workforcePresent}\n`;
    
    const blob = new Blob([headers + rows + kpiSummary], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Production_Summary_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // View Mode Logic (Sorting and Filtering Options)
  let displayShopData = [...shopData];
  if (dataViewMode === 'sort-asc') {
    displayShopData.sort((a, b) => ((a.target > 0 ? a.achieved / a.target : 0) - (b.target > 0 ? b.achieved / b.target : 0)));
  } else if (dataViewMode === 'sort-desc') {
    displayShopData.sort((a, b) => ((b.target > 0 ? b.achieved / b.target : 0) - (a.target > 0 ? a.achieved / a.target : 0)));
  } else if (dataViewMode === 'filter-critical') {
    displayShopData = displayShopData.filter(shop => Number(shop.achieved) < Number(shop.target) * 0.75);
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-pulse text-slate-500 font-medium text-sm uppercase tracking-widest">Initializing System...</div></div>;
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Dashboard Console</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Data refreshed: Just now
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-2">
          {/* View Options Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setShowViewDropdown(!showViewDropdown)}
              className="flex items-center px-3 py-1.5 text-xs font-bold bg-white border border-gray-400 rounded-sm text-gray-800 hover:bg-gray-100 uppercase"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" /> 
              {dataViewMode === 'default' && 'View Options'}
              {dataViewMode === 'sort-asc' && 'Low to High'}
              {dataViewMode === 'sort-desc' && 'High to Low'}
              {dataViewMode === 'filter-critical' && 'Critical (<75%)'}
              <ChevronDown className="w-3 h-3 ml-1.5" />
            </button>

            {showViewDropdown && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-gray-400 rounded-sm shadow-md z-[60] overflow-hidden">
                <button onClick={() => {setDataViewMode('default'); setShowViewDropdown(false);}} className="w-full text-left px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100 border-b border-gray-200 uppercase">Default View</button>
                <button onClick={() => {setDataViewMode('sort-asc'); setShowViewDropdown(false);}} className="w-full text-left px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100 border-b border-gray-200 uppercase">Low to High</button>
                <button onClick={() => {setDataViewMode('sort-desc'); setShowViewDropdown(false);}} className="w-full text-left px-3 py-2 text-xs font-bold text-gray-800 hover:bg-gray-100 border-b border-gray-200 uppercase">High to Low</button>
                <button onClick={() => {setDataViewMode('filter-critical'); setShowViewDropdown(false);}} className="w-full text-left px-3 py-2 text-xs font-bold text-destructive hover:bg-red-50 uppercase">Critical (&lt;75%)</button>
              </div>
            )}
          </div>

          <button 
            onClick={handleExport}
            className="flex items-center px-3 py-1.5 text-xs font-bold bg-secondary border border-secondary rounded-sm text-white hover:bg-primary uppercase"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export Data
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mt-2">
        <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Executive Overview</h2>
        <div className="text-[10px] font-bold text-success border border-success px-2 py-1 uppercase bg-white">
          System Live
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-sm shadow-none">
          <div className="p-3 border-b border-border bg-gray-50">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Production Yield</h3>
          </div>
          <div className="p-4">
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Current Output:</span>
              <span className="font-bold text-gray-900">{kpi.todaysAchieved}</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Daily Target:</span>
              <span className="font-bold text-gray-900">{kpi.todaysTarget}</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Variance:</span>
              <span className={`font-bold ${kpi.todaysAchieved >= kpi.todaysTarget ? 'text-success' : 'text-warning'}`}>
                {kpi.todaysAchieved - kpi.todaysTarget}
              </span>
            </div>
            <div className="pt-2 mt-2 border-t border-gray-200">
              <span className={`text-xs font-bold uppercase ${kpi.todaysAchieved >= kpi.todaysTarget ? 'text-success' : 'text-warning'}`}>
                Status: {kpi.todaysAchieved >= kpi.todaysTarget ? 'On Track' : 'Lagging'}
              </span>
            </div>
          </div>
        </Card>
        
        <Card className="rounded-sm shadow-none">
          <div className="p-3 border-b border-border bg-gray-50">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Overall Efficiency</h3>
          </div>
          <div className="p-4">
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Current Rate:</span>
              <span className="font-bold text-gray-900">{achievementRate}%</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Target Rate:</span>
              <span className="font-bold text-gray-900">100%</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Trend:</span>
              <span className="font-bold text-gray-900">Stable</span>
            </div>
            <div className="pt-2 mt-2 border-t border-gray-200">
              <span className={`text-xs font-bold uppercase ${achievementRate >= 100 ? 'text-success' : (achievementRate > 75 ? 'text-warning' : 'text-destructive')}`}>
                Status: {achievementRate >= 100 ? 'Optimal' : (achievementRate > 75 ? 'Acceptable' : 'Critical')}
              </span>
            </div>
          </div>
        </Card>
        
        <Card className="rounded-sm shadow-none">
          <div className="p-3 border-b border-border bg-gray-50">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Machine Utilization</h3>
          </div>
          <div className="p-4">
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Active Units:</span>
              <span className="font-bold text-gray-900">{kpi.activeMachines}</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Total Fleet:</span>
              <span className="font-bold text-gray-900">{kpi.totalMachines}</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Downtime:</span>
              <span className="font-bold text-destructive">{kpi.totalMachines - kpi.activeMachines}</span>
            </div>
            <div className="pt-2 mt-2 border-t border-gray-200">
              <span className="text-xs font-bold uppercase text-primary">
                Telemetry: ONLINE
              </span>
            </div>
          </div>
        </Card>

        <Card className="rounded-sm shadow-none">
          <div className="p-3 border-b border-border bg-gray-50">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Workforce Attendance</h3>
          </div>
          <div className="p-4">
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Present on Shift:</span>
              <span className="font-bold text-gray-900">{kpi.workforcePresent}</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Authorized:</span>
              <span className="font-bold text-gray-900">--</span>
            </div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span className="text-gray-600">Leaves:</span>
              <span className="font-bold text-gray-900">--</span>
            </div>
            <div className="pt-2 mt-2 border-t border-gray-200">
              <span className="text-xs font-bold uppercase text-primary">
                Roster: Updated
              </span>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8">
          <Card className="rounded-sm shadow-none">
            <CardHeader className="bg-gray-100 border-b border-gray-300 py-3 px-4">
              <CardTitle className="text-xs font-bold text-gray-800 tracking-wide uppercase">Production Yield by Shop</CardTitle>
            </CardHeader>
            <CardContent className="p-4 h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={displayShopData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1d5db" />
                  <XAxis dataKey="shop" axisLine={{stroke: '#9ca3af'}} tickLine={false} tick={{fill: '#4b5563', fontSize: 11}} />
                  <YAxis axisLine={{stroke: '#9ca3af'}} tickLine={false} tick={{fill: '#4b5563', fontSize: 11}} />
                  <RechartsTooltip cursor={{fill: '#f3f4f6'}} contentStyle={{borderRadius: '0px', border: '1px solid #9ca3af'}} />
                  <Legend iconType="square" wrapperStyle={{fontSize: '11px', fontWeight: 'bold'}} />
                  <Bar dataKey="target" name="Target" fill="#9ca3af" radius={[0, 0, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="achieved" name="Actual" fill="#003366" radius={[0, 0, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <Card className="rounded-sm shadow-none flex-1">
            <div className="p-3 border-b border-border bg-gray-100">
               <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Performance Matrix</h3>
            </div>
            <div className="p-4 bg-white">
              <div className="space-y-4">
                {displayShopData.map((shop, i) => {
                  const percent = shop.target > 0 ? (shop.achieved / shop.target) * 100 : 0;
                  let colorClass = 'bg-destructive';
                  if (percent >= 100) colorClass = 'bg-success';
                  else if (percent >= 75) colorClass = 'bg-warning';

                  return (
                    <div key={i} className="flex flex-col">
                      <div className="flex justify-between text-xs mb-1 items-end">
                        <span className="font-bold text-gray-800">{shop.shop}</span>
                        <span className="text-gray-600 font-mono font-bold">{percent.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 h-2 border border-gray-300">
                        <div className={`${colorClass} h-full`} style={{ width: `${Math.min(percent, 100)}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="p-2 border-t border-gray-300 bg-gray-50 text-right">
              <button onClick={() => navigate('/performance')} className="text-[10px] uppercase tracking-wider text-primary font-bold hover:underline">Full Report &rarr;</button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
