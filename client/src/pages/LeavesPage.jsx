import { useEffect, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function LeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ employee_id: '', leave_type: 'casual', start_date: '', end_date: '', reason: '' });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lRes, eRes] = await Promise.all([api.get('/hr/leaves'), api.get('/hr/employees')]);
      setLeaves(lRes.data.data);
      setEmployees(eRes.data.data);
    } catch {
      addToast('Failed to load leaves', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await api.post('/hr/leaves', form);
      addToast('Leave application submitted', 'success');
      setModalOpen(false);
      setForm({ employee_id: '', leave_type: 'casual', start_date: '', end_date: '', reason: '' });
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error submitting leave', 'error');
    }
  };

  const handleReview = async (id, status) => {
    try {
      await api.put(`/hr/leaves/${id}/review`, { status });
      addToast(`Leave ${status}`, 'success');
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Review failed', 'error');
    }
  };

  const columns = [
    { header: 'Employee', accessor: 'employee_name' },
    { header: 'Type', accessor: 'leave_type', render: (r) => <span className="uppercase text-xs">{r.leave_type}</span> },
    { header: 'From', accessor: 'start_date', render: (r) => new Date(r.start_date).toLocaleDateString() },
    { header: 'To', accessor: 'end_date', render: (r) => new Date(r.end_date).toLocaleDateString() },
    { header: 'Days', accessor: 'days_count' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium uppercase ${
          r.status === 'approved' ? 'bg-[#22C55E]/15 text-[#22C55E]' :
          r.status === 'rejected' ? 'bg-[#EF4444]/15 text-[#EF4444]' :
          'bg-[#F59E0B]/15 text-[#F59E0B]'
        }`}>
          {r.status}
        </span>
      ),
    },
    {
      header: 'Actions',
      sortable: false,
      render: (r) => r.status === 'pending' ? (
        <div className="flex items-center gap-2">
          <button onClick={() => handleReview(r.id, 'approved')} className="p-1.5 rounded-lg bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25">
            <Check className="w-4 h-4" />
          </button>
          <button onClick={() => handleReview(r.id, 'rejected')} className="p-1.5 rounded-lg bg-[#EF4444]/15 text-[#EF4444] hover:bg-[#EF4444]/25">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Leave Management</h2>
          <p className="text-sm text-[#94A3B8]">Apply and approve employee leave requests</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Apply Leave
        </button>
      </div>

      <DataTable columns={columns} data={leaves} loading={loading} searchPlaceholder="Search leaves..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Apply for Leave">
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Employee</label>
            <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Employee</option>
              {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Leave Type</label>
            <select value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="annual">Annual</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Start Date</label>
              <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">End Date</label>
              <input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Reason</label>
            <textarea required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Submit Request
          </button>
        </form>
      </Modal>
    </div>
  );
}
