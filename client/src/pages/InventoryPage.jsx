import { useEffect, useState } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ movement_type: 'in', quantity: 1, notes: '' });
  const [form, setForm] = useState({ name: '', category_id: '', purchase_price: '', selling_price: '', current_stock: 0, min_stock_level: 10, unit: 'pcs' });
  const { addToast } = useToast();
  const { user } = useAuth();
  const canEdit = ['Super Admin', 'Inventory Manager'].includes(user?.role);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([api.get('/inventory/products'), api.get('/inventory/categories')]);
      setProducts(pRes.data.data);
      setCategories(cRes.data.data);
    } catch {
      addToast('Failed to load inventory', 'error');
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
      await api.post('/inventory/products', form);
      addToast('Product added', 'success');
      setModalOpen(false);
      setForm({ name: '', category_id: '', purchase_price: '', selling_price: '', current_stock: 0, min_stock_level: 10, unit: 'pcs' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error adding product', 'error');
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/inventory/products/${adjustModal.id}/adjust-stock`, adjustForm);
      addToast('Stock adjusted', 'success');
      setAdjustModal(null);
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Adjustment failed', 'error');
    }
  };

  const columns = [
    { header: 'SKU', accessor: 'sku' },
    { header: 'Product Name', accessor: 'name' },
    { header: 'Category', accessor: 'category_name', render: (r) => r.category_name || '—' },
    { header: 'Purchase', accessor: 'purchase_price', render: (r) => `₹${Number(r.purchase_price).toLocaleString()}` },
    { header: 'Selling', accessor: 'selling_price', render: (r) => `₹${Number(r.selling_price).toLocaleString()}` },
    {
      header: 'Stock',
      accessor: 'current_stock',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${r.current_stock <= r.min_stock_level ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#22C55E]/15 text-[#22C55E]'}`}>
          {r.current_stock} {r.unit}
        </span>
      ),
    },
    ...(canEdit ? [{
      header: 'Actions',
      sortable: false,
      render: (r) => (
        <button onClick={() => setAdjustModal(r)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-[#06B6D4] flex items-center gap-1">
          <SlidersHorizontal className="w-3.5 h-3.5" /> Adjust
        </button>
      ),
    }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Inventory</h2>
          <p className="text-sm text-[#94A3B8]">Products, stock levels, and low-stock monitoring</p>
        </div>
        {canEdit && (
          <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        )}
      </div>

      <DataTable columns={columns} data={products} loading={loading} searchPlaceholder="Search products or SKU..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Product">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Product Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Category</label>
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Purchase Price</label>
              <input type="number" required value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Selling Price</label>
              <input type="number" required value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Initial Stock</label>
              <input type="number" value={form.current_stock} onChange={(e) => setForm({ ...form, current_stock: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Min Level</label>
              <input type="number" value={form.min_stock_level} onChange={(e) => setForm({ ...form, min_stock_level: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Unit</label>
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Product
          </button>
        </form>
      </Modal>

      <Modal isOpen={!!adjustModal} onClose={() => setAdjustModal(null)} title={`Adjust Stock: ${adjustModal?.name}`}>
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Movement Type</label>
            <select value={adjustForm.movement_type} onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="in">Stock In (+)</option>
              <option value="out">Stock Out (-)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Quantity</label>
            <input type="number" min="1" required value={adjustForm.quantity} onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Notes</label>
            <input value={adjustForm.notes} onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#06B6D4] text-slate-950 font-semibold rounded-xl text-sm">
            Apply Adjustment
          </button>
        </form>
      </Modal>
    </div>
  );
}
