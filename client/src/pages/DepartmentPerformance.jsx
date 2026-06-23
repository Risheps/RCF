import { fetchWithAuth } from '../utils/api';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { Trophy, Activity, Target, ShieldCheck } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function DepartmentPerformance() {
  const [shopData, setShopData] = useState([]);
  
  // Mock data for Radar Chart (in a real app, this would come from a complex SQL join/view)
  const radarData = [
    { metric: 'Output Rate', mechanical: 120, electrical: 110, paint: 90, fullMark: 150 },
    { metric: 'Quality', mechanical: 98, electrical: 130, paint: 85, fullMark: 150 },
    { metric: 'Attendance', mechanical: 86, electrical: 130, paint: 130, fullMark: 150 },
    { metric: 'Safety', mechanical: 99, electrical: 100, paint: 110, fullMark: 150 },
    { metric: 'Uptime', mechanical: 85, electrical: 90, paint: 120, fullMark: 150 },
    { metric: 'Cost Efficiency', mechanical: 65, electrical: 85, paint: 140, fullMark: 150 },
  ];

  useEffect(() => {
    // Fetch basic shop data for leaderboard
    const fetchShops = async () => {
      try {
        const res = await fetchWithAuth(`${API_BASE_URL}/dashboard/shop-production`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const json = await res.json();
        
        // Generate mock scores for leaderboard ranking based on production data
        const ranked = json.map(s => {
          const ach = s.target > 0 ? (s.achieved / s.target) * 100 : 0;
          return {
            ...s,
            achievement: ach,
            qualityScore: 80 + Math.random() * 20, // Mock 80-100
            safetyScore: 90 + Math.random() * 10,  // Mock 90-100
            finalScore: (ach * 0.5) + (90 * 0.3) + (95 * 0.2) // Mock weighted score
          };
        }).sort((a, b) => b.finalScore - a.finalScore);
        
        setShopData(ranked);
      } catch (err) {
        console.error(err);
      }
    };
    fetchShops();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Department Performance</h2>
          <p className="text-xs text-gray-500 mt-0.5">Holistic evaluation across multiple KPIs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Radar Chart */}
        <Card className="lg:col-span-1 shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Multivariate Analysis</CardTitle>
            <CardDescription className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">Top 3 Shops Comparison</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" tick={{fontSize: 10}} />
                  <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} />
                  <Radar name="Mechanical" dataKey="mechanical" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.4} />
                  <Radar name="Electrical" dataKey="electrical" stroke="#10b981" fill="#34d399" fillOpacity={0.4} />
                  <Radar name="Paint Shop" dataKey="paint" stroke="#f59e0b" fill="#fbbf24" fillOpacity={0.4} />
                  <RechartsTooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center space-x-4 mt-4 text-xs font-medium">
              <div className="flex items-center"><span className="w-3 h-3 bg-blue-500 rounded-full mr-1"></span> Mechanical</div>
              <div className="flex items-center"><span className="w-3 h-3 bg-emerald-500 rounded-full mr-1"></span> Electrical</div>
              <div className="flex items-center"><span className="w-3 h-3 bg-amber-500 rounded-full mr-1"></span> Paint Shop</div>
            </div>
          </CardContent>
        </Card>

        {/* Leaderboard Table */}
        <Card className="lg:col-span-2 shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3">
            <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Global Leaderboard</CardTitle>
            <CardDescription className="text-[10px] text-gray-500 uppercase tracking-widest mt-0.5">Ranking based on weighted performance score</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-gray-200 sticky top-0 border-b-2 border-gray-400 z-10 text-gray-700">
                  <tr>
                    <th className="px-4 py-3 border-r border-gray-300 text-left">Rank</th>
                    <th className="px-4 py-3 border-r border-gray-300 text-left">Department</th>
                    <th className="px-4 py-3 border-r border-gray-300 text-right">Output %</th>
                    <th className="px-4 py-3 border-r border-gray-300 text-right">Quality</th>
                    <th className="px-4 py-3 border-r border-gray-300 text-right">Safety</th>
                    <th className="px-4 py-3 text-right">Overall Score</th>
                  </tr>
                </thead>
                <tbody>
                  {shopData.map((shop, idx) => (
                    <tr key={idx} className="border-b border-gray-300 even:bg-gray-50 hover:bg-blue-50 text-xs">
                      <td className="px-4 py-3 border-r border-gray-300 font-bold text-gray-800 text-left">
                        {idx === 0 ? <Trophy className="w-5 h-5 text-warning" /> : `#${idx + 1}`}
                      </td>
                      <td className="px-4 py-3 border-r border-gray-300 font-bold text-gray-800 text-left">{shop.shop}</td>
                      <td className="px-4 py-3 border-r border-gray-300 text-right font-mono text-sm">
                        <div className="flex items-center justify-end font-bold text-gray-700">
                          {shop.achievement.toFixed(1)}%
                        </div>
                      </td>
                      <td className="px-4 py-3 border-r border-gray-300 text-right font-mono text-gray-700 text-sm">{shop.qualityScore.toFixed(1)}</td>
                      <td className="px-4 py-3 border-r border-gray-300 text-right font-mono text-gray-700 text-sm">
                        <div className="flex items-center justify-end">
                          <ShieldCheck className="w-4 h-4 mr-1 text-success" />
                          {shop.safetyScore.toFixed(1)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-primary font-mono text-sm">{shop.finalScore.toFixed(1)}</td>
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
