import { useEffect, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import { useToast } from '../context/ToastContext';

const REPORT_TYPES = [
  { id: 'sales', label: 'Sales Report' },
  { id: 'purchases', label: 'Purchase Report' },
  { id: 'inventory', label: 'Inventory Report' },
  { id: 'low-stock', label: 'Low-Stock Report' },
  { id: 'employees', label: 'Employee Report' },
  { id: 'expenses', label: 'Expense Report' },
  { id: 'payroll', label: 'Payroll Report' },
];

export default function ReportsPage() {
  const [type, setType] = useState('sales');
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const { addToast } = useToast();

  useEffect(() => {
    api
      .get(`/reports/${type}`)
      .then((res) => {
        setRows(res.data.data || []);
        setColumns((res.data.columns || []).map((c) => ({ key: c.key, label: c.header })));
      })
      .catch(() => addToast('Failed to load report', 'error'));
  }, [type]);

  const exportExcel = async () => {
    try {
      const res = await api.get(`/reports/${type}/excel`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `nexora-${type}-report.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      addToast('Excel report downloaded.');
    } catch {
      addToast('Export failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Reports & Analytics</h1>
          <p className="text-sm text-[#94A3B8]">Generate and export enterprise reports to Excel (.xlsx)</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2.5 bg-[#141C2E] border border-slate-800 rounded-xl text-sm text-white">
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
          <button onClick={exportExcel} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white text-sm font-medium">
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
          </button>
        </div>
      </div>

      <DataTable columns={columns} data={rows} searchPlaceholder="Filter report..." />
    </div>
  );
}
