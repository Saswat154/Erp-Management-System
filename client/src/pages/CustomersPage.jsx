import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', gst_number: '' });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/parties/customers');
      setCustomers(res.data.data);
    } catch {
      addToast('Failed to load customers', 'error');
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
      await api.post('/parties/customers', form);
      addToast('Customer added', 'success');
      setModalOpen(false);
      setForm({ name: '', email: '', phone: '', address: '', gst_number: '' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error adding customer', 'error');
    }
  };

  const columns = [
    { header: 'Code', accessor: 'customer_code' },
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email', render: (r) => r.email || '—' },
    { header: 'Phone', accessor: 'phone', render: (r) => r.phone || '—' },
    { header: 'GST', accessor: 'gst_number', render: (r) => r.gst_number || '—' },
    { header: 'Outstanding', accessor: 'outstanding_balance', render: (r) => `₹${Number(r.outstanding_balance).toLocaleString()}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Customers</h2>
          <p className="text-sm text-[#94A3B8]">Manage B2B/B2C customer accounts and receivables</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      <DataTable columns={columns} data={customers} loading={loading} searchPlaceholder="Search customers..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Customer">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Customer Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">GST Number (Optional)</label>
            <input value={form.gst_number} onChange={(e) => setForm({ ...form, gst_number: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Address</label>
            <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Customer
          </button>
        </form>
      </Modal>
    </div>
  );
}
