import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function FinancePage() {
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Operations', amount: '', expense_date: new Date().toISOString().split('T')[0], payment_method: 'bank_transfer' });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sRes, eRes] = await Promise.all([api.get('/finance/summary'), api.get('/finance/expenses')]);
      setSummary(sRes.data.data);
      setExpenses(eRes.data.data);
    } catch {
      addToast('Failed to load finance data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/expenses', form);
      addToast('Expense recorded', 'success');
      setModalOpen(false);
      setForm({ title: '', category: 'Operations', amount: '', expense_date: new Date().toISOString().split('T')[0], payment_method: 'bank_transfer' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error recording expense', 'error');
    }
  };

  const columns = [
    { header: 'Title', accessor: 'title' },
    { header: 'Category', accessor: 'category' },
    { header: 'Amount', accessor: 'amount', render: (r) => `₹${Number(r.amount).toLocaleString()}` },
    { header: 'Date', accessor: 'expense_date', render: (r) => new Date(r.expense_date).toLocaleDateString() },
    { header: 'Method', accessor: 'payment_method', render: (r) => <span className="uppercase text-xs">{r.payment_method}</span> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Finance & P&L</h2>
          <p className="text-sm text-[#94A3B8]">Revenue, expenses, receivables, and net profit</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Record Expense
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-[#94A3B8]">Total Revenue</p>
            <p className="text-xl font-bold text-[#22C55E] mt-1">₹{Number(summary.totalRevenue).toLocaleString()}</p>
          </div>
          <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-[#94A3B8]">Total Expenses</p>
            <p className="text-xl font-bold text-[#EF4444] mt-1">₹{Number(summary.totalExpenses).toLocaleString()}</p>
          </div>
          <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-[#94A3B8]">Net Profit</p>
            <p className="text-xl font-bold text-[#06B6D4] mt-1">₹{Number(summary.netProfit).toLocaleString()}</p>
          </div>
          <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-[#94A3B8]">Customer Receivables</p>
            <p className="text-xl font-bold text-[#F59E0B] mt-1">₹{Number(summary.customerReceivables).toLocaleString()}</p>
          </div>
        </div>
      )}

      <DataTable columns={columns} data={expenses} loading={loading} searchPlaceholder="Search expenses..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Record Expense">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Category</label>
              <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Amount (₹)</label>
              <input type="number" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Date</label>
            <input type="date" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Expense
          </button>
        </form>
      </Modal>
    </div>
  );
}
