import { useEffect, useState } from 'react';
import { Plus, ArrowUpDown } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ movement_type: 'in', quantity: 1, notes: '' });
  const [form, setForm] = useState({
    name: '',
    category_id: '',
    purchase_price: '',
    selling_price: '',
    current_stock: 0,
    min_stock_level: 10,
    unit: 'pcs',
  });
  const { addToast } = useToast();
  const { hasRole } = useAuth();
  const canEdit = hasRole('Super Admin', 'Inventory Manager');

  const loadData = async () => {
    const [pRes, cRes] = await Promise.all([api.get('/inventory/products'), api.get('/inventory/categories')]);
    setProducts(pRes.data.data);
    setCategories(cRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load inventory', 'error'));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/inventory/products', form);
      addToast('Product added.');
      setModalOpen(false);
      setForm({ name: '', category_id: '', purchase_price: '', selling_price: '', current_stock: 0, min_stock_level: 10, unit: 'pcs' });
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add product', 'error');
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/inventory/products/${adjustModal.id}/adjust`, adjustForm);
      addToast('Stock updated.');
      setAdjustModal(null);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Adjustment failed', 'error');
    }
  };

  const columns = [
    { key: 'sku', label: 'SKU' },
    { key: 'name', label: 'Product Name' },
    { key: 'category_name', label: 'Category' },
    { key: 'purchase_price', label: 'Cost', render: (r) => `₹${Number(r.purchase_price).toLocaleString('en-IN')}` },
    { key: 'selling_price', label: 'Price', render: (r) => `₹${Number(r.selling_price).toLocaleString('en-IN')}` },
    {
      key: 'current_stock',
      label: 'Stock',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${r.current_stock <= r.min_stock_level ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#22C55E]/15 text-[#22C55E]'}`}>
          {r.current_stock} {r.unit}
        </span>
      ),
    },
    ...(canEdit
      ? [
          {
            key: 'actions',
            label: 'Stock',
            sortable: false,
            render: (r) => (
              <button onClick={() => setAdjustModal(r)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#06B6D4] text-xs">
                <ArrowUpDown className="w-3.5 h-3.5" /> Adjust
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Inventory Management</h1>
          <p className="text-sm text-[#94A3B8]">Track products, stock levels, and low-stock alerts</p>
        </div>
        {canEdit && (
          <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        )}
      </div>

      <DataTable columns={columns} data={products} searchPlaceholder="Search products or SKU..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add New Product">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Product Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Category</label>
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Purchase Price</label>
              <input type="number" required value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Selling Price</label>
              <input type="number" required value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Initial Stock</label>
              <input type="number" required value={form.current_stock} onChange={(e) => setForm({ ...form, current_stock: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Min Stock Alert</label>
              <input type="number" required value={form.min_stock_level} onChange={(e) => setForm({ ...form, min_stock_level: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Save Product
          </button>
        </form>
      </Modal>

      <Modal isOpen={!!adjustModal} onClose={() => setAdjustModal(null)} title={`Adjust Stock: ${adjustModal?.name}`}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Adjustment Type</label>
            <select value={adjustForm.movement_type} onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="in">Stock In (+)</option>
              <option value="out">Stock Out (-)</option>
              <option value="adjustment">Set Exact Stock</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Quantity</label>
            <input type="number" min={0} required value={adjustForm.quantity} onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Notes</label>
            <input value={adjustForm.notes} onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#06B6D4] hover:bg-[#0891B2] text-white text-sm font-semibold">
            Update Stock
          </button>
        </form>
      </Modal>
    </div>
  );
}
