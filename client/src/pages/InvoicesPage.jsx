import { useEffect, useState } from 'react';
import { Download, Mail } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    api.get('/sales/invoices')
      .then((res) => setInvoices(res.data.data))
      .catch(() => addToast('Failed to load invoices', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadPDF = async (inv) => {
    try {
      const res = await api.get(`/sales/invoices/${inv.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${inv.invoice_number}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      addToast('Failed to download PDF', 'error');
    }
  };

  const handleEmail = async (inv) => {
    try {
      const res = await api.post(`/sales/invoices/${inv.id}/email`);
      addToast(res.data.message, 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send email', 'error');
    }
  };

  const columns = [
    { header: 'Invoice #', accessor: 'invoice_number' },
    { header: 'Order #', accessor: 'order_number' },
    { header: 'Customer', accessor: 'customer_name' },
    { header: 'Date', accessor: 'invoice_date', render: (r) => new Date(r.invoice_date).toLocaleDateString() },
    { header: 'Total', accessor: 'grand_total', render: (r) => `₹${Number(r.grand_total).toLocaleString()}` },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium uppercase ${r.status === 'paid' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'}`}>
          {r.status}
        </span>
      ),
    },
    {
      header: 'Actions',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-2">
          <button onClick={() => handleDownloadPDF(r)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-[#06B6D4] flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
          <button onClick={() => handleEmail(r)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-[#6366F1] flex items-center gap-1">
            <Mail className="w-3.5 h-3.5" /> Email
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Invoices</h2>
        <p className="text-sm text-[#94A3B8]">Download PDF invoices and email customers</p>
      </div>
      <DataTable columns={columns} data={invoices} loading={loading} searchPlaceholder="Search invoices..." />
    </div>
  );
}
