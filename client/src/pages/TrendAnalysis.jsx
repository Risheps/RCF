import { fetchWithAuth } from '../utils/api';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { API_BASE_URL } from '../config';

export default function TrendAnalysis() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrend = async () => {
      try {
        const res = await fetchWithAuth(`${API_BASE_URL}/dashboard/trend`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const json = await res.json();
        
        // Compute cumulative for area chart
        let cumTarget = 0;
        let cumAchieved = 0;
        const processed = json.map(item => {
          cumTarget += item.target;
          cumAchieved += item.achieved;
          return {
            ...item,
            cumTarget,
            cumAchieved
          };
        });
        
        setData(processed);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTrend();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Production Trend Analysis</h2>
          <p className="text-xs text-gray-500 mt-0.5">Daily and cumulative production trends over the last 30 days</p>
        </div>
      </div>

      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
          <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Daily Production Trend</CardTitle>
          <CardDescription className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">Line chart comparing daily target vs actual output</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            {loading ? <div className="h-full flex items-center justify-center">Loading chart data...</div> : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{fontSize: 12}} minTickGap={30} />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Line type="monotone" dataKey="target" name="Target Qty" stroke="#94a3b8" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="achieved" name="Achieved Qty" stroke="#2563eb" strokeWidth={3} dot={{r: 3}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none rounded-sm border border-gray-300">
        <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
          <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Cumulative Production (Last 30 Days)</CardTitle>
          <CardDescription className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">Area chart showing total aggregate production vs target</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            {loading ? <div className="h-full flex items-center justify-center">Loading chart data...</div> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{fontSize: 12}} minTickGap={30} />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Area type="monotone" dataKey="cumTarget" name="Cumulative Target" stroke="#94a3b8" fill="#e2e8f0" fillOpacity={0.3} />
                  <Area type="monotone" dataKey="cumAchieved" name="Cumulative Achieved" stroke="#10b981" fill="#34d399" fillOpacity={0.4} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
