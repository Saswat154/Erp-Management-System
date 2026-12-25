import { useEffect, useState } from 'react';
import { Plus, PackageCheck } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function PurchasesPage() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState([{ product_id: '', quantity: 1, unit_price: 0 }]);
  const { addToast } = useToast();

  const loadData = async () => {
    const [oRes, sRes, pRes] = await Promise.all([
      api.get('/purchases'),
      api.get('/suppliers'),
      api.get('/inventory/products'),
    ]);
    setOrders(oRes.data.data);
    setSuppliers(sRes.data.data);
    setProducts(pRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load purchases', 'error'));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/purchases', {
        supplier_id: supplierId,
        order_date: orderDate,
        items: items.map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity), unit_price: Number(i.unit_price) })),
      });
      addToast('Purchase order created.');
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create PO', 'error');
    }
  };

  const handleReceive = async (id) => {
    try {
      await api.patch(`/purchases/${id}/receive`);
      addToast('Purchase received and inventory updated!');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to receive PO', 'error');
    }
  };

  const columns = [
    { key: 'po_number', label: 'PO #' },
    { key: 'supplier_name', label: 'Supplier' },
    { key: 'order_date', label: 'Date', render: (r) => new Date(r.order_date).toLocaleDateString() },
    { key: 'grand_total', label: 'Total', render: (r) => `₹${Number(r.grand_total).toLocaleString('en-IN')}` },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${r.status === 'received' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'}`}>
          {r.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) =>
        r.status !== 'received' ? (
          <button onClick={() => handleReceive(r.id)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22C55E]/20 text-[#22C55E] text-xs hover:bg-[#22C55E]/30">
            <PackageCheck className="w-3.5 h-3.5" /> Mark Received
          </button>
        ) : (
          'Received'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Purchase Orders</h1>
          <p className="text-sm text-[#94A3B8]">Order stock from suppliers and receive inventory</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> New Purchase Order
        </button>
      </div>

      <DataTable columns={columns} data={orders} searchPlaceholder="Search purchase orders..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Purchase Order">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Supplier</label>
              <select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                <option value="">Select Supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Order Date</label>
              <input type="date" required value={orderDate} onChange={(e) => setOrderDate(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#94A3B8]">Product & Cost</label>
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <select required value={item.product_id} onChange={(e) => {
                  const p = products.find((pr) => String(pr.id) === e.target.value);
                  const n = [...items];
                  n[idx] = { ...n[idx], product_id: e.target.value, unit_price: p ? p.purchase_price : 0 };
                  setItems(n);
                }} className="col-span-6 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                  <option value="">Select Product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <input type="number" min={1} required value={item.quantity} onChange={(e) => { const n = [...items]; n[idx].quantity = e.target.value; setItems(n); }} className="col-span-3 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
                <input type="number" required value={item.unit_price} onChange={(e) => { const n = [...items]; n[idx].unit_price = e.target.value; setItems(n); }} className="col-span-3 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
              </div>
            ))}
          </div>

          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Create Purchase Order
          </button>
        </form>
      </Modal>
    </div>
  );
}
