import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '' });
  const { addToast } = useToast();

  const loadData = () => api.get('/suppliers').then((res) => setSuppliers(res.data.data));

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load suppliers', 'error'));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/suppliers', form);
      addToast('Supplier added.');
      setModalOpen(false);
      setForm({ name: '', contact_person: '', email: '', phone: '', address: '', gst_number: '' });
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add supplier', 'error');
    }
  };

  const columns = [
    { key: 'supplier_code', label: 'ID' },
    { key: 'name', label: 'Supplier Name' },
    { key: 'contact_person', label: 'Contact Person' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    {
      key: 'outstanding_balance',
      label: 'Payable',
      render: (r) => `₹${Number(r.outstanding_balance).toLocaleString('en-IN')}`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Suppliers</h1>
          <p className="text-sm text-[#94A3B8]">Manage vendor contacts and purchase payables</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      <DataTable columns={columns} data={suppliers} searchPlaceholder="Search suppliers..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Supplier">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Supplier Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Contact Person</label>
              <input value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Phone</label>
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">GST Number (Optional)</label>
            <input value={form.gst_number} onChange={(e) => setForm({ ...form, gst_number: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Save Supplier
          </button>
        </form>
      </Modal>
    </div>
  );
}
