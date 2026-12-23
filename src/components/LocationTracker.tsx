import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import {
  CloudOff,
  ExternalLink,
  Heart,
  Loader2,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import type { PartnerLocation, SyncStatus, UserRole } from '../types/study';

interface LocationTrackerProps {
  locations: { nhi?: PartnerLocation; phuc?: PartnerLocation };
  role: UserRole;
  onUpdateLocation: (partner: UserRole, loc: PartnerLocation) => void;
  isSyncConfigured: boolean;
  syncStatus: SyncStatus;
  onPullSync: () => Promise<{ ok: boolean; message: string }>;
  onOpenSyncModal: () => void;
}

export function haversineKm(a: PartnerLocation, b: PartnerLocation): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=vi`,
      { headers: { 'Accept-Language': 'vi' } }
    );
    if (!res.ok) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const json = (await res.json()) as { display_name?: string };
    if (!json.display_name) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    // Shorten nicely
    return json.display_name.split(',').slice(0, 4).join(',').trim();
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

export function LocationTracker({
  locations,
  role,
  onUpdateLocation,
  isSyncConfigured,
  syncStatus,
  onPullSync,
  onOpenSyncModal,
}: LocationTrackerProps) {
  const [placeNote, setPlaceNote] = useState(locations[role]?.note || '');
  const [busy, setBusy] = useState(false);
  const [autoWatch, setAutoWatch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const watchIdRef = useRef<string | number | null>(null);
  const lastPushRef = useRef<number>(0);

  const savePosition = useCallback(
    async (lat: number, lng: number, accuracy?: number) => {
      const placeLabel = await reverseGeocode(lat, lng);
      onUpdateLocation(role, {
        lat,
        lng,
        accuracy,
        placeLabel,
        note: placeNote.trim() || undefined,
        updatedAt: new Date().toISOString(),
      });
      setError(null);
    },
    [onUpdateLocation, role, placeNote]
  );

  const requestAndShareOnce = async () => {
    setBusy(true);
    setError(null);
    try {
      if (Capacitor.isNativePlatform()) {
        const perm = await Geolocation.requestPermissions();
        if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
          setError('Bạn hãy cho phép quyền Vị trí trong cài đặt điện thoại để 2 đứa theo dõi nhau nhé!');
          setBusy(false);
          return;
        }
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
        });
        await savePosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      } else {
        if (!('geolocation' in navigator)) {
          setError('Trình duyệt này chưa hỗ trợ định vị GPS.');
          setBusy(false);
          return;
        }
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 10000,
          });
        });
        await savePosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
      }
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 1) {
        setError('Quyền vị trí bị từ chối. Bấm vào biểu tượng ổ khóa trên thanh địa chỉ / cài đặt app để bật quyền Vị trí nha!');
      } else {
        setError('Chưa lấy được vị trí GPS — kiểm tra kết nối mạng / GPS trên thiết bị nhé!');
      }
    } finally {
      setBusy(false);
    }
  };

  // Continuous live tracking
  useEffect(() => {
    if (!autoWatch) {
      if (watchIdRef.current !== null) {
        if (Capacitor.isNativePlatform() && typeof watchIdRef.current === 'string') {
          void Geolocation.clearWatch({ id: watchIdRef.current });
        } else if (typeof watchIdRef.current === 'number') {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = null;
      }
      return;
    }

    const startWatch = async () => {
      try {
        if (Capacitor.isNativePlatform()) {
          await Geolocation.requestPermissions();
          const id = await Geolocation.watchPosition(
            { enableHighAccuracy: true },
            (pos) => {
              if (!pos) return;
              const now = Date.now();
              if (now - lastPushRef.current < 40000) return;
              lastPushRef.current = now;
              void savePosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
            }
          );
          watchIdRef.current = id;
        } else if ('geolocation' in navigator) {
          const id = navigator.geolocation.watchPosition(
            (pos) => {
              const now = Date.now();
              if (now - lastPushRef.current < 40000) return;
              lastPushRef.current = now;
              void savePosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
            },
            () => setError('Không theo dõi liên tục được — hãy kiểm tra quyền vị trí nhé!'),
            { enableHighAccuracy: true }
          );
          watchIdRef.current = id;
        }
      } catch {
        setError('Chưa bật được theo dõi liên tục.');
        setAutoWatch(false);
      }
    };

    void startWatch();
    return () => {
      if (watchIdRef.current !== null) {
        if (Capacitor.isNativePlatform() && typeof watchIdRef.current === 'string') {
          void Geolocation.clearWatch({ id: watchIdRef.current });
        } else if (typeof watchIdRef.current === 'number') {
          navigator.geolocation.clearWatch(watchIdRef.current);
        }
        watchIdRef.current = null;
      }
    };
  }, [autoWatch, savePosition]);

  // Poll partner location from GitHub every 30s
  useEffect(() => {
    if (!isSyncConfigured) return;
    const t = window.setInterval(() => {
      void onPullSync();
    }, 30000);
    return () => window.clearInterval(t);
  }, [isSyncConfigured, onPullSync]);

  // Init Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [10.7769, 106.7009], // Ho Chi Minh City default center
      zoom: 12,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers & connecting line
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const makeIcon = (label: string, color: string, emoji: string) =>
      L.divIcon({
        className: 'custom-heart-marker',
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-90%);">
          <div style="background:${color};color:#fff;font-weight:700;font-size:12px;padding:4px 10px;border-radius:999px;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.22);white-space:nowrap;">${emoji} ${label}</div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};margin-top:-1px;"></div>
        </div>`,
        iconSize: [0, 0],
      });

    const pts: L.LatLngExpression[] = [];
    if (locations.nhi) {
      const p: L.LatLngExpression = [locations.nhi.lat, locations.nhi.lng];
      pts.push(p);
      L.marker(p, { icon: makeIcon('Nhi', '#ec4899', '💖') })
        .bindPopup(
          `<strong>💖 Yến Nhi</strong><br/>${locations.nhi.placeLabel || ''}${locations.nhi.note ? `<br/><em>"${locations.nhi.note}"</em>` : ''}`
        )
        .addTo(group);
    }
    if (locations.phuc) {
      const p: L.LatLngExpression = [locations.phuc.lat, locations.phuc.lng];
      pts.push(p);
      L.marker(p, { icon: makeIcon('Phúc', '#0ea5e9', '💙') })
        .bindPopup(
          `<strong>💙 Phúc</strong><br/>${locations.phuc.placeLabel || ''}${locations.phuc.note ? `<br/><em>"${locations.phuc.note}"</em>` : ''}`
        )
        .addTo(group);
    }

    if (pts.length === 2) {
      L.polyline(pts, {
        color: '#f472b6',
        weight: 4,
        dashArray: '8 8',
        opacity: 0.85,
      }).addTo(group);
      map.fitBounds(L.latLngBounds(pts), { padding: [55, 55], maxZoom: 15 });
    } else if (pts.length === 1) {
      map.setView(pts[0], 15);
    }
  }, [locations]);

  const distanceKm =
    locations.nhi && locations.phuc ? haversineKm(locations.nhi, locations.phuc) : null;

  return (
    <div className="space-y-5 pb-24 lg:pb-12">
      {/* Header */}
      <section className="cute-card p-5 sm:p-6 bg-gradient-to-br from-white via-sky-50/70 to-pink-50/70 flex flex-col sm:flex-row items-center gap-4">
        <img
          src={assetUrl(STICKERS.hug)}
          alt="Vị trí 2 đứa"
          className="w-20 h-20 object-contain sticker-img shrink-0 animate-float"
        />
        <div className="flex-1 text-center sm:text-left space-y-1">
          <div className="inline-flex items-center gap-1.5 bg-sky-100 text-sky-700 text-xs font-bold px-3 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5" />
            Chia sẻ vị trí tự nguyện của Phúc & Nhi
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-900">
            Hai Đứa Đang Ở Đâu Nè? 📍
          </h1>
          <p className="text-xs sm:text-sm text-rose-700/80">
            Cấp quyền GPS để xem nhau đang ở đâu & cách nhau bao xa nha! {distanceKm !== null && (
              <strong className="text-rose-600">
                {distanceKm < 0.1
                  ? '🥰 Hai đứa đang ở ngay cạnh nhau luôn rồi!'
                  : `💕 Hiện đang cách nhau ${distanceKm.toFixed(2)} km`}
              </strong>
            )}
          </p>
        </div>

        {isSyncConfigured ? (
          <button
            onClick={() => void onPullSync()}
            className="cute-btn inline-flex items-center gap-1.5 bg-white border border-sky-200 text-sky-700 text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
            Cập nhật từ GitHub
          </button>
        ) : (
          <button
            onClick={onOpenSyncModal}
            className="cute-btn inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer shrink-0"
          >
            <CloudOff className="w-3.5 h-3.5" />
            Bật đồng bộ 2 máy
          </button>
        )}
      </section>

      {/* Permission & Share Controls */}
      <div className="cute-card p-4 sm:p-5 space-y-3">
        <div className="grid sm:grid-cols-[1.2fr_auto_auto] gap-2.5 items-center">
          <input
            type="text"
            value={placeNote}
            onChange={(e) => setPlaceNote(e.target.value)}
            placeholder={`Ghi chú chỗ ${role === 'nhi' ? 'Nhi' : 'Phúc'} đang ở (vd: Ở thư viện 📚)...`}
            className="px-4 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-sky-400 focus:bg-white focus:outline-none text-sm"
          />

          <button
            disabled={busy}
            onClick={requestAndShareOnce}
            className="cute-btn inline-flex items-center justify-center gap-2 bg-gradient-to-r from-pink-400 via-rose-400 to-sky-400 text-white font-display font-bold text-sm px-5 py-2.5 rounded-xl shadow-md cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            Chia sẻ vị trí của {role === 'nhi' ? 'Nhi' : 'Phúc'}
          </button>

          <button
            onClick={() => setAutoWatch((w) => !w)}
            className={`cute-btn inline-flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl border-2 cursor-pointer transition-all ${
              autoWatch
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
            }`}
          >
            <Radio className={`w-4 h-4 ${autoWatch ? 'animate-pulse' : ''}`} />
            {autoWatch ? 'Đang phát live' : 'Tự cập nhật'}
          </button>
        </div>

        <p className="text-[11px] text-rose-600/75">
          🔒 Quyền vị trí luôn do chính bạn bấm cho phép. Trên web trình duyệt sẽ cập nhật khi đang mở trang; trên app Android APK sẽ dùng GPS trực tiếp để lấy vị trí chuẩn xác hơn.
        </p>

        {error && (
          <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
            {error}
          </div>
        )}
      </div>

      {/* Interactive Map */}
      <div className="cute-card overflow-hidden p-2 bg-white">
        <div
          ref={mapContainerRef}
          className="w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden bg-sky-50"
        />
      </div>

      {/* Partner Cards */}
      <div className="grid sm:grid-cols-2 gap-4">
        {(['nhi', 'phuc'] as UserRole[]).map((p) => {
          const loc = locations[p];
          const isNhi = p === 'nhi';
          return (
            <div
              key={p}
              className={`cute-card p-5 space-y-2 border-2 ${
                isNhi
                  ? 'bg-gradient-to-br from-white to-pink-50/70 border-pink-200'
                  : 'bg-gradient-to-br from-white to-sky-50/70 border-sky-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-lg text-rose-900 flex items-center gap-1.5">
                  <Heart
                    className={`w-4 h-4 ${
                      isNhi ? 'fill-pink-400 text-pink-400' : 'fill-sky-400 text-sky-400'
                    }`}
                  />
                  {isNhi ? 'Vũ Hà Yến Nhi 💖' : 'Phúc 💙'}
                </h3>
                {loc && (
                  <a
                    href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold bg-white border border-pink-200 text-rose-700 px-2.5 py-1 rounded-full hover:bg-pink-50"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Chỉ đường
                  </a>
                )}
              </div>

              {loc ? (
                <div className="space-y-1 text-xs text-rose-800/85">
                  <p className="font-semibold">{loc.placeLabel || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`}</p>
                  {loc.note && <p className="italic text-rose-600">"{loc.note}"</p>}
                  <p className="text-[11px] text-rose-400">
                    Cập nhật lúc:{' '}
                    {new Date(loc.updatedAt).toLocaleString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {loc.accuracy ? ` • Sai số ~${Math.round(loc.accuracy)}m` : ''}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-rose-500/80 italic">
                  {isNhi ? 'Nhi' : 'Phúc'} chưa chia sẻ vị trí lần nào.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
