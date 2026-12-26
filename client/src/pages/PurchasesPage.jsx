import { useEffect, useState } from 'react';
import { Plus, CheckCircle } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function PurchasesPage() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ supplier_id: '', tax_rate: 18, items: [{ product_id: '', quantity: 1, unit_price: 0 }] });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [poRes, sRes, pRes] = await Promise.all([
        api.get('/purchases'),
        api.get('/parties/suppliers'),
        api.get('/inventory/products'),
      ]);
      setOrders(poRes.data.data);
      setSuppliers(sRes.data.data);
      setProducts(pRes.data.data);
    } catch {
      addToast('Failed to load purchase orders', 'error');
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
      await api.post('/purchases', form);
      addToast('Purchase order created', 'success');
      setModalOpen(false);
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error creating PO', 'error');
    }
  };

  const handleReceive = async (id) => {
    try {
      await api.put(`/purchases/${id}/receive`);
      addToast('Purchase received & stock updated', 'success');
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to receive PO', 'error');
    }
  };

  const columns = [
    { header: 'PO #', accessor: 'po_number' },
    { header: 'Supplier', accessor: 'supplier_name' },
    { header: 'Date', accessor: 'order_date', render: (r) => new Date(r.order_date).toLocaleDateString() },
    { header: 'Total', accessor: 'grand_total', render: (r) => `₹${Number(r.grand_total).toLocaleString()}` },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium uppercase ${r.status === 'received' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'}`}>
          {r.status}
        </span>
      ),
    },
    {
      header: 'Actions',
      sortable: false,
      render: (r) => r.status !== 'received' ? (
        <button onClick={() => handleReceive(r.id)} className="px-2.5 py-1 rounded-lg bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25 text-xs flex items-center gap-1">
          <CheckCircle className="w-3.5 h-3.5" /> Mark Received
        </button>
      ) : '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Purchase Orders</h2>
          <p className="text-sm text-[#94A3B8]">Procure stock from suppliers and receive inventory</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Purchase Order
        </button>
      </div>

      <DataTable columns={columns} data={orders} loading={loading} searchPlaceholder="Search purchase orders..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Purchase Order">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Supplier</label>
            <select required value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Product</label>
            <select required value={form.items[0].product_id} onChange={(e) => {
              const prod = products.find((p) => String(p.id) === e.target.value);
              setForm({ ...form, items: [{ ...form.items[0], product_id: e.target.value, unit_price: prod?.purchase_price || 0 }] });
            }} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Product</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Quantity</label>
              <input type="number" min="1" required value={form.items[0].quantity} onChange={(e) => setForm({ ...form, items: [{ ...form.items[0], quantity: e.target.value }] })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Unit Cost (₹)</label>
              <input type="number" min="0" required value={form.items[0].unit_price} onChange={(e) => setForm({ ...form, items: [{ ...form.items[0], unit_price: e.target.value }] })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Create Purchase Order
          </button>
        </form>
      </Modal>
    </div>
  );
}
