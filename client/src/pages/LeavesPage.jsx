import { useEffect, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function LeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    leave_type: 'casual',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const { addToast } = useToast();

  const loadData = async () => {
    const [lRes, eRes] = await Promise.all([api.get('/leaves'), api.get('/employees')]);
    setLeaves(lRes.data.data);
    setEmployees(eRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load leaves', 'error'));
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leaves', form);
      addToast('Leave application submitted.');
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Submission failed', 'error');
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await api.patch(`/leaves/${id}/status`, { status });
      addToast(`Leave ${status}.`);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const columns = [
    { key: 'employee_name', label: 'Employee' },
    { key: 'leave_type', label: 'Type', render: (r) => <span className="capitalize">{r.leave_type}</span> },
    { key: 'start_date', label: 'From', render: (r) => new Date(r.start_date).toLocaleDateString() },
    { key: 'end_date', label: 'To', render: (r) => new Date(r.end_date).toLocaleDateString() },
    { key: 'days_count', label: 'Days' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${
          r.status === 'approved' ? 'bg-[#22C55E]/15 text-[#22C55E]' :
          r.status === 'rejected' ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'
        }`}>
          {r.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (r) =>
        r.status === 'pending' ? (
          <div className="flex items-center gap-2">
            <button onClick={() => handleStatus(r.id, 'approved')} className="p-1.5 rounded-lg bg-[#22C55E]/20 text-[#22C55E] hover:bg-[#22C55E]/30">
              <Check className="w-4 h-4" />
            </button>
            <button onClick={() => handleStatus(r.id, 'rejected')} className="p-1.5 rounded-lg bg-[#EF4444]/20 text-[#EF4444] hover:bg-[#EF4444]/30">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Leave Management</h1>
          <p className="text-sm text-[#94A3B8]">Review and approve employee leave requests</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Apply Leave
        </button>
      </div>

      <DataTable columns={columns} data={leaves} searchPlaceholder="Search leaves..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Apply for Leave">
        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Employee</label>
            <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="">Select Employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Leave Type</label>
            <select value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="earned">Earned</option>
              <option value="unpaid">Unpaid</option>
              <option value="maternity">Maternity</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Start Date</label>
              <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">End Date</label>
              <input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Reason</label>
            <textarea required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" rows={3} />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Submit Request
          </button>
        </form>
      </Modal>
    </div>
  );
}
