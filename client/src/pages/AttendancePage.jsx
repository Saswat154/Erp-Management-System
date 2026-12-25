import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import { useToast } from '../context/ToastContext';

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    attendance_date: new Date().toISOString().slice(0, 10),
    status: 'present',
    check_in: '09:00',
    check_out: '18:00',
    notes: '',
  });
  const { addToast } = useToast();

  const loadData = async () => {
    const [aRes, eRes] = await Promise.all([api.get('/attendance'), api.get('/employees')]);
    setRecords(aRes.data.data);
    setEmployees(eRes.data.data);
  };

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load attendance', 'error'));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/attendance', form);
      addToast('Attendance recorded.');
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to mark attendance', 'error');
    }
  };

  const columns = [
    { key: 'attendance_date', label: 'Date', render: (r) => new Date(r.attendance_date).toLocaleDateString() },
    { key: 'employee_code', label: 'Emp ID' },
    { key: 'employee_name', label: 'Employee' },
    { key: 'department_name', label: 'Department' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize ${
          r.status === 'present' ? 'bg-[#22C55E]/15 text-[#22C55E]' :
          r.status === 'absent' ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-[#F59E0B]/15 text-[#F59E0B]'
        }`}>
          {r.status.replace('_', ' ')}
        </span>
      ),
    },
    { key: 'check_in', label: 'Check In' },
    { key: 'check_out', label: 'Check Out' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Attendance</h1>
          <p className="text-sm text-[#94A3B8]">Track daily employee attendance and work hours</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-medium">
          <Plus className="w-4 h-4" /> Mark Attendance
        </button>
      </div>

      <DataTable columns={columns} data={records} searchPlaceholder="Search attendance..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Mark Attendance">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Employee</label>
            <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
              <option value="">Select Employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.employee_code})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Date</label>
              <input type="date" required value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white">
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Check In</label>
              <input type="time" value={form.check_in} onChange={(e) => setForm({ ...form, check_in: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Check Out</label>
              <input type="time" value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm text-white" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#6366F1] hover:bg-[#5558E6] text-white text-sm font-semibold">
            Save Attendance
          </button>
        </form>
      </Modal>
    </div>
  );
}
