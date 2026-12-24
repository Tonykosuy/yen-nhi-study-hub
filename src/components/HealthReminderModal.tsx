import { useEffect, useState } from 'react';
import { Bell, Droplets, Pill, Plus, Trash2, X } from 'lucide-react';
import type { CycleSettings, HealthReminder, HealthReminderType } from '../types/study';
import { formatLitersVi } from '../utils/cycleEngine';

interface HealthReminderModalProps {
  open: boolean;
  focusType?: HealthReminderType;
  reminders: HealthReminder[];
  settings: CycleSettings;
  onClose: () => void;
  onUpsertReminder: (r: HealthReminder) => void;
  onDeleteReminder: (id: string) => void;
  onUpdateSettings: (patch: Partial<CycleSettings>) => void;
}

const TYPE_META: Record<HealthReminderType, { label: string; emoji: string; color: string }> = {
  oc: { label: 'Thuốc tránh thai (OC)', emoji: '💊', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  other_med: { label: 'Thuốc khác', emoji: '🧪', color: 'bg-violet-50 text-violet-700 border-violet-200' },
  water: { label: 'Uống nước', emoji: '💧', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  period: { label: 'Trước kỳ kinh', emoji: '🩸', color: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function HealthReminderModal({
  open,
  focusType = 'oc',
  reminders,
  settings,
  onClose,
  onUpsertReminder,
  onDeleteReminder,
  onUpdateSettings,
}: HealthReminderModalProps) {
  const [newType, setNewType] = useState<HealthReminderType>(focusType);
  const [newLabel, setNewLabel] = useState('');
  const [newTime, setNewTime] = useState('21:00');
  const [waterGoalInput, setWaterGoalInput] = useState(String((settings.waterGoalMl || 2250) / 1000));
  const [cupMlInput, setCupMlInput] = useState(String(settings.waterCupMl || 250));
  const [alertDaysInput, setAlertDaysInput] = useState(String(settings.periodAlertDaysBefore ?? 2));

  useEffect(() => {
    if (open) {
      setNewType(focusType);
      setWaterGoalInput(String((settings.waterGoalMl || 2250) / 1000));
      setCupMlInput(String(settings.waterCupMl || 250));
      setAlertDaysInput(String(settings.periodAlertDaysBefore ?? 2));
    }
  }, [open, focusType, settings.waterGoalMl, settings.waterCupMl, settings.periodAlertDaysBefore]);

  if (!open) return null;

  const handleAddReminder = () => {
    const clean = newLabel.trim() || TYPE_META[newType].label;
    onUpsertReminder({
      id: `rem-${Date.now().toString(36)}`,
      type: newType,
      label: clean,
      time: newTime || '21:00',
      enabled: true,
      daysOfWeek: [],
      updatedAt: new Date().toISOString(),
    });
    setNewLabel('');
  };

  const handleSaveWaterSettings = () => {
    const goalL = parseFloat(waterGoalInput.replace(',', '.'));
    const cupMl = parseInt(cupMlInput, 10);
    const alertDays = parseInt(alertDaysInput, 10);
    onUpdateSettings({
      waterGoalMl: Number.isFinite(goalL) && goalL >= 0.5 && goalL <= 6 ? Math.round(goalL * 1000) : 2250,
      waterCupMl: Number.isFinite(cupMl) && cupMl >= 50 && cupMl <= 1000 ? cupMl : 250,
      periodAlertDaysBefore: Number.isFinite(alertDays) && alertDays >= 0 && alertDays <= 7 ? alertDays : 2,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-rose-950/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[1.75rem] border-2 border-pink-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 animate-pop-in">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-pink-500" />
            <h3 className="font-display font-bold text-xl text-rose-900">
              Lời nhắc & cài đặt
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hydration & Period alert settings */}
        <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-4 space-y-3">
          <div className="font-display font-bold text-sm text-sky-900 flex items-center gap-1.5">
            <Droplets className="w-4 h-4 text-sky-500" />
            Mục tiêu nước uống & cảnh báo kỳ kinh
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <label className="space-y-1 text-[11px] font-bold text-sky-800">
              Mục tiêu (Lít)
              <input
                type="number"
                step="0.25"
                min="0.5"
                max="6"
                value={waterGoalInput}
                onChange={(e) => setWaterGoalInput(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold focus:outline-none focus:border-sky-400"
              />
            </label>
            <label className="space-y-1 text-[11px] font-bold text-sky-800">
              1 lần bấm (ml)
              <input
                type="number"
                step="50"
                min="50"
                max="1000"
                value={cupMlInput}
                onChange={(e) => setCupMlInput(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold focus:outline-none focus:border-sky-400"
              />
            </label>
            <label className="space-y-1 text-[11px] font-bold text-rose-800">
              Báo trước kỳ (ngày)
              <input
                type="number"
                min="0"
                max="7"
                value={alertDaysInput}
                onChange={(e) => setAlertDaysInput(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-white border border-pink-200 text-xs font-semibold focus:outline-none focus:border-pink-400"
              />
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-sky-700">
              Hiện tại: <strong>{formatLitersVi(settings.waterGoalMl || 2250)} L/ngày</strong> ({Math.round((settings.waterGoalMl || 2250) / (settings.waterCupMl || 250))} cốc)
            </span>
            <button
              type="button"
              onClick={handleSaveWaterSettings}
              className="cute-btn bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl cursor-pointer"
            >
              Lưu mục tiêu
            </button>
          </div>
        </div>

        {/* Add new reminder */}
        <div className="rounded-2xl bg-pink-50/60 border border-pink-200 p-4 space-y-2.5">
          <div className="font-display font-bold text-sm text-rose-900 flex items-center gap-1.5">
            <Pill className="w-4 h-4 text-pink-500" />
            Thêm lời nhắc hằng ngày
          </div>
          <div className="grid sm:grid-cols-[1fr_auto] gap-2">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as HealthReminderType)}
              className="px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-semibold focus:outline-none"
            >
              <option value="oc">💊 Thuốc tránh thai (OC)</option>
              <option value="other_med">🧪 Thuốc khác (ngoài OC)</option>
              <option value="water">💧 Nhắc uống nước</option>
              <option value="period">🩸 Nhắc sắp tới kỳ kinh</option>
            </select>
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-bold focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Nội dung nhắc (vd: Uống thuốc đúng giờ nha em 💖)"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs focus:outline-none focus:border-pink-400"
            />
            <button
              type="button"
              onClick={handleAddReminder}
              className="cute-btn inline-flex items-center gap-1 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm
            </button>
          </div>
        </div>

        {/* Existing reminders */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-rose-700">
            Danh sách lời nhắc ({reminders.length})
          </div>
          {reminders.length === 0 ? (
            <p className="text-xs text-rose-500/80 italic">Chưa có lời nhắc nào.</p>
          ) : (
            reminders.map((r) => {
              const meta = TYPE_META[r.type] || TYPE_META.oc;
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 bg-white border border-pink-100 rounded-2xl px-3.5 py-2.5 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.color}`}>
                        {meta.emoji} {r.time}
                      </span>
                      <span className="text-xs font-bold text-rose-900 truncate">{r.label}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpsertReminder({ ...r, enabled: !r.enabled })}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer border transition-all ${
                        r.enabled
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {r.enabled ? 'Bật' : 'Tắt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(r.id)}
                      className="p-1.5 text-rose-300 hover:text-rose-500 cursor-pointer"
                      title="Xóa lời nhắc"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
