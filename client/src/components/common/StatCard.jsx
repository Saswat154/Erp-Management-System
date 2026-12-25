export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'bg-[#6366F1]/15 text-[#6366F1] border-[#6366F1]/30',
    cyan: 'bg-[#06B6D4]/15 text-[#06B6D4] border-[#06B6D4]/30',
    green: 'bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30',
    amber: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30',
    red: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30',
  };

  return (
    <div className="bg-[#141C2E] border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">{title}</p>
          <p className="text-2xl font-bold text-[#F8FAFC] mt-2">{value}</p>
          {subtitle && <p className="text-xs text-[#94A3B8] mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl border ${accentMap[accent] || accentMap.indigo}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
