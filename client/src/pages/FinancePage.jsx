import { useEffect, useState } from 'react';
import { Plus, TrendingUp, TrendingDown, DollarSign, Wallet } from 'lucide-react';
import api from '../services/api';
import StatCard from '../components/common/StatCard';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function FinancePage() {
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Rent & Utilities', amount: '', expense_date: new Date().toISOString().slice(0, 10), payment_method: 'bank_transfer' });
  const { addToast } = useToast();

  const loadData = async () => {
    const [sRes, eRes] = await Promise.all([api.get('/finance/summary'), api.get('/finance/expenses')]);
    setSummary(sRes.data.data);
    setExpenses(eRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load finance data', 'error'));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/finance/expenses', form);
      addToast('Expense recorded.');
      setModalOpen(false);
      setForm({ title: '', category: 'Rent & Utilities', amount: '', expense_date: new Date().toISOString().slice(0, 10), payment_method: 'bank_transfer' });
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to record expense', 'error');
    }
  };

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const columns = [
    { key: 'expense_date', label: 'Date', render: (r) => new Date(r.expense_date).toLocaleDateString() },
    { key: 'title', label: 'Title' },
    { key: 'category', label: 'Category' },
    { key: 'payment_method', label: 'Method', render: (r) => <span className="capitalize">{r.payment_method.replace('_', ' ')}</span> },
    { key: 'amount', label: 'Amount', render: (r) => <span className="text-[#EF4444] font-semibold">{fmt(r.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Finance & P&L</h1>
          <p className="text-sm text-[#94A3B8]">Track revenue, expenses, receivables, and net profit</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Record Expense
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Revenue" value={fmt(summary.totalRevenue)} icon={TrendingUp} accent="green" />
          <StatCard title="Total Expenses" value={fmt(summary.totalExpenses)} icon={TrendingDown} accent="red" />
          <StatCard title="Net Profit" value={fmt(summary.netProfit)} icon={DollarSign} accent={summary.netProfit >= 0 ? 'green' : 'red'} />
          <StatCard title="Receivables" value={fmt(summary.receivables)} subtitle={`Payables: ${fmt(summary.payables)}`} icon={Wallet} accent="amber" />
        </div>
      )}

      <DataTable columns={columns} data={expenses} searchPlaceholder="Search expenses..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Record Expense">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Category</label>
              <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Amount</label>
              <input type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Date</label>
              <input type="date" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Payment Method</label>
              <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="upi">UPI</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Save Expense
          </button>
        </form>
      </Modal>
    </div>
  );
}
