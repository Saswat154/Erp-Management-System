import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    attendance_date: new Date().toISOString().split('T')[0],
    status: 'present',
    check_in: '09:00',
    check_out: '18:00',
    notes: '',
  });
  const { addToast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [aRes, eRes] = await Promise.all([api.get('/hr/attendance'), api.get('/hr/employees')]);
      setRecords(aRes.data.data);
      setEmployees(eRes.data.data);
    } catch {
      addToast('Failed to load attendance', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleMark = async (e) => {
    e.preventDefault();
    try {
      await api.post('/hr/attendance', form);
      addToast('Attendance recorded', 'success');
      setModalOpen(false);
      fetchData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error marking attendance', 'error');
    }
  };

  const columns = [
    { header: 'Date', accessor: 'attendance_date', render: (r) => new Date(r.attendance_date).toLocaleDateString() },
    { header: 'Employee', accessor: 'employee_name' },
    { header: 'Code', accessor: 'employee_code' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => (
        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium uppercase ${
          r.status === 'present' ? 'bg-[#22C55E]/15 text-[#22C55E]' :
          r.status === 'absent' ? 'bg-[#EF4444]/15 text-[#EF4444]' :
          'bg-[#F59E0B]/15 text-[#F59E0B]'
        }`}>
          {r.status}
        </span>
      ),
    },
    { header: 'Check In', accessor: 'check_in', render: (r) => r.check_in || '—' },
    { header: 'Check Out', accessor: 'check_out', render: (r) => r.check_out || '—' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Attendance</h2>
          <p className="text-sm text-[#94A3B8]">Track daily employee check-ins and status</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="px-4 py-2 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium flex items-center gap-2">
          <Plus className="w-4 h-4" /> Mark Attendance
        </button>
      </div>

      <DataTable columns={columns} data={records} loading={loading} searchPlaceholder="Search attendance..." />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Mark Attendance">
        <form onSubmit={handleMark} className="space-y-4">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Employee</label>
            <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
              <option value="">Select Employee</option>
              {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.employee_code})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Date</label>
              <input type="date" required value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm">
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
                <option value="absent">Absent</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Check In</label>
              <input type="time" value={form.check_in} onChange={(e) => setForm({ ...form, check_in: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Check Out</label>
              <input type="time" value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value })} className="w-full px-3 py-2 bg-[#090D18] border border-slate-800 rounded-xl text-sm" />
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#6366F1] hover:bg-[#5558E6] rounded-xl text-sm font-medium">
            Save Attendance
          </button>
        </form>
      </Modal>
    </div>
  );
}
