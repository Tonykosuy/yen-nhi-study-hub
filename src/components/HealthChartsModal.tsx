import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Droplets, Scale, Thermometer, X } from 'lucide-react';
import type { CyclePeriod, CycleSettings, DailyHealthLog } from '../types/study';
import {
  addDays,
  computeCycleStats,
  formatLitersVi,
  formatNumberVi,
  formatShortDateVi,
} from '../utils/cycleEngine';
import { todayKey } from '../hooks/useStudyStore';

export type HealthChartMetric = 'weight' | 'bbt' | 'water' | 'cycles';

interface HealthChartsPanelProps {
  metric: HealthChartMetric;
  onChangeMetric?: (m: HealthChartMetric) => void;
  dailyLogs: Record<string, DailyHealthLog>;
  periods: CyclePeriod[];
  settings: CycleSettings;
}

export function HealthChartsPanel({
  metric,
  onChangeMetric,
  dailyLogs,
  periods,
  settings,
}: HealthChartsPanelProps) {
  const [rangeDays, setRangeDays] = useState<30 | 90 | 0>(30);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const today = todayKey();
  const cutoff = rangeDays > 0 ? addDays(today, -rangeDays) : '';
  const stats = useMemo(() => computeCycleStats(periods, settings), [periods, settings]);

  const seriesPoints = useMemo(() => {
    const entries = Object.values(dailyLogs)
      .filter((l) => !cutoff || l.date >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (metric === 'weight') {
      return entries
        .filter((l) => typeof l.weightKg === 'number' && Number.isFinite(l.weightKg))
        .map((l) => ({ date: l.date, value: l.weightKg! }));
    }
    if (metric === 'bbt') {
      return entries
        .filter((l) => typeof l.bbtCelsius === 'number' && Number.isFinite(l.bbtCelsius))
        .map((l) => ({ date: l.date, value: l.bbtCelsius! }));
    }
    return [];
  }, [dailyLogs, cutoff, metric]);

  const waterBars = useMemo(() => {
    const bars: { date: string; ml: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(today, -i);
      bars.push({ date: d, ml: dailyLogs[d]?.waterMl || 0 });
    }
    return bars;
  }, [dailyLogs, today]);

  const renderLineChart = (unit: string, color: string, decimals: number) => {
    if (seriesPoints.length === 0) {
      return (
        <div className="rounded-2xl bg-rose-50/50 border-2 border-dashed border-pink-200 p-8 text-center text-xs text-rose-600">
          Chưa có dữ liệu {metric === 'weight' ? 'cân nặng' : 'nhiệt độ cơ bản'} trong khoảng thời gian này.
          <br />
          Hãy ghi nhận trong tab <strong>Ghi nhận</strong> để biểu đồ tự vẽ đường xu hướng nhé!
        </div>
      );
    }

    const values = seriesPoints.map((p) => p.value);
    const minRaw = Math.min(...values);
    const maxRaw = Math.max(...values);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const pad = Math.max(metric === 'bbt' ? 0.15 : 0.6, (maxRaw - minRaw) * 0.25);
    const minV = minRaw - pad;
    const maxV = maxRaw + pad;

    const W = 560;
    const H = 220;
    const PL = 46;
    const PR = 18;
    const PT = 22;
    const PB = 34;
    const chartW = W - PL - PR;
    const chartH = H - PT - PB;

    const xOf = (idx: number) =>
      seriesPoints.length === 1
        ? PL + chartW / 2
        : PL + (idx / (seriesPoints.length - 1)) * chartW;
    const yOf = (val: number) => PT + chartH - ((val - minV) / (maxV - minV || 1)) * chartH;

    const pathD = seriesPoints
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(pt.value).toFixed(1)}`)
      .join(' ');

    const areaD =
      seriesPoints.length > 1
        ? `${pathD} L ${xOf(seriesPoints.length - 1).toFixed(1)} ${(PT + chartH).toFixed(1)} L ${xOf(0).toFixed(1)} ${(PT + chartH).toFixed(1)} Z`
        : '';

    const coverlineY = yOf(avg);
    const activePt = hoveredIdx !== null ? seriesPoints[hoveredIdx] : seriesPoints[seriesPoints.length - 1];

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-rose-50/70 border border-pink-100 p-2.5">
            <div className="text-[10px] font-bold text-rose-500 uppercase">Thấp nhất</div>
            <div className="font-display font-bold text-base text-rose-900">
              {formatNumberVi(minRaw, decimals)} {unit}
            </div>
          </div>
          <div className="rounded-xl bg-violet-50/70 border border-violet-100 p-2.5">
            <div className="text-[10px] font-bold text-violet-500 uppercase">Trung bình</div>
            <div className="font-display font-bold text-base text-violet-900">
              {formatNumberVi(avg, decimals)} {unit}
            </div>
          </div>
          <div className="rounded-xl bg-pink-50/70 border border-pink-100 p-2.5">
            <div className="text-[10px] font-bold text-pink-500 uppercase">Cao nhất</div>
            <div className="font-display font-bold text-base text-pink-900">
              {formatNumberVi(maxRaw, decimals)} {unit}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-pink-100 p-3 overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[300px] h-auto select-none">
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((t) => {
              const y = PT + chartH * (1 - t);
              const val = minV + (maxV - minV) * t;
              return (
                <g key={t}>
                  <line x1={PL} y1={y} x2={W - PR} y2={y} stroke="#fce7f3" strokeDasharray="4 4" />
                  <text x={PL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#9f7a8b">
                    {formatNumberVi(val, decimals)}
                  </text>
                </g>
              );
            })}

            {/* Coverline (average) for BBT */}
            {metric === 'bbt' && (
              <line
                x1={PL}
                y1={coverlineY}
                x2={W - PR}
                y2={coverlineY}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
            )}

            {/* Area */}
            {areaD && <path d={areaD} fill={color} fillOpacity="0.12" />}

            {/* Line */}
            <path d={pathD} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

            {/* Points */}
            {seriesPoints.map((pt, i) => {
              const isActive = activePt?.date === pt.date;
              return (
                <g
                  key={pt.date}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onClick={() => setHoveredIdx(i)}
                  className="cursor-pointer"
                >
                  <circle cx={xOf(i)} cy={yOf(pt.value)} r={12} fill="transparent" />
                  <circle
                    cx={xOf(i)}
                    cy={yOf(pt.value)}
                    r={isActive ? 6 : 4}
                    fill="#fff"
                    stroke={color}
                    strokeWidth={isActive ? 3 : 2.2}
                  />
                  {(seriesPoints.length <= 10 || i === 0 || i === seriesPoints.length - 1 || i % Math.ceil(seriesPoints.length / 6) === 0) && (
                    <text
                      x={xOf(i)}
                      y={H - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#9f7a8b"
                    >
                      {formatShortDateVi(pt.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {activePt && (
            <div className="mt-1 text-center text-xs font-semibold text-rose-700">
              Ngày {formatShortDateVi(activePt.date)}:{' '}
              <span className="font-bold text-rose-900">
                {formatNumberVi(activePt.value, decimals)} {unit}
              </span>
              {metric === 'bbt' && ' • Đường cam đứt là nhiệt độ trung bình (coverline)'}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderWaterChart = () => {
    const goal = settings.waterGoalMl || 2250;
    const maxMl = Math.max(goal, ...waterBars.map((b) => b.ml), 1000);
    const hitDays = waterBars.filter((b) => b.ml >= goal).length;
    const avgMl = Math.round(waterBars.reduce((s, b) => s + b.ml, 0) / waterBars.length);

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-2.5">
            <div className="text-[10px] font-bold text-sky-500 uppercase">Mục tiêu</div>
            <div className="font-display font-bold text-base text-sky-900">
              {formatLitersVi(goal)} L
            </div>
          </div>
          <div className="rounded-xl bg-teal-50/70 border border-teal-100 p-2.5">
            <div className="text-[10px] font-bold text-teal-600 uppercase">TB 14 ngày</div>
            <div className="font-display font-bold text-base text-teal-900">
              {formatLitersVi(avgMl)} L
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-2.5">
            <div className="text-[10px] font-bold text-emerald-600 uppercase">Ngày đạt</div>
            <div className="font-display font-bold text-base text-emerald-900">
              {hitDays}/14
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-sky-100 p-4">
          <div className="relative h-44 flex items-end gap-1.5 sm:gap-2">
            {/* Goal line */}
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-sky-400 pointer-events-none"
              style={{ bottom: `${Math.min(100, (goal / maxMl) * 100)}%` }}
            >
              <span className="absolute right-0 -top-4 text-[10px] font-bold text-sky-600 bg-white/90 px-1 rounded">
                {formatLitersVi(goal)} L
              </span>
            </div>
            {waterBars.map((b) => {
              const pct = Math.min(100, (b.ml / maxMl) * 100);
              const reached = b.ml >= goal;
              return (
                <div key={b.date} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      reached
                        ? 'bg-gradient-to-t from-sky-500 to-teal-400'
                        : b.ml > 0
                          ? 'bg-gradient-to-t from-sky-300 to-sky-200'
                          : 'bg-sky-50'
                    }`}
                    style={{ height: `${Math.max(4, pct)}%` }}
                    title={`${formatShortDateVi(b.date)}: ${formatLitersVi(b.ml)} L`}
                  />
                  <span className="text-[9px] text-sky-700/70 mt-1">
                    {b.date.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderCyclesChart = () => {
    const withLen = stats.history.filter((h) => h.cycleLength);
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-rose-50/70 border border-pink-100 p-2.5">
            <div className="text-[10px] font-bold text-rose-500 uppercase">TB Chu kỳ</div>
            <div className="font-display font-bold text-base text-rose-900">
              {stats.avgCycleLength} ngày
            </div>
          </div>
          <div className="rounded-xl bg-pink-50/70 border border-pink-100 p-2.5">
            <div className="text-[10px] font-bold text-pink-500 uppercase">TB Hành kinh</div>
            <div className="font-display font-bold text-base text-pink-900">
              {stats.avgPeriodLength} ngày
            </div>
          </div>
          <div className="rounded-xl bg-violet-50/70 border border-violet-100 p-2.5">
            <div className="text-[10px] font-bold text-violet-500 uppercase">Độ đều</div>
            <div className="font-display font-bold text-xs sm:text-sm text-violet-900 leading-tight pt-1">
              {stats.regularityLabel}
            </div>
          </div>
        </div>

        {withLen.length === 0 ? (
          <div className="rounded-2xl bg-rose-50/50 border-2 border-dashed border-pink-200 p-6 text-center text-xs text-rose-600">
            Cần ghi nhận ít nhất <strong>2 kỳ kinh</strong> để app vẽ biểu đồ so sánh độ dài từng chu kỳ nhé!
          </div>
        ) : (
          <div className="rounded-2xl bg-white border border-pink-100 p-4 space-y-2.5">
            {withLen.map((item) => {
              const pct = Math.min(100, Math.round(((item.cycleLength || 28) / 45) * 100));
              const normal = (item.cycleLength || 28) >= 21 && (item.cycleLength || 28) <= 35;
              return (
                <div key={item.periodId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-rose-800">
                    <span>Bắt đầu {formatShortDateVi(item.startDate)}</span>
                    <span className={normal ? 'text-emerald-600' : 'text-amber-600'}>
                      {item.cycleLength} ngày {item.endDate ? `• Hành kinh ${item.periodLength} ngày` : ''}
                    </span>
                  </div>
                  <div className="h-3 bg-rose-50 rounded-full overflow-hidden border border-pink-100">
                    <div
                      className={`h-full rounded-full ${
                        normal
                          ? 'bg-gradient-to-r from-pink-400 to-rose-400'
                          : 'bg-gradient-to-r from-amber-400 to-orange-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {onChangeMetric && (
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'weight', label: 'Cân nặng', icon: Scale },
                { id: 'bbt', label: 'Nhiệt độ BBT', icon: Thermometer },
                { id: 'water', label: 'Nước uống', icon: Droplets },
                { id: 'cycles', label: 'Chu kỳ', icon: BarChart3 },
              ] as { id: HealthChartMetric; label: string; icon: typeof Scale }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = metric === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setHoveredIdx(null);
                    onChangeMetric(tab.id);
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                    active
                      ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white border-rose-400'
                      : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {(metric === 'weight' || metric === 'bbt') && (
          <div className="inline-flex bg-rose-50 rounded-full p-0.5 border border-pink-100 text-[11px] font-bold">
            {([30, 90, 0] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setHoveredIdx(null);
                  setRangeDays(r);
                }}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  rangeDays === r ? 'bg-white text-rose-800 shadow-sm' : 'text-rose-500'
                }`}
              >
                {r === 0 ? 'Tất cả' : `${r} ngày`}
              </button>
            ))}
          </div>
        )}
      </div>

      {metric === 'weight' && renderLineChart('kg', '#ec4899', 1)}
      {metric === 'bbt' && renderLineChart('°C', '#8b5cf6', 2)}
      {metric === 'water' && renderWaterChart()}
      {metric === 'cycles' && renderCyclesChart()}
    </div>
  );
}

interface HealthChartsModalProps {
  open: boolean;
  initialMetric: HealthChartMetric;
  onClose: () => void;
  dailyLogs: Record<string, DailyHealthLog>;
  periods: CyclePeriod[];
  settings: CycleSettings;
}

export function HealthChartsModal({
  open,
  initialMetric,
  onClose,
  dailyLogs,
  periods,
  settings,
}: HealthChartsModalProps) {
  const [metric, setMetric] = useState<HealthChartMetric>(initialMetric);

  useEffect(() => {
    if (open) setMetric(initialMetric);
  }, [open, initialMetric]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-rose-950/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[1.75rem] border-2 border-pink-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 animate-pop-in">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-xl text-rose-900">
            Biểu đồ theo dõi sức khỏe 📊
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <HealthChartsPanel
          metric={metric}
          onChangeMetric={setMetric}
          dailyLogs={dailyLogs}
          periods={periods}
          settings={settings}
        />
      </div>
    </div>
  );
}
