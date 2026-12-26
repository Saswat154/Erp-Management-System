import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '' });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/parties/suppliers');
      setSuppliers(res.data.data);
    } catch {
      addToast('Failed to load suppliers', 'error');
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
      await api.post('/parties/suppliers', form);
      addToast('Supplier added', 'success');
      setModalOpen(false);
      setForm({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error adding supplier', 'error');
    }
  };

  const columns = [
    { header: 'Code', accessor: 'supplier_code' },
    { header: 'Supplier Name', accessor: 'name' },
    { header: 'Contact Person', accessor: 'contact_person', render: (r) => r.contact_person || '—' },
    { header: 'Email', accessor: 'email', render: (r) => r.email || '—' },
    { header: 'Phone', accessor: 'phone', render: (r) => r.phone || '—' },
    { header: 'Payables', accessor: 'outstanding_balance', render: (r) => `₹${Number(r.outstanding_balance).toLocaleString()}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Suppliers</h2>
          <p className="text-sm text-[#94A3B8]">Manage vendors and procurement contacts</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      <DataTable columns={columns} data={suppliers} loading={loading} searchPlaceholder="Search suppliers..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Supplier">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Supplier Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Contact Person</label>
            <input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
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
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Supplier
          </button>
        </form>
      </Modal>
    </div>
  );
}
