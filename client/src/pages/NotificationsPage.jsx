import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const { addToast } = useToast();

  const loadData = () => api.get('/notifications').then((res) => setNotifications(res.data.data));

  useEffect(() => {
    loadData().catch(() => addToast('Failed to load notifications', 'error'));
  }, []);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    loadData();
  };

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    addToast('All notifications marked as read.');
    loadData();
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Notifications</h1>
          <p className="text-sm text-[#94A3B8]">System alerts, low-stock warnings, and workflow updates</p>
        </div>
        <button onClick={markAll} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#141C2E] border border-slate-800 hover:bg-slate-800 text-sm text-[#06B6D4]">
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-8 text-center text-[#94A3B8]">
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`p-4 rounded-2xl border transition-colors cursor-pointer flex items-start gap-4 ${
                n.is_read ? 'bg-[#141C2E]/60 border-slate-800/60' : 'bg-[#19243A] border-[#6366F1]/40'
              }`}
            >
              <div className="p-2.5 rounded-xl bg-[#6366F1]/15 text-[#6366F1]">
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">{n.title}</h3>
                  <span className="text-xs text-[#94A3B8]">{new Date(n.created_at).toLocaleString()}</span>
                </div>
                <p className="text-sm text-[#94A3B8] mt-1">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
