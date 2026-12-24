import { memo, useEffect, useState } from 'react';

interface LiveCountdownProps {
  deadlineMs: number;
  format?: 'mmss' | 'hms';
  className?: string;
}

function formatMMSSLocal(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function formatHMSLocal(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h}g ${String(m).padStart(2, '0')}p ${String(r).padStart(2, '0')}s`;
}

export const LiveCountdown = memo(function LiveCountdown({
  deadlineMs,
  format = 'mmss',
  className,
}: LiveCountdownProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [deadlineMs]);

  const secLeft = Math.max(0, Math.round((deadlineMs - nowMs) / 1000));
  if (format === 'hms') {
    return (
      <span className={className}>
        {secLeft > 0 ? `Còn ${formatHMSLocal(secLeft)}` : 'Tới giờ gửi ảnh rồi!'}
      </span>
    );
  }
  return <span className={className}>{formatMMSSLocal(secLeft)}</span>;
});
