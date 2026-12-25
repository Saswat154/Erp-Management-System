import { useEffect, useState } from 'react';
import api from '../services/api';
import DataTable from '../components/common/DataTable';
import { useToast } from '../context/ToastContext';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const { addToast } = useToast();

  useEffect(() => {
    api
      .get('/notifications/audit-logs')
      .then((res) => setLogs(res.data.data))
      .catch(() => addToast('Failed to load audit logs', 'error'));
  }, []);

  const columns = [
    { key: 'created_at', label: 'Timestamp', render: (r) => new Date(r.created_at).toLocaleString() },
    { key: 'user_name', label: 'User' },
    { key: 'action', label: 'Action', render: (r) => <span className="px-2 py-0.5 rounded bg-[#6366F1]/15 text-[#6366F1] text-xs font-medium">{r.action}</span> },
    { key: 'entity_type', label: 'Entity' },
    { key: 'details', label: 'Details' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Audit Logs</h1>
        <p className="text-sm text-[#94A3B8]">Security and activity trail across all ERP operations</p>
      </div>
      <DataTable columns={columns} data={logs} searchPlaceholder="Search audit logs..." />
    </div>
  );
}
