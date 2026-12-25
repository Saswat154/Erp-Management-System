import { useEffect, useState } from 'react';
import { Plus, Trash2, FileDown } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function SalesPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxRate, setTaxRate] = useState(18);
  const [paidAmount, setPaidAmount] = useState(0);
  const [items, setItems] = useState([{ product_id: '', quantity: 1, unit_price: 0 }]);
  const { addToast } = useToast();

  const loadData = async () => {
    const [oRes, cRes, pRes] = await Promise.all([
      api.get('/sales/orders'),
      api.get('/customers'),
      api.get('/inventory/products'),
    ]);
    setOrders(oRes.data.data);
    setCustomers(cRes.data.data);
    setProducts(pRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load sales', 'error'));
  }, []);

  const handleProductChange = (idx, productId) => {
    const prod = products.find((p) => String(p.id) === String(productId));
    const next = [...items];
    next[idx] = { ...next[idx], product_id: productId, unit_price: prod ? Number(prod.selling_price) : 0 };
    setItems(next);
  };

  const subtotal = items.reduce((sum, it) => sum + Number(it.quantity || 0) * Number(it.unit_price || 0), 0);
  const taxable = Math.max(0, subtotal - Number(discountAmount || 0));
  const tax = (taxable * Number(taxRate || 0)) / 100;
  const grandTotal = taxable + tax;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sales/orders', {
        customer_id: customerId,
        order_date: orderDate,
        discount_amount: Number(discountAmount),
        tax_rate: Number(taxRate),
        paid_amount: Number(paidAmount),
        items: items.map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity), unit_price: Number(i.unit_price) })),
      });
      addToast('Sales order & invoice created!');
      setModalOpen(false);
      setItems([{ product_id: '', quantity: 1, unit_price: 0 }]);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create sales order', 'error');
    }
  };

  const downloadPDF = async (invoiceId, invoiceNumber) => {
    try {
      const res = await api.get(`/sales/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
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

  const columns = [
    { key: 'order_number', label: 'Order #' },
    { key: 'customer_name', label: 'Customer' },
    { key: 'order_date', label: 'Date', render: (r) => new Date(r.order_date).toLocaleDateString() },
    { key: 'grand_total', label: 'Total', render: (r) => `₹${Number(r.grand_total).toLocaleString('en-IN')}` },
    {
      key: 'payment_status',
      label: 'Payment',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${
          r.payment_status === 'paid' ? 'bg-[#22C55E]/15 text-[#22C55E]' :
          r.payment_status === 'partial' ? 'bg-[#F59E0B]/15 text-[#F59E0B]' : 'bg-[#EF4444]/15 text-[#EF4444]'
        }`}>
          {r.payment_status}
        </span>
      ),
    },
    {
      key: 'invoice',
      label: 'Invoice',
      sortable: false,
      render: (r) =>
        r.invoice_id ? (
          <button onClick={() => downloadPDF(r.invoice_id, r.invoice_number)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#06B6D4] text-xs">
            <FileDown className="w-3.5 h-3.5" /> PDF
          </button>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Sales Orders</h1>
          <p className="text-sm text-[#94A3B8]">Create sales orders with automatic stock deduction & invoicing</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> New Sales Order
        </button>
      </div>

      <DataTable columns={columns} data={orders} searchPlaceholder="Search sales orders..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Sales Order" maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Customer</label>
              <select required value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                <option value="">Select Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Order Date</label>
              <input type="date" required value={orderDate} onChange={(e) => setOrderDate(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#94A3B8]">Order Items</label>
              <button type="button" onClick={() => setItems([...items, { product_id: '', quantity: 1, unit_price: 0 }])} className="text-xs text-[#06B6D4] hover:underline">
                + Add Item
              </button>
            </div>
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select required value={item.product_id} onChange={(e) => handleProductChange(idx, e.target.value)} className="col-span-6 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                  <option value="">Select Product</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (Stock: {p.current_stock})</option>
                  ))}
                </select>
                <input type="number" min={1} required value={item.quantity} onChange={(e) => { const n = [...items]; n[idx].quantity = e.target.value; setItems(n); }} className="col-span-2 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" placeholder="Qty" />
                <input type="number" required value={item.unit_price} onChange={(e) => { const n = [...items]; n[idx].unit_price = e.target.value; setItems(n); }} className="col-span-3 px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" placeholder="Price" />
                {items.length > 1 && (
                  <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="col-span-1 p-2 text-[#EF4444]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Discount (₹)</label>
              <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Tax (%)</label>
              <input type="number" min={0} value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Paid Amount (₹)</label>
              <input type="number" min={0} value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#19243A] flex justify-between items-center text-sm">
            <span className="text-[#94A3B8]">Grand Total (incl. Tax):</span>
            <span className="text-lg font-bold text-[#22C55E]">₹{grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
          </div>

          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Confirm Order & Generate Invoice
          </button>
        </form>
      </Modal>
    </div>
  );
}
