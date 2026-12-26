import { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const fetchNotifs = () => {
    setLoading(true);
    api.get('/system/notifications')
      .then((res) => setNotifications(res.data.data))
      .catch(() => addToast('Failed to load notifications', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/system/notifications/${id}/read`);
      fetchNotifs();
    } catch {
      addToast('Failed to update notification', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold">Notifications</h2>
        <p className="text-sm text-[#94A3B8]">System alerts, low-stock warnings, and workflow updates</p>
      </div>

      {loading ? (
        <p className="text-[#94A3B8]">Loading...</p>
      ) : notifications.length === 0 ? (
        <div className="bg-[#141C2E] border border-slate-800 rounded-2xl p-8 text-center text-[#94A3B8]">
          No notifications found.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border flex items-start justify-between gap-4 ${
                n.is_read ? 'bg-[#141C2E]/60 border-slate-800/60 opacity-75' : 'bg-[#141C2E] border-[#6366F1]/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#19243A] text-[#06B6D4] mt-0.5">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#F8FAFC]">{n.title}</h4>
                  <p className="text-xs text-[#94A3B8] mt-1">{n.message}</p>
                  <p className="text-[11px] text-slate-500 mt-1.5">{new Date(n.created_at).toLocaleString()}</p>
                </div>
              </div>
              {!n.is_read && (
                <button
                  onClick={() => markRead(n.id)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-[#22C55E] flex items-center gap-1 shrink-0"
                >
                  <Check className="w-3.5 h-3.5" /> Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
