import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function SalesPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ customer_id: '', discount_amount: 0, tax_rate: 18, paid_amount: 0, items: [{ product_id: '', quantity: 1 }] });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [oRes, cRes, pRes] = await Promise.all([
        api.get('/sales/orders'),
        api.get('/parties/customers'),
        api.get('/inventory/products'),
      ]);
      setOrders(oRes.data.data);
      setCustomers(cRes.data.data);
      setProducts(pRes.data.data);
    } catch {
      addToast('Failed to load sales data', 'error');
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
      await api.post('/sales/orders', form);
      addToast('Sales order confirmed & invoice generated', 'success');
      setModalOpen(false);
      setForm({ customer_id: '', discount_amount: 0, tax_rate: 18, paid_amount: 0, items: [{ product_id: '', quantity: 1 }] });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error creating sales order', 'error');
    }
  };

  const addItemRow = () => setForm({ ...form, items: [...form.items, { product_id: '', quantity: 1 }] });
  const removeItemRow = (idx) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  const updateItem = (idx, field, val) => {
    const updated = [...form.items];
    updated[idx][field] = val;
    setForm({ ...form, items: updated });
  };

  const columns = [
    { header: 'Order #', accessor: 'order_number' },
    { header: 'Customer', accessor: 'customer_name' },
    { header: 'Date', accessor: 'order_date', render: (r) => new Date(r.order_date).toLocaleDateString() },
    { header: 'Grand Total', accessor: 'grand_total', render: (r) => `₹${Number(r.grand_total).toLocaleString()}` },
    {
      header: 'Payment',
      accessor: 'payment_status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium uppercase ${
          r.payment_status === 'paid' ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'
        }`}>
          {r.payment_status}
        </span>
      ),
    },
    { header: 'Invoice #', accessor: 'invoice_number', render: (r) => r.invoice_number || '—' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Sales Orders</h2>
          <p className="text-sm text-[#94A3B8]">Create orders, deduct stock atomically, and generate invoices</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Sales Order
        </button>
      </div>

      <DataTable columns={columns} data={orders} loading={loading} searchPlaceholder="Search sales orders..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Sales Order" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Customer</label>
            <select required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-[#94A3B8]">Order Items</label>
              <button type="button" onClick={addItemRow} className="text-xs text-[#06B6D4] hover:underline">+ Add Item</button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select required value={item.product_id} onChange={(e) => updateItem(idx, 'product_id', e.target.value)} className="flex-1 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
                  <option value="">Select Product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (Stock: {p.current_stock} | ₹{p.selling_price})</option>
                  ))}
                </select>
                <input type="number" min="1" required value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} className="w-24 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" placeholder="Qty" />
                {form.items.length > 1 && (
                  <button type="button" onClick={() => removeItemRow(idx)} className="p-2 text-[#EF4444]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Discount (₹)</label>
              <input type="number" min="0" value={form.discount_amount} onChange={(e) => setForm({ ...form, discount_amount: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Tax Rate (%)</label>
              <input type="number" min="0" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Paid Amount (₹)</label>
              <input type="number" min="0" value={form.paid_amount} onChange={(e) => setForm({ ...form, paid_amount: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Confirm Sales Order
          </button>
        </form>
      </Modal>
    </div>
  );
}
