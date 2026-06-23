import { fetchWithAuth } from '../utils/api';
import React, { useState } from 'react';
import { format, subDays } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { FileText, FileSpreadsheet, Loader2, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { API_BASE_URL } from '../config';

export default function Reports() {
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState('7');

  const fetchReportData = async (endpoint) => {
    let url = `${API_BASE_URL}/${endpoint}`;
    if (timeframe !== '') {
      let start;
      const end = format(new Date(), 'yyyy-MM-dd');
      
      if (timeframe === '1') {
        start = end; // Today only
      } else {
        start = format(subDays(new Date(), parseInt(timeframe)), 'yyyy-MM-dd');
      }
      url += `?startDate=${start}&endDate=${end}`;
    }

    const res = await fetchWithAuth(url, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    return await res.json();
  };

  const generatePDF = async () => {
    setLoading(true);
    try {
      const prodData = await fetchReportData('production');
      
      const doc = new jsPDF();
      
      let reportTitle = 'Daily Production Report';
      let fileName = 'railway_daily_production.pdf';
      if (timeframe === '7') {
        reportTitle = 'Weekly Production Report';
        fileName = 'railway_weekly_production.pdf';
      } else if (timeframe === '30') {
        reportTitle = 'Monthly Production Report';
        fileName = 'railway_monthly_production.pdf';
      } else if (timeframe === '') {
        reportTitle = 'All-Time Production Report';
        fileName = 'railway_all_time_production.pdf';
      }
      
      // Header
      doc.setFontSize(18);
      doc.text('Railway Production Control Centre', 14, 22);
      doc.setFontSize(12);
      doc.setTextColor(100);
      doc.text(reportTitle, 14, 30);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 36);
      
      // Production Table
      autoTable(doc, {
        startY: 45,
        head: [['Date', 'Shop', 'Product', 'Target', 'Achieved', 'Rejected']],
        body: prodData.slice(0, 50).map(row => [
          row.date, 
          row.Shop?.name || 'N/A', 
          row.Product?.name || 'N/A', 
          row.target_qty, 
          row.achieved_qty, 
          row.rejected_qty
        ]),
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235] }
      });
      
      doc.save(fileName);
    } catch (err) {
      console.error(err);
      alert('Failed to generate PDF report.');
    } finally {
      setLoading(false);
    }
  };

  const generateExcel = async () => {
    setLoading(true);
    try {
      const prodData = await fetchReportData('production');
      
      const wsData = prodData.map(row => ({
        'Date': row.date,
        'Department': row.Shop?.name,
        'Coach Type': row.Product?.name,
        'Target': row.target_qty,
        'Achieved': row.achieved_qty,
        'Rejected': row.rejected_qty
      }));
      
      const ws = XLSX.utils.json_to_sheet(wsData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Production Data");
      
      let fileName = 'railway_daily_export.xlsx';
      if (timeframe === '7') fileName = 'railway_weekly_export.xlsx';
      else if (timeframe === '30') fileName = 'railway_monthly_export.xlsx';
      else if (timeframe === '') fileName = 'railway_all_time_export.xlsx';

      XLSX.writeFile(wb, fileName);
    } catch (err) {
      console.error(err);
      alert('Failed to generate Excel report.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center pb-3 border-b-2 border-gray-400">
        <div>
          <h2 className="text-lg font-bold text-gray-900 tracking-wide uppercase">Automated Reporting</h2>
          <p className="text-xs text-gray-500 mt-0.5">Export comprehensive management reports for stakeholders</p>
        </div>
        <div>
          <select 
            value={timeframe} 
            onChange={(e) => setTimeframe(e.target.value)}
            className="text-xs font-bold uppercase tracking-wide border border-gray-300 rounded-sm px-3 py-1.5 bg-white text-gray-700 outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="1">Daily</option>
            <option value="7">Weekly</option>
            <option value="30">Monthly</option>
            <option value="">All Time</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* PDF Export */}
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3 flex flex-row items-center gap-3">
            <div className="w-8 h-8 bg-gray-300 text-gray-700 rounded-sm flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Management Summary (PDF)</CardTitle>
              <CardDescription className="text-[10px] text-gray-500 mt-0.5">Formatted PDF report containing daily production summaries, shop performance, and critical delays.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Button onClick={generatePDF} disabled={loading} className="w-full bg-primary hover:bg-secondary rounded-sm uppercase tracking-wide text-xs font-bold h-8">
              {loading ? <Loader2 className="w-3 h-3 mr-2 animate-spin"/> : <Download className="w-3 h-3 mr-2"/>}
              Generate PDF Report
            </Button>
          </CardContent>
        </Card>

        {/* Excel Export */}
        <Card className="shadow-none rounded-sm border border-gray-300">
          <CardHeader className="bg-gray-100 border-b border-gray-300 p-3 flex flex-row items-center gap-3">
            <div className="w-8 h-8 bg-gray-300 text-gray-700 rounded-sm flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-xs font-bold text-gray-800 uppercase tracking-wide">Raw Data Export (Excel)</CardTitle>
              <CardDescription className="text-[10px] text-gray-500 mt-0.5">Download complete raw dataset for deep dive analysis, pivot tables, and external integrations.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Button onClick={generateExcel} disabled={loading} className="w-full bg-primary hover:bg-secondary rounded-sm uppercase tracking-wide text-xs font-bold h-8">
              {loading ? <Loader2 className="w-3 h-3 mr-2 animate-spin"/> : <Download className="w-3 h-3 mr-2"/>}
              Download XLSX Data
            </Button>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
