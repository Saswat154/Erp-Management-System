import { useEffect, useState } from 'react';
import { FileDown, Mail } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import { useToast } from '../context/ToastContext';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const { addToast } = useToast();

  useEffect(() => {
    api
      .get('/sales/invoices')
      .then((res) => setInvoices(res.data.data))
      .catch(() => addToast('Failed to load invoices', 'error'));
  }, []);

  const downloadPDF = async (id, invoiceNumber) => {
    try {
      const res = await api.get(`/sales/invoices/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      addToast('Failed to download PDF', 'error');
    }
  };

  const sendEmail = async (id) => {
    try {
      const res = await api.post(`/sales/invoices/${id}/email`);
      addToast(res.data.message, res.data.sent ? 'success' : 'info');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send email', 'error');
    }
  };

  const columns = [
    { key: 'invoice_number', label: 'Invoice #' },
    { key: 'order_number', label: 'Order #' },
    { key: 'customer_name', label: 'Customer' },
    { key: 'invoice_date', label: 'Date', render: (r) => new Date(r.invoice_date).toLocaleDateString() },
    { key: 'grand_total', label: 'Total', render: (r) => `₹${Number(r.grand_total).toLocaleString('en-IN')}` },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${
          r.status === 'paid' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'
        }`}>
          {r.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-2">
          <button onClick={() => downloadPDF(r.id, r.invoice_number)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#06B6D4] text-xs">
            <FileDown className="w-3.5 h-3.5" /> PDF
          </button>
          <button onClick={() => sendEmail(r.id)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#6366F1] text-xs">
            <Mail className="w-3.5 h-3.5" /> Email
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Invoices</h1>
        <p className="text-sm text-[#94A3B8]">Download PDF invoices and email them to customers</p>
      </div>
      <DataTable columns={columns} data={invoices} searchPlaceholder="Search invoices..." />
    </div>
  );
}
