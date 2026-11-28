import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

function formatIST(now: Date) {
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
    .format(now)
    .toUpperCase();

  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
  }).format(now);

  return { time, date };
}

export function LiveISTClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { time, date } = formatIST(now);

  return (
    <div
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs transition-colors dark:border-[#263247] dark:bg-[#111827]"
      title="Indian Standard Time (Asia/Kolkata)"
    >
      <Clock className="h-3.5 w-3.5 shrink-0 text-[#EA580C] dark:text-[#F97316]" />
      <div className="flex items-baseline gap-1.5 leading-none">
        <span className="font-mono text-[11px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
          {time}
        </span>
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#EA580C] dark:text-[#F97316]">
          IST
        </span>
        <span className="hidden xl:inline text-[10px] font-medium text-slate-500 dark:text-[#CBD5E1] border-l border-slate-300 dark:border-[#263247] pl-1.5 whitespace-nowrap">
          {date}
        </span>
      </div>
    </div>
  );
}
