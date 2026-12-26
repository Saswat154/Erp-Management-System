import { Download } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const reportTypes = [
  { id: 'employees', title: 'Employees Report', desc: 'Complete employee directory, designations, and salaries' },
  { id: 'inventory', title: 'Inventory Report', desc: 'Product SKUs, purchase/selling prices, and stock levels' },
  { id: 'sales', title: 'Sales Report', desc: 'Sales orders, customers, totals, and payment status' },
  { id: 'expenses', title: 'Expenses Report', desc: 'Categorized business expenses and payment methods' },
];

export default function ReportsPage() {
  const { addToast } = useToast();

  const handleExport = async (type) => {
    try {
      const res = await api.get(`/system/reports/export/${type}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `nexora_${type}_report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      addToast(`Exported ${type} report`, 'success');
    } catch {
      addToast('Failed to export report', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Reports & Excel Export</h2>
        <p className="text-sm text-[#94A3B8]">Download real-time MySQL data as Excel (.xlsx) spreadsheets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reportTypes.map((r) => (
          <div key={r.id} className="bg-[#141C2E] border border-slate-800 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-[#F8FAFC]">{r.title}</h3>
              <p className="text-xs text-[#94A3B8] mt-1">{r.desc}</p>
            </div>
            <button
              onClick={() => handleExport(r.id)}
              className="px-4 py-2 bg-[#06B6D4] hover:bg-[#0891B2] text-slate-950 font-semibold rounded-xl text-sm flex items-center gap-2 shrink-0"
            >
              <Download className="w-4 h-4" /> Excel
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
