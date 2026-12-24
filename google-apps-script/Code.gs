/**
 * ============================================================================
 *  PHÚC & NHI STUDY HUB (v2.0.0) — GOOGLE SHEETS APPS SCRIPT REAL-TIME BACKEND
 * ============================================================================
 *  Hướng dẫn cài đặt / cập nhật (60 giây):
 *  1. Mở Google Sheet → Tiện ích mở rộng (Extensions) → Apps Script.
 *  2. Xóa hết code mặc định, dán toàn bộ file này vào Code.gs → Lưu (Ctrl+S).
 *  3. Chọn hàm `setupDatabase` ở thanh trên → bấm Chạy (Run) → cấp quyền 1 lần
 *     (tạo 12 tab dữ liệu + GmailApp chống thư rác + đồng bộ Thú cưng, Tâm trạng & Giấc ngủ!).
 *  4. Bấm Triển khai (Deploy) → Quản lý tùy chọn triển khai → chọn bản AKfycbwN-...
 *     → Chỉnh sửa → Phiên bản mới (New version) → Triển khai (giữ nguyên URL /exec!).
 *  5. Copy URL `/exec` dán vào web (v2.0.0 đã gắn sẵn URL mặc định cho mọi thiết bị!).
 */

const SCRIPT_VERSION = '2.0.0';
const APP_LIVE_URL = 'https://tonykosuy.github.io/yen-nhi-study-hub/';
const SPREADSHEET_ID = '';
const ROOM_KEY = '';
const DEFAULT_DIGEST_RECIPIENTS = ['pn852007@gmail.com', 'vuhayennhi1502@gmail.com'];
const DIGEST_TIMEZONE = 'Asia/Ho_Chi_Minh';
const MORNING_DIGEST_HOUR = 10;
const EVENING_DIGEST_HOUR = 20;
const ANNIVERSARY_DATE = '2026-11-16';
const CHUNK_SIZE = 40000; // Dưới giới hạn 50.000 ký tự/ô của Google Sheets
const MAX_CHAT_MESSAGES = 250;
const MAX_CHECKINS = 30;
const MAX_SHARED_MEMORIES = 40;
const MAX_POKES = 50;
const PRESENCE_TTL_SEC = 120;
const STATE_CACHE_TTL_SEC = 21600; // 6 giờ

const BUILTIN_PACK_IDS = {
  'triet-hoc-mac-lenin': true,
  'sample-pack-memory': true,
};

const ALL_CHANNELS = [
  'meta',
  'chat',
  'progress',
  'studyLogs',
  'wellness',
  'schedule',
  'todos',
  'packs',
  'couple',
  'cyclePeriods',
  'healthLogs',
  'healthReminders',
];

const SHEET_SCHEMAS = {
  _Meta: {
    headers: ['key', 'value', 'updatedAt'],
    color: '#FCE7F3',
  },
  Chat: {
    headers: ['id', 'timestamp', 'sender', 'text', 'stickerKey', 'isCheckIn', 'liked', 'photoId', 'updatedAt'],
    color: '#FFE4E6',
  },
  Progress: {
    headers: [
      'packId',
      'bestScorePercent',
      'lastStudiedAt',
      'completedLessonIds',
      'masteredFlashcardIds',
      'reviewFlashcardIds',
      'wrongQuestionIds',
      'masteredQuestionIds',
      'attempts',
      'updatedAt',
    ],
    color: '#EDE9FE',
  },
  StudyLogs: {
    headers: ['date', 'minutes', 'pomodoroCount', 'waterCups', 'waterGoal', 'mood', 'updatedAt'],
    color: '#E0F2FE',
  },
  Schedule: {
    headers: ['id', 'dayOfWeek', 'time', 'title', 'subject', 'color', 'doneDates', 'updatedAt', 'deleted'],
    color: '#FEF3C7',
  },
  Todos: {
    headers: ['id', 'title', 'done', 'priority', 'dueDate', 'category', 'createdAt', 'updatedAt', 'deleted'],
    color: '#DCFCE7',
  },
  Couple: {
    headers: ['collection', 'id', 'updatedAt', 'deleted', 'payload'],
    color: '#FCE7F3',
  },
  CustomPacks: {
    headers: ['packId', 'title', 'subject', 'updatedAt', 'deleted', 'chunkIndex', 'chunkTotal', 'chunk'],
    color: '#F3E8FF',
  },
  Photos: {
    headers: ['photoId', 'createdAt', 'chunkIndex', 'chunkTotal', 'chunk'],
    color: '#FFEDD5',
  },
  CyclePeriods: {
    headers: ['id', 'startDate', 'endDate', 'note', 'updatedAt', 'deleted'],
    color: '#FFE4E6',
  },
  HealthLogs: {
    headers: [
      'date',
      'flow',
      'moodsSummary',
      'symptomsSummary',
      'waterMl',
      'weightKg',
      'bbtCelsius',
      'ocStatus',
      'note',
      'payloadJson',
      'updatedAt',
      'deleted',
    ],
    color: '#FDF2F8',
  },
  HealthReminders: {
    headers: ['id', 'type', 'label', 'time', 'enabled', 'daysOfWeek', 'updatedAt', 'deleted'],
    color: '#E0E7FF',
  },
};

/* ==================== ENTRY POINTS ==================== */

function setupDatabase() {
  const ss = getSpreadsheet();
  ensureSheets(ss);
  const metaMap = readMetaMap(ss);
  if (!metaMap.emailSettings) {
    setMetaKey(ss, metaMap, 'emailSettings', defaultEmailSettings(), new Date().toISOString());
  }
  let triggerResult = { ok: false, triggers: [] };
  try {
    triggerResult = installDailyEmailTriggers(getEmailSettings(metaMap));
  } catch (err) {
    triggerResult = { ok: false, error: String(err && err.message ? err.message : err), triggers: [] };
  }
  const state = loadSyncState(ss, true);
  saveSyncStateCache(state);
  return {
    ok: true,
    scriptVersion: SCRIPT_VERSION,
    spreadsheetName: ss.getName(),
    sheets: Object.keys(SHEET_SCHEMAS),
    rev: state.rev,
    triggerResult: triggerResult,
    emailStatus: getEmailStatus(metaMap),
  };
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = String(params.action || 'ping');
    const suppliedKey = String(params.roomKey || '');
    const role = params.role === 'phuc' ? 'phuc' : params.role === 'nhi' ? 'nhi' : '';
    const view = String(params.view || '');
    const typing = params.typing === '1' || params.typing === 'true';

    // Cập nhật trạng thái online/đang gõ ngay trên CacheService (không khóa Sheet)
    let presence = getPresence();
    if (role) {
      presence = updatePresence(role, typing, view);
    }

    // Fast path cho poll: kiểm tra CacheService trước để phản hồi ~150ms
    if (action === 'poll') {
      const cachedKey = getCachedRoomKey();
      const sinceRev = Number(params.sinceRev || 0);
      const cachedState = getCachedSyncState();
      if (cachedState && cachedKey !== null && isKeyAllowed(cachedKey, suppliedKey)) {
        if (cachedState.rev === sinceRev) {
          return jsonOut({
            ok: true,
            changed: false,
            rev: cachedState.rev,
            channelRevs: cachedState.channelRevs,
            presence: presence,
            serverTime: new Date().toISOString(),
          });
        }
      }
    }

    const ss = getSpreadsheet();
    ensureSheets(ss);
    const metaMap = readMetaMap(ss);
    const requiredKey = getRequiredRoomKey(metaMap);
    cacheRoomKey(requiredKey);

    if (!isKeyAllowed(requiredKey, suppliedKey)) {
      return jsonOut({ ok: false, error: 'INVALID_ROOM_KEY', message: 'Sai mã phòng (Room PIN).' });
    }

    const state = parseSyncStateFromMeta(metaMap);
    saveSyncStateCache(state);

    if (action === 'ping') {
      return jsonOut({
        ok: true,
        scriptVersion: SCRIPT_VERSION,
        spreadsheetName: ss.getName(),
        rev: state.rev,
        channelRevs: state.channelRevs,
        stats: collectStats(ss),
        emailStatus: getEmailStatus(metaMap),
        presence: presence,
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'email_status') {
      return jsonOut({
        ok: true,
        scriptVersion: SCRIPT_VERSION,
        emailStatus: getEmailStatus(metaMap),
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'poll') {
      const sinceRev = Number(params.sinceRev || 0);
      if (state.rev === sinceRev) {
        return jsonOut({
          ok: true,
          changed: false,
          rev: state.rev,
          channelRevs: state.channelRevs,
          presence: presence,
          serverTime: new Date().toISOString(),
        });
      }

      let clientChannelRevs = {};
      try {
        if (params.channelRevs) {
          clientChannelRevs = JSON.parse(String(params.channelRevs));
        }
      } catch (err) {
        clientChannelRevs = {};
      }

      const changedChannels = ALL_CHANNELS.filter(function (ch) {
        return (state.channelRevs[ch] || 0) > (clientChannelRevs[ch] || 0);
      });
      const channelsToSend = changedChannels.length > 0 ? changedChannels : ALL_CHANNELS;
      const delta = readSelectedChannels(ss, metaMap, channelsToSend);

      return jsonOut({
        ok: true,
        changed: true,
        rev: state.rev,
        channelRevs: state.channelRevs,
        changedChannels: channelsToSend,
        delta: delta,
        presence: presence,
        serverTime: new Date().toISOString(),
      });
    }

    if (action === 'pull') {
      const fullData = readSelectedChannels(ss, metaMap, ALL_CHANNELS);
      return jsonOut({
        ok: true,
        data: fullData,
        rev: state.rev,
        channelRevs: state.channelRevs,
        presence: presence,
        serverTime: new Date().toISOString(),
      });
    }

    return jsonOut({ ok: false, error: 'UNKNOWN_ACTION', message: 'Action không hợp lệ: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: 'SERVER_ERROR', message: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : '{}';
    const body = JSON.parse(raw);
    const params = (e && e.parameter) || {};
    const action = String(body.action || params.action || '');
    const suppliedKey = String(body.roomKey !== undefined ? body.roomKey : params.roomKey || '');
    const role = body.role === 'phuc' ? 'phuc' : body.role === 'nhi' ? 'nhi' : '';

    // Đường nhanh cho typing indicator (KHÔNG lock, KHÔNG đọc Sheet)
    if (action === 'typing') {
      const cachedKey = getCachedRoomKey();
      if (cachedKey !== null && !isKeyAllowed(cachedKey, suppliedKey)) {
        return jsonOut({ ok: false, error: 'INVALID_ROOM_KEY', message: 'Sai mã phòng (Room PIN).' });
      }
      const presence = role ? updatePresence(role, Boolean(body.typing), String(body.view || '')) : getPresence();
      return jsonOut({ ok: true, presence: presence, serverTime: new Date().toISOString() });
    }

    const lock = LockService.getScriptLock();
    const locked = lock.tryLock(15000);
    if (!locked) {
      return jsonOut({
        ok: false,
        error: 'BUSY',
        message: 'Hệ thống đang lưu thao tác khác, vui lòng thử lại sau giây lát.',
      });
    }

    try {
      const ss = getSpreadsheet();
      ensureSheets(ss);
      const metaMap = readMetaMap(ss);
      const requiredKey = getRequiredRoomKey(metaMap);
      cacheRoomKey(requiredKey);

      if (!isKeyAllowed(requiredKey, suppliedKey)) {
        return jsonOut({ ok: false, error: 'INVALID_ROOM_KEY', message: 'Sai mã phòng (Room PIN).' });
      }

      const presence = role ? updatePresence(role, false, String(body.view || '')) : getPresence();
      const state = parseSyncStateFromMeta(metaMap);

      if (action === 'push_ops') {
        const ops = Array.isArray(body.ops) ? body.ops : [];
        const result = applyOpsBatch(ss, metaMap, state, ops);
        saveSyncStateCache(result.state);
        return jsonOut({
          ok: true,
          rev: result.state.rev,
          channelRevs: result.state.channelRevs,
          appliedOpIds: result.appliedOpIds,
          presence: presence,
          serverTime: new Date().toISOString(),
        });
      }

      if (action === 'sync_full') {
        const incoming = body.data || {};
        const merged = mergeAndPersistFull(ss, metaMap, state, incoming);
        saveSyncStateCache(merged.state);
        return jsonOut({
          ok: true,
          data: merged.data,
          rev: merged.state.rev,
          channelRevs: merged.state.channelRevs,
          presence: presence,
          serverTime: new Date().toISOString(),
        });
      }

      if (action === 'save_email_settings') {
        const saved = saveEmailSettings(ss, metaMap, body.settings || {});
        if (body.installTriggers) {
          installDailyEmailTriggers(saved);
        }
        return jsonOut({
          ok: true,
          scriptVersion: SCRIPT_VERSION,
          emailStatus: getEmailStatus(metaMap),
          serverTime: new Date().toISOString(),
        });
      }

      if (action === 'install_email_triggers') {
        const tr = installDailyEmailTriggers(getEmailSettings(metaMap));
        return jsonOut({
          ok: tr.ok,
          scriptVersion: SCRIPT_VERSION,
          triggerResult: tr,
          emailStatus: getEmailStatus(metaMap),
          serverTime: new Date().toISOString(),
        });
      }

      if (action === 'send_digest_now') {
        const slot = body.slot === 'evening' ? 'evening' : 'morning';
        const sent = sendDigestEmailNow(ss, metaMap, slot, true);
        return jsonOut({
          ok: sent.ok,
          scriptVersion: SCRIPT_VERSION,
          sentTo: sent.sentTo,
          subject: sent.subject,
          message: sent.message,
          emailStatus: getEmailStatus(metaMap),
          serverTime: new Date().toISOString(),
        });
      }

      return jsonOut({ ok: false, error: 'UNKNOWN_ACTION', message: 'Action POST không hợp lệ: ' + action });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut({ ok: false, error: 'SERVER_ERROR', message: String(err && err.message ? err.message : err) });
  }
}

/* ==================== SPREADSHEET & SCHEMA HELPERS ==================== */

function getSpreadsheet() {
  if (SPREADSHEET_ID && String(SPREADSHEET_ID).trim()) {
    return SpreadsheetApp.openById(String(SPREADSHEET_ID).trim());
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('Không tìm thấy Google Sheet. Hãy mở Apps Script từ Google Sheet hoặc điền SPREADSHEET_ID.');
  }
  return active;
}

function ensureSheets(ss) {
  const names = Object.keys(SHEET_SCHEMAS);
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const spec = SHEET_SCHEMAS[name];
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      const range = sheet.getRange(1, 1, 1, spec.headers.length);
      range.setValues([spec.headers]);
      range.setFontWeight('bold');
      range.setBackground(spec.color);
      range.setFontColor('#4C1D35');
      sheet.setFrozenRows(1);
    }
  }
}

function getTimeZone() {
  try {
    return Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh';
  } catch (err) {
    return 'Asia/Ho_Chi_Minh';
  }
}

function normDateCell(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, getTimeZone(), 'yyyy-MM-dd');
  }
  const s = String(v).trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : s;
}

function normTimestampCell(v) {
  if (v === null || v === undefined || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return v.toISOString();
  }
  return String(v).trim();
}

function normStr(v) {
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return v.toISOString();
  }
  return String(v);
}

function normBool(v) {
  return v === true || v === 'true' || v === 'TRUE' || v === 1 || v === '1';
}

function safeSheetText(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (s.length === 0) return '';
  const first = s.charAt(0);
  if (first === '=' || first === '+' || first === '-' || first === '@' || first === '\t' || first === '\r') {
    return "'" + s;
  }
  return s;
}

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(String(raw));
  } catch (err) {
    return fallback;
  }
}

function writeRowValues(sheet, rowIndex, values) {
  const numCols = values.length;
  const range = sheet.getRange(rowIndex, 1, 1, numCols);
  range.setNumberFormat('@');
  range.setValues([values]);
}

function replaceSheetRows(sheet, headers, rows) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, Math.max(sheet.getLastColumn(), headers.length)).clearContent();
  }
  if (rows.length > 0) {
    const range = sheet.getRange(2, 1, rows.length, headers.length);
    range.setNumberFormat('@');
    range.setValues(rows);
  }
}

function readSheetRows(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const lastCol = sheet.getLastColumn();
  if (lastCol <= 0) return [];
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ==================== PRESENCE & CACHE ==================== */

function getPresence() {
  try {
    const cache = CacheService.getScriptCache();
    const raw = cache.get('presence_v1');
    const parsed = raw ? safeJsonParse(raw, {}) : {};
    const now = Date.now();
    const clean = {};
    ['nhi', 'phuc'].forEach(function (r) {
      if (parsed[r] && now - (parsed[r].lastSeen || 0) < PRESENCE_TTL_SEC * 1000) {
        clean[r] = parsed[r];
      }
    });
    return clean;
  } catch (err) {
    return {};
  }
}

function updatePresence(role, typing, view) {
  try {
    const cache = CacheService.getScriptCache();
    const current = getPresence();
    const prev = current[role] || {};
    current[role] = {
      lastSeen: Date.now(),
      typing: Boolean(typing),
      view: view || prev.view || 'dashboard',
    };
    cache.put('presence_v1', JSON.stringify(current), PRESENCE_TTL_SEC);
    return current;
  } catch (err) {
    return {};
  }
}

function getCachedSyncState() {
  try {
    const raw = CacheService.getScriptCache().get('sync_state_v1');
    return raw ? safeJsonParse(raw, null) : null;
  } catch (err) {
    return null;
  }
}

function saveSyncStateCache(state) {
  try {
    CacheService.getScriptCache().put('sync_state_v1', JSON.stringify(state), STATE_CACHE_TTL_SEC);
  } catch (err) {
    // ignore
  }
}

function getCachedRoomKey() {
  try {
    return CacheService.getScriptCache().get('room_key_v1');
  } catch (err) {
    return null;
  }
}

function cacheRoomKey(key) {
  try {
    CacheService.getScriptCache().put('room_key_v1', key || '', STATE_CACHE_TTL_SEC);
  } catch (err) {
    // ignore
  }
}

/* ==================== META & ROOM AUTH ==================== */

function readMetaMap(ss) {
  const sheet = ss.getSheetByName('_Meta');
  const rows = readSheetRows(sheet);
  const map = {};
  for (let i = 0; i < rows.length; i++) {
    const key = normStr(rows[i][0]).trim();
    if (!key) continue;
    map[key] = {
      value: normStr(rows[i][1]),
      updatedAt: normTimestampCell(rows[i][2]),
      rowIndex: i + 2,
    };
  }
  return map;
}

function setMetaKey(ss, metaMap, key, valueObj, updatedAt) {
  const sheet = ss.getSheetByName('_Meta');
  const serialized = typeof valueObj === 'string' ? valueObj : JSON.stringify(valueObj);
  const ts = updatedAt || new Date().toISOString();
  const rowVals = [safeSheetText(key), safeSheetText(serialized), safeSheetText(ts)];
  if (metaMap[key] && metaMap[key].rowIndex) {
    writeRowValues(sheet, metaMap[key].rowIndex, rowVals);
    metaMap[key].value = serialized;
    metaMap[key].updatedAt = ts;
  } else {
    const nextRow = sheet.getLastRow() + 1;
    writeRowValues(sheet, nextRow, rowVals);
    metaMap[key] = { value: serialized, updatedAt: ts, rowIndex: nextRow };
  }
}

function getRequiredRoomKey(metaMap) {
  if (ROOM_KEY && String(ROOM_KEY).trim()) return String(ROOM_KEY).trim();
  if (metaMap.roomKey && metaMap.roomKey.value) return String(metaMap.roomKey.value).trim();
  return '';
}

function isKeyAllowed(requiredKey, suppliedKey) {
  if (!requiredKey) return true;
  return String(suppliedKey || '').trim() === requiredKey;
}

function parseSyncStateFromMeta(metaMap) {
  const rev = metaMap.rev ? Number(metaMap.rev.value || 0) : 0;
  const parsedCh = metaMap.channelRevs ? safeJsonParse(metaMap.channelRevs.value, {}) : {};
  const channelRevs = {};
  for (let i = 0; i < ALL_CHANNELS.length; i++) {
    const ch = ALL_CHANNELS[i];
    channelRevs[ch] = Number(parsedCh[ch] || 0);
  }
  return { rev: isFinite(rev) ? rev : 0, channelRevs: channelRevs };
}

function loadSyncState(ss, skipCache) {
  if (!skipCache) {
    const cached = getCachedSyncState();
    if (cached) return cached;
  }
  return parseSyncStateFromMeta(readMetaMap(ss));
}

function bumpChannels(ss, metaMap, state, dirtyMap) {
  const dirtyKeys = Object.keys(dirtyMap).filter(function (k) {
    return dirtyMap[k];
  });
  if (dirtyKeys.length === 0) return state;
  const now = new Date().toISOString();
  state.rev = (state.rev || 0) + 1;
  for (let i = 0; i < dirtyKeys.length; i++) {
    state.channelRevs[dirtyKeys[i]] = state.rev;
  }
  setMetaKey(ss, metaMap, 'rev', String(state.rev), now);
  setMetaKey(ss, metaMap, 'channelRevs', state.channelRevs, now);
  return state;
}

function getDeletedIds(metaMap) {
  return metaMap.deletedIds ? safeJsonParse(metaMap.deletedIds.value, {}) : {};
}

function recordTombstone(ss, metaMap, key, ts) {
  const map = getDeletedIds(metaMap);
  const stamp = ts || new Date().toISOString();
  if (!map[key] || stamp >= map[key]) {
    map[key] = stamp;
    setMetaKey(ss, metaMap, 'deletedIds', map, stamp);
  }
}

/* ==================== PHOTOS CHUNKING ==================== */

function readPhotosMap(ss) {
  const sheet = ss.getSheetByName('Photos');
  const rows = readSheetRows(sheet);
  const chunksById = {};
  for (let i = 0; i < rows.length; i++) {
    const pid = normStr(rows[i][0]).trim();
    if (!pid) continue;
    const idx = Number(rows[i][2] || 0);
    const chunk = normStr(rows[i][4]);
    if (!chunksById[pid]) chunksById[pid] = [];
    chunksById[pid][idx] = chunk;
  }
  const map = {};
  Object.keys(chunksById).forEach(function (pid) {
    map[pid] = chunksById[pid].join('');
  });
  return map;
}

function savePhotoChunks(ss, photoId, dataUrl, createdAt) {
  if (!photoId || !dataUrl) return '';
  const sheet = ss.getSheetByName('Photos');
  const rows = readSheetRows(sheet);
  const kept = [];
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() !== photoId) {
      kept.push([
        safeSheetText(normStr(rows[i][0])),
        safeSheetText(normTimestampCell(rows[i][1])),
        safeSheetText(normStr(rows[i][2])),
        safeSheetText(normStr(rows[i][3])),
        safeSheetText(normStr(rows[i][4])),
      ]);
    }
  }
  const total = Math.max(1, Math.ceil(dataUrl.length / CHUNK_SIZE));
  const ts = createdAt || new Date().toISOString();
  for (let c = 0; c < total; c++) {
    const piece = dataUrl.slice(c * CHUNK_SIZE, (c + 1) * CHUNK_SIZE);
    kept.push([safeSheetText(photoId), safeSheetText(ts), safeSheetText(c), safeSheetText(total), safeSheetText(piece)]);
  }
  replaceSheetRows(sheet, SHEET_SCHEMAS.Photos.headers, kept);
  return photoId;
}

function pruneUnusedPhotos(ss, referencedIdsMap) {
  const sheet = ss.getSheetByName('Photos');
  const rows = readSheetRows(sheet);
  const kept = [];
  for (let i = 0; i < rows.length; i++) {
    const pid = normStr(rows[i][0]).trim();
    if (pid && referencedIdsMap[pid]) {
      kept.push([
        safeSheetText(pid),
        safeSheetText(normTimestampCell(rows[i][1])),
        safeSheetText(normStr(rows[i][2])),
        safeSheetText(normStr(rows[i][3])),
        safeSheetText(normStr(rows[i][4])),
      ]);
    }
  }
  if (kept.length !== rows.length) {
    replaceSheetRows(sheet, SHEET_SCHEMAS.Photos.headers, kept);
  }
}

/* ==================== READERS BY CHANNEL ==================== */

function collectStats(ss) {
  return {
    chat: Math.max(0, ss.getSheetByName('Chat').getLastRow() - 1),
    progress: Math.max(0, ss.getSheetByName('Progress').getLastRow() - 1),
    studyLogs: Math.max(0, ss.getSheetByName('StudyLogs').getLastRow() - 1),
    schedule: Math.max(0, ss.getSheetByName('Schedule').getLastRow() - 1),
    todos: Math.max(0, ss.getSheetByName('Todos').getLastRow() - 1),
    couple: Math.max(0, ss.getSheetByName('Couple').getLastRow() - 1),
    customPacks: Math.max(0, ss.getSheetByName('CustomPacks').getLastRow() - 1),
    photos: Math.max(0, ss.getSheetByName('Photos').getLastRow() - 1),
    cyclePeriods: Math.max(0, ss.getSheetByName('CyclePeriods').getLastRow() - 1),
    healthLogs: Math.max(0, ss.getSheetByName('HealthLogs').getLastRow() - 1),
    healthReminders: Math.max(0, ss.getSheetByName('HealthReminders').getLastRow() - 1),
  };
}

function readChat(ss, photosMap) {
  const rows = readSheetRows(ss.getSheetByName('Chat'));
  const list = [];
  for (let i = 0; i < rows.length; i++) {
    const id = normStr(rows[i][0]).trim();
    if (!id) continue;
    const photoId = normStr(rows[i][7]).trim();
    const item = {
      id: id,
      timestamp: normTimestampCell(rows[i][1]),
      sender: normStr(rows[i][2]) === 'phuc' ? 'phuc' : 'nhi',
      liked: normBool(rows[i][6]),
    };
    const text = normStr(rows[i][3]);
    const stickerKey = normStr(rows[i][4]).trim();
    if (text) item.text = text;
    if (stickerKey) item.stickerKey = stickerKey;
    if (normBool(rows[i][5])) item.isCheckIn = true;
    if (photoId && photosMap[photoId]) item.photoDataUrl = photosMap[photoId];
    list.push(item);
  }
  list.sort(function (a, b) {
    return (a.timestamp || '').localeCompare(b.timestamp || '');
  });
  return list.slice(-MAX_CHAT_MESSAGES);
}

function readProgress(ss) {
  const rows = readSheetRows(ss.getSheetByName('Progress'));
  const out = {};
  for (let i = 0; i < rows.length; i++) {
    const packId = normStr(rows[i][0]).trim();
    if (!packId) continue;
    out[packId] = {
      bestScorePercent: Number(rows[i][1] || 0),
      lastStudiedAt: normTimestampCell(rows[i][2]) || undefined,
      completedLessonIds: safeJsonParse(rows[i][3], []),
      masteredFlashcardIds: safeJsonParse(rows[i][4], []),
      reviewFlashcardIds: safeJsonParse(rows[i][5], []),
      wrongQuestionIds: safeJsonParse(rows[i][6], []),
      masteredQuestionIds: safeJsonParse(rows[i][7], []),
      attempts: safeJsonParse(rows[i][8], []),
    };
  }
  return out;
}

function readStudyLogsAndWellness(ss) {
  const rows = readSheetRows(ss.getSheetByName('StudyLogs'));
  const studyLogs = {};
  const wellness = {};
  for (let i = 0; i < rows.length; i++) {
    const date = normDateCell(rows[i][0]);
    if (!date) continue;
    const minutes = Number(rows[i][1] || 0);
    const pomodoroCount = Number(rows[i][2] || 0);
    const waterCups = Number(rows[i][3] || 0);
    const waterGoal = Number(rows[i][4] || 9);
    const mood = normStr(rows[i][5]);
    const updatedAt = normTimestampCell(rows[i][6]) || undefined;
    if (minutes > 0 || pomodoroCount > 0) {
      studyLogs[date] = { minutes: minutes, pomodoroCount: pomodoroCount };
    }
    if (waterCups > 0 || mood || rows[i][4] !== '') {
      const w = { waterCups: waterCups, waterGoal: waterGoal || 9, updatedAt: updatedAt };
      if (mood) w.mood = mood;
      wellness[date] = w;
    }
  }
  return { studyLogs: studyLogs, wellness: wellness };
}

function readSchedule(ss) {
  const rows = readSheetRows(ss.getSheetByName('Schedule'));
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const id = normStr(rows[i][0]).trim();
    if (!id || normBool(rows[i][8])) continue;
    out.push({
      id: id,
      dayOfWeek: Number(rows[i][1] || 0),
      time: normStr(rows[i][2]),
      title: normStr(rows[i][3]),
      subject: normStr(rows[i][4]),
      color: normStr(rows[i][5]) || 'pink',
      doneDates: safeJsonParse(rows[i][6], []),
      updatedAt: normTimestampCell(rows[i][7]) || undefined,
    });
  }
  return out;
}

function readTodos(ss) {
  const rows = readSheetRows(ss.getSheetByName('Todos'));
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const id = normStr(rows[i][0]).trim();
    if (!id || normBool(rows[i][8])) continue;
    const item = {
      id: id,
      title: normStr(rows[i][1]),
      done: normBool(rows[i][2]),
      priority: normStr(rows[i][3]) || 'normal',
      createdAt: normTimestampCell(rows[i][6]) || new Date().toISOString(),
      updatedAt: normTimestampCell(rows[i][7]) || undefined,
    };
    const dueDate = normDateCell(rows[i][4]);
    const category = normStr(rows[i][5]);
    if (dueDate) item.dueDate = dueDate;
    if (category) item.category = category;
    out.push(item);
  }
  out.sort(function (a, b) {
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
  return out;
}

function readCouple(ss, photosMap) {
  const rows = readSheetRows(ss.getSheetByName('Couple'));
  const out = {
    lovePokes: [],
    dailyAnswers: {},
    coupons: [],
    bucketList: [],
    checkIns: [],
    sharedMemories: [],
  };
  for (let i = 0; i < rows.length; i++) {
    const col = normStr(rows[i][0]).trim();
    const id = normStr(rows[i][1]).trim();
    if (!col || !id || normBool(rows[i][3])) continue;
    const payload = safeJsonParse(rows[i][4], null);
    if (!payload) continue;
    if (payload.photoId && photosMap[payload.photoId]) {
      payload.photoDataUrl = photosMap[payload.photoId];
      delete payload.photoId;
    }
    if (col === 'lovePokes') out.lovePokes.push(payload);
    else if (col === 'dailyAnswers') out.dailyAnswers[id] = payload;
    else if (col === 'coupons') out.coupons.push(payload);
    else if (col === 'bucketList') out.bucketList.push(payload);
    else if (col === 'checkIns') out.checkIns.push(payload);
    else if (col === 'sharedMemories') out.sharedMemories.push(payload);
  }
  out.lovePokes.sort(function (a, b) {
    return (b.timestamp || '').localeCompare(a.timestamp || '');
  });
  out.lovePokes = out.lovePokes.slice(0, MAX_POKES);
  out.checkIns.sort(function (a, b) {
    return (b.timestamp || '').localeCompare(a.timestamp || '');
  });
  out.checkIns = out.checkIns.slice(0, MAX_CHECKINS);
  out.sharedMemories.sort(function (a, b) {
    return (b.timestamp || '').localeCompare(a.timestamp || '');
  });
  out.sharedMemories = out.sharedMemories.slice(0, MAX_SHARED_MEMORIES);
  return out;
}

function readCustomPacks(ss) {
  const rows = readSheetRows(ss.getSheetByName('CustomPacks'));
  const groups = {};
  for (let i = 0; i < rows.length; i++) {
    const pid = normStr(rows[i][0]).trim();
    if (!pid) continue;
    if (normBool(rows[i][4])) {
      delete groups[pid];
      continue;
    }
    const idx = Number(rows[i][5] || 0);
    const chunk = normStr(rows[i][7]);
    if (!groups[pid]) groups[pid] = [];
    groups[pid][idx] = chunk;
  }
  const packs = [];
  Object.keys(groups).forEach(function (pid) {
    const parsed = safeJsonParse(groups[pid].join(''), null);
    if (parsed && parsed.id) packs.push(parsed);
  });
  packs.sort(function (a, b) {
    return (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '');
  });
  return packs;
}

function readCyclePeriods(ss) {
  const rows = readSheetRows(ss.getSheetByName('CyclePeriods'));
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const id = normStr(rows[i][0]).trim();
    if (!id || normBool(rows[i][5])) continue;
    const item = {
      id: id,
      startDate: normDateCell(rows[i][1]),
      updatedAt: normTimestampCell(rows[i][4]) || new Date().toISOString(),
    };
    const endDate = normDateCell(rows[i][2]);
    const note = normStr(rows[i][3]);
    if (endDate) item.endDate = endDate;
    if (note) item.note = note;
    if (item.startDate) out.push(item);
  }
  out.sort(function (a, b) {
    return (b.startDate || '').localeCompare(a.startDate || '');
  });
  return out;
}

function readHealthLogs(ss) {
  const rows = readSheetRows(ss.getSheetByName('HealthLogs'));
  const out = {};
  for (let i = 0; i < rows.length; i++) {
    const date = normDateCell(rows[i][0]);
    if (!date || normBool(rows[i][11])) continue;
    const payload = safeJsonParse(rows[i][9], null);
    if (payload && typeof payload === 'object') {
      payload.date = date;
      payload.updatedAt = normTimestampCell(rows[i][10]) || payload.updatedAt || new Date().toISOString();
      if (!Array.isArray(payload.sexActivities)) payload.sexActivities = [];
      if (!Array.isArray(payload.moods)) payload.moods = [];
      if (!Array.isArray(payload.symptoms)) payload.symptoms = [];
      if (!Array.isArray(payload.discharge)) payload.discharge = [];
      if (!Array.isArray(payload.otherMeds)) payload.otherMeds = [];
      out[date] = payload;
    } else {
      out[date] = {
        date: date,
        flow: normStr(rows[i][1]) || undefined,
        sexActivities: [],
        moods: [],
        symptoms: [],
        discharge: [],
        ocStatus: normStr(rows[i][7]) || undefined,
        otherMeds: [],
        waterMl: rows[i][4] !== '' ? Number(rows[i][4]) : undefined,
        weightKg: rows[i][5] !== '' ? Number(rows[i][5]) : undefined,
        bbtCelsius: rows[i][6] !== '' ? Number(rows[i][6]) : undefined,
        note: normStr(rows[i][8]) || undefined,
        updatedAt: normTimestampCell(rows[i][10]) || new Date().toISOString(),
      };
    }
  }
  return out;
}

function readHealthReminders(ss) {
  const rows = readSheetRows(ss.getSheetByName('HealthReminders'));
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const id = normStr(rows[i][0]).trim();
    if (!id || normBool(rows[i][7])) continue;
    out.push({
      id: id,
      type: normStr(rows[i][1]) || 'oc',
      label: normStr(rows[i][2]),
      time: normStr(rows[i][3]) || '08:00',
      enabled: normBool(rows[i][4]),
      daysOfWeek: safeJsonParse(rows[i][5], []),
      updatedAt: normTimestampCell(rows[i][6]) || new Date().toISOString(),
    });
  }
  return out;
}

function readSelectedChannels(ss, metaMap, channels) {
  const want = {};
  for (let i = 0; i < channels.length; i++) want[channels[i]] = true;

  const res = {};
  const needsPhotos = Boolean(want.chat || want.couple);
  const photosMap = needsPhotos ? readPhotosMap(ss) : {};

  if (want.meta) {
    if (metaMap.streak) res.streak = safeJsonParse(metaMap.streak.value, undefined);
    if (metaMap.lovePoints) res.lovePoints = Number(metaMap.lovePoints.value || 120);
    if (metaMap.coupleMeta) res.coupleMeta = safeJsonParse(metaMap.coupleMeta.value, undefined);
    if (metaMap.partnerStatuses) res.partnerStatuses = safeJsonParse(metaMap.partnerStatuses.value, undefined);
    if (metaMap.locations) res.locations = safeJsonParse(metaMap.locations.value, {});
    if (metaMap.togetherRoom) res.togetherRoom = safeJsonParse(metaMap.togetherRoom.value, undefined);
    if (metaMap.sharedPet) res.sharedPet = safeJsonParse(metaMap.sharedPet.value, undefined);
    if (metaMap.moodJournal) res.moodJournal = safeJsonParse(metaMap.moodJournal.value, []);
    if (metaMap.sleepLogs) res.sleepLogs = safeJsonParse(metaMap.sleepLogs.value, []);
    if (metaMap.deletedIds) res.deletedIds = safeJsonParse(metaMap.deletedIds.value, {});
  }
  if (want.chat) res.chatMessages = readChat(ss, photosMap);
  if (want.progress) res.progress = readProgress(ss);
  if (want.studyLogs || want.wellness) {
    const sw = readStudyLogsAndWellness(ss);
    if (want.studyLogs) res.studyLogs = sw.studyLogs;
    if (want.wellness) res.wellness = sw.wellness;
  }
  if (want.schedule) res.schedule = readSchedule(ss);
  if (want.todos) res.todos = readTodos(ss);
  if (want.packs) res.packs = readCustomPacks(ss);
  if (want.couple) {
    const cp = readCouple(ss, photosMap);
    res.lovePokes = cp.lovePokes;
    res.dailyAnswers = cp.dailyAnswers;
    res.coupons = cp.coupons;
    res.bucketList = cp.bucketList;
    res.checkIns = cp.checkIns;
    res.sharedMemories = cp.sharedMemories;
  }
  if (want.cyclePeriods || want.healthLogs || want.healthReminders || want.meta) {
    const ch = {};
    if (want.cyclePeriods) ch.periods = readCyclePeriods(ss);
    if (want.healthLogs) ch.dailyLogs = readHealthLogs(ss);
    if (want.healthReminders) ch.reminders = readHealthReminders(ss);
    if (want.meta && metaMap.cycleSettings) {
      ch.settings = safeJsonParse(metaMap.cycleSettings.value, undefined);
    }
    if (Object.keys(ch).length > 0) res.cycleHealth = ch;
  }
  return res;
}

/* ==================== MERGE HELPERS (SERVER-SIDE) ==================== */

function uniqueStrings(a, b) {
  const seen = {};
  const out = [];
  [a || [], b || []].forEach(function (arr) {
    for (let i = 0; i < arr.length; i++) {
      const s = String(arr[i]);
      if (!seen[s]) {
        seen[s] = true;
        out.push(s);
      }
    }
  });
  return out;
}

function mergeProgressRecord(existing, incoming) {
  if (!existing) return incoming;
  if (!incoming) return existing;
  const mastered = uniqueStrings(existing.masteredFlashcardIds, incoming.masteredFlashcardIds);
  const review = uniqueStrings(existing.reviewFlashcardIds, incoming.reviewFlashcardIds).filter(function (id) {
    return mastered.indexOf(id) === -1;
  });
  const masteredQ = uniqueStrings(existing.masteredQuestionIds, incoming.masteredQuestionIds);
  const useIncomingWrong = (incoming.lastStudiedAt || '') >= (existing.lastStudiedAt || '');
  const baseWrong = useIncomingWrong ? incoming.wrongQuestionIds || [] : existing.wrongQuestionIds || [];
  const wrongQ = baseWrong.filter(function (id) {
    return masteredQ.indexOf(id) === -1;
  });

  const attMap = {};
  (existing.attempts || []).concat(incoming.attempts || []).forEach(function (att) {
    if (att && att.id) attMap[att.id] = att;
  });
  const attempts = Object.keys(attMap)
    .map(function (k) {
      return attMap[k];
    })
    .sort(function (a, b) {
      return (b.date || '').localeCompare(a.date || '');
    })
    .slice(0, 50);

  return {
    completedLessonIds: uniqueStrings(existing.completedLessonIds, incoming.completedLessonIds),
    masteredFlashcardIds: mastered,
    reviewFlashcardIds: review,
    wrongQuestionIds: wrongQ,
    masteredQuestionIds: masteredQ,
    bestScorePercent: Math.max(Number(existing.bestScorePercent || 0), Number(incoming.bestScorePercent || 0)),
    attempts: attempts,
    lastStudiedAt: useIncomingWrong ? incoming.lastStudiedAt : existing.lastStudiedAt,
  };
}

function mergeSharedPetServer(existing, incoming) {
  if (!existing) return incoming;
  if (!incoming) return existing;
  const useInc = (incoming.updatedAt || '') >= (existing.updatedAt || '');
  const newer = useInc ? incoming : existing;
  const older = useInc ? existing : incoming;

  const unlockedAccessories = uniqueStrings(
    ['none', 'pink_bow'].concat(existing.unlockedAccessories || []),
    incoming.unlockedAccessories || []
  );
  const unlockedScenes = uniqueStrings(
    ['pastel_room', 'sakura_park'].concat(existing.unlockedScenes || []),
    incoming.unlockedScenes || []
  );
  const unlockedActivities = uniqueStrings(
    existing.unlockedActivities || [],
    incoming.unlockedActivities || []
  );
  const claimedUnlockQuestIds = uniqueStrings(
    existing.claimedUnlockQuestIds || [],
    incoming.claimedUnlockQuestIds || []
  );
  const foodInventory = Object.assign({}, older.foodInventory || {}, newer.foodInventory || {});

  const logMap = {};
  (existing.recentLogs || []).concat(incoming.recentLogs || []).forEach(function (item) {
    if (item && item.id) logMap[item.id] = item;
  });
  const recentLogs = Object.keys(logMap)
    .map(function (k) {
      return logMap[k];
    })
    .sort(function (a, b) {
      return (b.timestamp || '').localeCompare(a.timestamp || '');
    })
    .slice(0, 30);

  const eDate = (existing.daily && existing.daily.date) || '';
  const iDate = (incoming.daily && incoming.daily.date) || '';
  let daily;
  if (eDate === iDate && eDate) {
    daily = {
      date: eDate,
      feedCount: Math.max(Number(existing.daily.feedCount || 0), Number(incoming.daily.feedCount || 0)),
      careCount: Math.max(Number(existing.daily.careCount || 0), Number(incoming.daily.careCount || 0)),
      studyCount: Math.max(Number(existing.daily.studyCount || 0), Number(incoming.daily.studyCount || 0)),
      outdoorCount: Math.max(Number(existing.daily.outdoorCount || 0), Number(incoming.daily.outdoorCount || 0)),
      totalCount: Math.max(Number(existing.daily.totalCount || 0), Number(incoming.daily.totalCount || 0)),
      actors: uniqueStrings(existing.daily.actors || [], incoming.daily.actors || []),
      claimedQuestIds: uniqueStrings(existing.daily.claimedQuestIds || [], incoming.daily.claimedQuestIds || []),
    };
  } else {
    daily = iDate >= eDate ? incoming.daily : existing.daily;
  }

  const cooldowns = Object.assign({}, older.cooldowns || {});
  const newerCd = newer.cooldowns || {};
  Object.keys(newerCd).forEach(function (k) {
    if (!cooldowns[k] || newerCd[k] > cooldowns[k]) cooldowns[k] = newerCd[k];
  });

  const adoptedAt =
    existing.adoptedAt && incoming.adoptedAt
      ? existing.adoptedAt < incoming.adoptedAt
        ? existing.adoptedAt
        : incoming.adoptedAt
      : newer.adoptedAt || older.adoptedAt;

  return Object.assign({}, older, newer, {
    adoptedAt: adoptedAt,
    xp: Math.max(Number(existing.xp || 0), Number(incoming.xp || 0)),
    careStreak: Math.max(Number(existing.careStreak || 0), Number(incoming.careStreak || 0)),
    lastCareDate:
      (incoming.lastCareDate || '') >= (existing.lastCareDate || '')
        ? incoming.lastCareDate
        : existing.lastCareDate,
    totalInteractions: Math.max(
      Number(existing.totalInteractions || 0),
      Number(incoming.totalInteractions || 0)
    ),
    unlockedAccessories: unlockedAccessories,
    unlockedScenes: unlockedScenes,
    unlockedActivities: unlockedActivities,
    claimedUnlockQuestIds: claimedUnlockQuestIds,
    foodInventory: foodInventory,
    cooldowns: cooldowns,
    daily: daily,
    recentLogs: recentLogs,
  });
}

function mergeArrayByIdServer(existingArr, incomingArr, sortKey, maxLen) {
  const map = {};
  (existingArr || []).concat(incomingArr || []).forEach(function (item) {
    if (item && item.id) {
      const prev = map[item.id];
      if (!prev || String(item.updatedAt || item.timestamp || '') >= String(prev.updatedAt || prev.timestamp || '')) {
        map[item.id] = item;
      }
    }
  });
  return Object.keys(map)
    .map(function (k) {
      return map[k];
    })
    .sort(function (a, b) {
      return String(b[sortKey] || b.updatedAt || b.timestamp || '').localeCompare(
        String(a[sortKey] || a.updatedAt || a.timestamp || '')
      );
    })
    .slice(0, maxLen);
}

/* ==================== UPSERT ROW HELPERS ==================== */

function upsertProgressRow(ss, packId, incoming) {
  const sheet = ss.getSheetByName('Progress');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  let existing = null;
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === packId) {
      targetRow = i + 2;
      existing = {
        bestScorePercent: Number(rows[i][1] || 0),
        lastStudiedAt: normTimestampCell(rows[i][2]) || undefined,
        completedLessonIds: safeJsonParse(rows[i][3], []),
        masteredFlashcardIds: safeJsonParse(rows[i][4], []),
        reviewFlashcardIds: safeJsonParse(rows[i][5], []),
        wrongQuestionIds: safeJsonParse(rows[i][6], []),
        masteredQuestionIds: safeJsonParse(rows[i][7], []),
        attempts: safeJsonParse(rows[i][8], []),
      };
      break;
    }
  }
  const merged = mergeProgressRecord(existing, incoming);
  const now = new Date().toISOString();
  const vals = [
    safeSheetText(packId),
    safeSheetText(merged.bestScorePercent || 0),
    safeSheetText(merged.lastStudiedAt || now),
    safeSheetText(JSON.stringify(merged.completedLessonIds || [])),
    safeSheetText(JSON.stringify(merged.masteredFlashcardIds || [])),
    safeSheetText(JSON.stringify(merged.reviewFlashcardIds || [])),
    safeSheetText(JSON.stringify(merged.wrongQuestionIds || [])),
    safeSheetText(JSON.stringify(merged.masteredQuestionIds || [])),
    safeSheetText(JSON.stringify(merged.attempts || [])),
    safeSheetText(now),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertStudyLogRow(ss, date, patch) {
  const cleanDate = normDateCell(date);
  if (!cleanDate) return;
  const sheet = ss.getSheetByName('StudyLogs');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  let cur = { minutes: 0, pomodoroCount: 0, waterCups: 0, waterGoal: 9, mood: '', updatedAt: '' };
  for (let i = 0; i < rows.length; i++) {
    if (normDateCell(rows[i][0]) === cleanDate) {
      targetRow = i + 2;
      cur = {
        minutes: Number(rows[i][1] || 0),
        pomodoroCount: Number(rows[i][2] || 0),
        waterCups: Number(rows[i][3] || 0),
        waterGoal: Number(rows[i][4] || 9),
        mood: normStr(rows[i][5]),
        updatedAt: normTimestampCell(rows[i][6]),
      };
      break;
    }
  }
  const incomingTs = patch.updatedAt || new Date().toISOString();
  const next = {
    minutes: Math.max(cur.minutes, Number(patch.minutes || 0)),
    pomodoroCount: Math.max(cur.pomodoroCount, Number(patch.pomodoroCount || 0)),
    waterCups: patch.waterCups !== undefined ? Math.max(cur.waterCups, Number(patch.waterCups || 0)) : cur.waterCups,
    waterGoal: patch.waterGoal !== undefined ? Math.max(1, Number(patch.waterGoal || 9)) : cur.waterGoal,
    mood:
      patch.mood !== undefined && incomingTs >= (cur.updatedAt || '')
        ? String(patch.mood || '')
        : cur.mood,
    updatedAt: incomingTs >= (cur.updatedAt || '') ? incomingTs : cur.updatedAt,
  };
  const vals = [
    safeSheetText(cleanDate),
    safeSheetText(next.minutes),
    safeSheetText(next.pomodoroCount),
    safeSheetText(next.waterCups),
    safeSheetText(next.waterGoal),
    safeSheetText(next.mood),
    safeSheetText(next.updatedAt || incomingTs),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertScheduleRow(ss, item, isDeleted) {
  const sheet = ss.getSheetByName('Schedule');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  let existingDone = [];
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === item.id) {
      targetRow = i + 2;
      existingDone = safeJsonParse(rows[i][6], []);
      break;
    }
  }
  const now = item.updatedAt || new Date().toISOString();
  const vals = [
    safeSheetText(item.id),
    safeSheetText(item.dayOfWeek !== undefined ? item.dayOfWeek : 0),
    safeSheetText(item.time || ''),
    safeSheetText(item.title || ''),
    safeSheetText(item.subject || ''),
    safeSheetText(item.color || 'pink'),
    safeSheetText(JSON.stringify(isDeleted ? existingDone : uniqueStrings(existingDone, item.doneDates || []))),
    safeSheetText(now),
    safeSheetText(isDeleted ? 'true' : 'false'),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertTodoRow(ss, item, isDeleted) {
  const sheet = ss.getSheetByName('Todos');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === item.id) {
      targetRow = i + 2;
      break;
    }
  }
  const now = item.updatedAt || new Date().toISOString();
  const vals = [
    safeSheetText(item.id),
    safeSheetText(item.title || ''),
    safeSheetText(item.done ? 'true' : 'false'),
    safeSheetText(item.priority || 'normal'),
    safeSheetText(item.dueDate || ''),
    safeSheetText(item.category || ''),
    safeSheetText(item.createdAt || now),
    safeSheetText(now),
    safeSheetText(isDeleted ? 'true' : 'false'),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertCustomPack(ss, pack, isDeleted) {
  if (!pack || !pack.id || BUILTIN_PACK_IDS[pack.id]) return;
  const sheet = ss.getSheetByName('CustomPacks');
  const rows = readSheetRows(sheet);
  const kept = [];
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() !== pack.id) {
      kept.push([
        safeSheetText(normStr(rows[i][0])),
        safeSheetText(normStr(rows[i][1])),
        safeSheetText(normStr(rows[i][2])),
        safeSheetText(normTimestampCell(rows[i][3])),
        safeSheetText(normStr(rows[i][4])),
        safeSheetText(normStr(rows[i][5])),
        safeSheetText(normStr(rows[i][6])),
        safeSheetText(normStr(rows[i][7])),
      ]);
    }
  }
  const now = pack.updatedAt || new Date().toISOString();
  if (isDeleted) {
    kept.push([safeSheetText(pack.id), '', '', safeSheetText(now), 'true', '0', '1', '']);
  } else {
    const raw = JSON.stringify(pack);
    const total = Math.max(1, Math.ceil(raw.length / CHUNK_SIZE));
    for (let c = 0; c < total; c++) {
      kept.push([
        safeSheetText(pack.id),
        safeSheetText(pack.title || ''),
        safeSheetText(pack.subject || ''),
        safeSheetText(now),
        'false',
        safeSheetText(c),
        safeSheetText(total),
        safeSheetText(raw.slice(c * CHUNK_SIZE, (c + 1) * CHUNK_SIZE)),
      ]);
    }
  }
  replaceSheetRows(sheet, SHEET_SCHEMAS.CustomPacks.headers, kept);
}

function upsertCoupleRow(ss, collection, id, payload, isDeleted) {
  const sheet = ss.getSheetByName('Couple');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  let existingPayload = null;
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === collection && normStr(rows[i][1]).trim() === id) {
      targetRow = i + 2;
      existingPayload = safeJsonParse(rows[i][4], null);
      break;
    }
  }
  const now = (payload && (payload.updatedAt || payload.timestamp || payload.createdAt)) || new Date().toISOString();
  let stored = payload ? JSON.parse(JSON.stringify(payload)) : existingPayload || {};

  if (!isDeleted && stored) {
    if (collection === 'dailyAnswers' && existingPayload) {
      const useNew = (stored.updatedAt || '') >= (existingPayload.updatedAt || '');
      stored = {
        questionId: useNew ? stored.questionId : existingPayload.questionId,
        date: id,
        nhi: (useNew ? stored.nhi : existingPayload.nhi) || existingPayload.nhi || stored.nhi,
        phuc: (useNew ? stored.phuc : existingPayload.phuc) || existingPayload.phuc || stored.phuc,
        updatedAt: useNew ? stored.updatedAt : existingPayload.updatedAt,
      };
    }
    if (collection === 'sharedMemories' && existingPayload) {
      const cMap = {};
      (existingPayload.comments || []).concat(stored.comments || []).forEach(function (c) {
        if (c && c.id) cMap[c.id] = c;
      });
      stored.likes = Math.max(Number(existingPayload.likes || 0), Number(stored.likes || 0));
      stored.comments = Object.keys(cMap)
        .map(function (k) {
          return cMap[k];
        })
        .sort(function (a, b) {
          return (a.timestamp || '').localeCompare(b.timestamp || '');
        });
    }
    if (collection === 'coupons' && existingPayload) {
      stored.redeemed = Boolean(existingPayload.redeemed || stored.redeemed);
      stored.redeemedAt = stored.redeemedAt || existingPayload.redeemedAt;
    }
    if (collection === 'bucketList' && existingPayload) {
      if ((existingPayload.updatedAt || '') > (stored.updatedAt || '')) {
        stored.done = existingPayload.done;
        stored.doneDate = existingPayload.doneDate;
      }
    }
    if (stored.photoDataUrl && String(stored.photoDataUrl).indexOf('data:image/') === 0) {
      const pid = 'ph-' + collection + '-' + id;
      savePhotoChunks(ss, pid, stored.photoDataUrl, now);
      stored.photoId = pid;
      delete stored.photoDataUrl;
    } else if (existingPayload && existingPayload.photoId && !stored.photoId) {
      stored.photoId = existingPayload.photoId;
    }
  }

  const vals = [
    safeSheetText(collection),
    safeSheetText(id),
    safeSheetText(now),
    safeSheetText(isDeleted ? 'true' : 'false'),
    safeSheetText(JSON.stringify(stored)),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertCyclePeriodRow(ss, item, isDeleted) {
  const sheet = ss.getSheetByName('CyclePeriods');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === item.id) {
      targetRow = i + 2;
      break;
    }
  }
  const now = item.updatedAt || new Date().toISOString();
  const vals = [
    safeSheetText(item.id),
    safeSheetText(item.startDate || ''),
    safeSheetText(item.endDate || ''),
    safeSheetText(item.note || ''),
    safeSheetText(now),
    safeSheetText(isDeleted ? 'true' : 'false'),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertHealthLogRow(ss, date, logObj, isDeleted) {
  const cleanDate = normDateCell(date);
  if (!cleanDate) return;
  const sheet = ss.getSheetByName('HealthLogs');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  let existing = null;
  for (let i = 0; i < rows.length; i++) {
    if (normDateCell(rows[i][0]) === cleanDate) {
      targetRow = i + 2;
      existing = {
        updatedAt: normTimestampCell(rows[i][10]),
        payload: safeJsonParse(rows[i][9], null),
      };
      break;
    }
  }
  const now = (logObj && logObj.updatedAt) || new Date().toISOString();
  if (!isDeleted && existing && existing.updatedAt && existing.updatedAt > now) {
    return; // giữ bản mới hơn
  }
  const p = logObj || {};
  const vals = [
    safeSheetText(cleanDate),
    safeSheetText(p.flow || ''),
    safeSheetText(Array.isArray(p.moods) ? p.moods.join(', ') : ''),
    safeSheetText(Array.isArray(p.symptoms) ? p.symptoms.join(', ') : ''),
    safeSheetText(p.waterMl !== undefined && p.waterMl !== null ? p.waterMl : ''),
    safeSheetText(p.weightKg !== undefined && p.weightKg !== null ? p.weightKg : ''),
    safeSheetText(p.bbtCelsius !== undefined && p.bbtCelsius !== null ? p.bbtCelsius : ''),
    safeSheetText(p.ocStatus || ''),
    safeSheetText(p.note || ''),
    safeSheetText(JSON.stringify(p)),
    safeSheetText(now),
    safeSheetText(isDeleted ? 'true' : 'false'),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertHealthReminderRow(ss, item, isDeleted) {
  const sheet = ss.getSheetByName('HealthReminders');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === item.id) {
      targetRow = i + 2;
      break;
    }
  }
  const now = item.updatedAt || new Date().toISOString();
  const vals = [
    safeSheetText(item.id),
    safeSheetText(item.type || 'oc'),
    safeSheetText(item.label || ''),
    safeSheetText(item.time || '08:00'),
    safeSheetText(item.enabled ? 'true' : 'false'),
    safeSheetText(JSON.stringify(item.daysOfWeek || [])),
    safeSheetText(now),
    safeSheetText(isDeleted ? 'true' : 'false'),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);
}

function upsertChatMessage(ss, msg) {
  const sheet = ss.getSheetByName('Chat');
  const rows = readSheetRows(sheet);
  let targetRow = -1;
  let existingLiked = false;
  let existingPhotoId = '';
  for (let i = 0; i < rows.length; i++) {
    if (normStr(rows[i][0]).trim() === msg.id) {
      targetRow = i + 2;
      existingLiked = normBool(rows[i][6]);
      existingPhotoId = normStr(rows[i][7]).trim();
      break;
    }
  }
  const now = new Date().toISOString();
  let photoId = existingPhotoId;
  if (msg.photoDataUrl && String(msg.photoDataUrl).indexOf('data:image/') === 0) {
    photoId = savePhotoChunks(ss, 'ph-chat-' + msg.id, msg.photoDataUrl, msg.timestamp || now);
  }
  const vals = [
    safeSheetText(msg.id),
    safeSheetText(msg.timestamp || now),
    safeSheetText(msg.sender === 'phuc' ? 'phuc' : 'nhi'),
    safeSheetText(msg.text || ''),
    safeSheetText(msg.stickerKey || ''),
    safeSheetText(msg.isCheckIn ? 'true' : 'false'),
    safeSheetText(Boolean(msg.liked || existingLiked) ? 'true' : 'false'),
    safeSheetText(photoId),
    safeSheetText(now),
  ];
  writeRowValues(sheet, targetRow > 0 ? targetRow : sheet.getLastRow() + 1, vals);

  // Giữ tối đa MAX_CHAT_MESSAGES dòng để sheet luôn nhẹ và nhanh
  const totalRows = sheet.getLastRow() - 1;
  if (totalRows > MAX_CHAT_MESSAGES + 25) {
    const excess = totalRows - MAX_CHAT_MESSAGES;
    sheet.deleteRows(2, excess);
  }
}

/* ==================== OPS PROCESSOR ==================== */

function applyOpsBatch(ss, metaMap, state, ops) {
  const dirty = {};
  const appliedOpIds = [];
  const now = new Date().toISOString();

  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    if (!op || !op.type) continue;
    const payload = op.payload || {};

    switch (op.type) {
      case 'chat_send': {
        if (payload.id) {
          upsertChatMessage(ss, payload);
          dirty.chat = true;
        }
        break;
      }
      case 'chat_like': {
        const sheet = ss.getSheetByName('Chat');
        const rows = readSheetRows(sheet);
        for (let r = 0; r < rows.length; r++) {
          if (normStr(rows[r][0]).trim() === String(payload.id || '')) {
            const nextLiked = payload.liked !== undefined ? Boolean(payload.liked) : !normBool(rows[r][6]);
            sheet.getRange(r + 2, 7).setNumberFormat('@').setValue(nextLiked ? 'true' : 'false');
            sheet.getRange(r + 2, 9).setNumberFormat('@').setValue(now);
            dirty.chat = true;
            break;
          }
        }
        break;
      }
      case 'progress_upsert': {
        const packId = String(op.key || payload.packId || '').trim();
        if (packId) {
          upsertProgressRow(ss, packId, payload.progress || payload);
          dirty.progress = true;
        }
        break;
      }
      case 'study_log_upsert': {
        const date = String(op.key || payload.date || '');
        upsertStudyLogRow(ss, date, payload);
        dirty.studyLogs = true;
        dirty.wellness = true;
        break;
      }
      case 'wellness_upsert': {
        const date = String(op.key || payload.date || '');
        upsertStudyLogRow(ss, date, payload);
        dirty.wellness = true;
        break;
      }
      case 'meta_patch': {
        const p = payload;
        if (p.streak) {
          const curStreak = metaMap.streak ? safeJsonParse(metaMap.streak.value, { current: 0, best: 0, lastStudyDate: null }) : { current: 0, best: 0, lastStudyDate: null };
          const useInc = (p.streak.lastStudyDate || '') >= (curStreak.lastStudyDate || '');
          setMetaKey(ss, metaMap, 'streak', {
            current: useInc ? p.streak.current : Math.max(curStreak.current || 0, p.streak.current || 0),
            best: Math.max(curStreak.best || 0, p.streak.best || 0),
            lastStudyDate: useInc ? p.streak.lastStudyDate : curStreak.lastStudyDate,
          }, now);
        }
        if (typeof p.lovePoints === 'number') {
          const curPts = metaMap.lovePoints ? Number(metaMap.lovePoints.value || 0) : 0;
          setMetaKey(ss, metaMap, 'lovePoints', String(Math.max(curPts, p.lovePoints)), now);
        }
        if (p.coupleMeta) {
          const curMeta = metaMap.coupleMeta ? safeJsonParse(metaMap.coupleMeta.value, {}) : {};
          if ((p.coupleMeta.updatedAt || now) >= (curMeta.updatedAt || '')) {
            setMetaKey(ss, metaMap, 'coupleMeta', p.coupleMeta, p.coupleMeta.updatedAt || now);
          }
        }
        if (p.partnerStatuses) {
          const curSt = metaMap.partnerStatuses ? safeJsonParse(metaMap.partnerStatuses.value, {}) : {};
          const mergedSt = { nhi: curSt.nhi || p.partnerStatuses.nhi, phuc: curSt.phuc || p.partnerStatuses.phuc };
          if (p.partnerStatuses.nhi && (!mergedSt.nhi || (p.partnerStatuses.nhi.updatedAt || '') >= (mergedSt.nhi.updatedAt || ''))) {
            mergedSt.nhi = p.partnerStatuses.nhi;
          }
          if (p.partnerStatuses.phuc && (!mergedSt.phuc || (p.partnerStatuses.phuc.updatedAt || '') >= (mergedSt.phuc.updatedAt || ''))) {
            mergedSt.phuc = p.partnerStatuses.phuc;
          }
          setMetaKey(ss, metaMap, 'partnerStatuses', mergedSt, now);
        }
        if (p.locations) {
          const curLoc = metaMap.locations ? safeJsonParse(metaMap.locations.value, {}) : {};
          ['nhi', 'phuc'].forEach(function (who) {
            if (p.locations[who] && (!curLoc[who] || (p.locations[who].updatedAt || '') >= (curLoc[who].updatedAt || ''))) {
              curLoc[who] = p.locations[who];
            }
          });
          setMetaKey(ss, metaMap, 'locations', curLoc, now);
        }
        if (p.togetherRoom) {
          const curRoom = metaMap.togetherRoom ? safeJsonParse(metaMap.togetherRoom.value, {}) : {};
          const useInc = (p.togetherRoom.updatedAt || now) >= (curRoom.updatedAt || '');
          const plMap = {};
          (curRoom.playlist || []).concat(p.togetherRoom.playlist || []).forEach(function (m) {
            if (m && m.id) plMap[m.id] = m;
          });
          const deleted = getDeletedIds(metaMap);
          const mergedPlaylist = Object.keys(plMap)
            .filter(function (id) {
              return !deleted['media:' + id] || (plMap[id].addedAt || '') > deleted['media:' + id];
            })
            .map(function (id) {
              return plMap[id];
            });
          const nextRoom = Object.assign({}, useInc ? p.togetherRoom : curRoom, { playlist: mergedPlaylist });
          setMetaKey(ss, metaMap, 'togetherRoom', nextRoom, p.togetherRoom.updatedAt || now);
        }
        if (p.sharedPet) {
          const curPet = metaMap.sharedPet ? safeJsonParse(metaMap.sharedPet.value, null) : null;
          const mergedPet = mergeSharedPetServer(curPet, p.sharedPet);
          setMetaKey(ss, metaMap, 'sharedPet', mergedPet, mergedPet.updatedAt || now);
        }
        if (Array.isArray(p.moodJournal)) {
          const curMood = metaMap.moodJournal ? safeJsonParse(metaMap.moodJournal.value, []) : [];
          const mergedMood = mergeArrayByIdServer(curMood, p.moodJournal, 'timestamp', 40);
          setMetaKey(ss, metaMap, 'moodJournal', mergedMood, now);
        }
        if (Array.isArray(p.sleepLogs)) {
          const curSleep = metaMap.sleepLogs ? safeJsonParse(metaMap.sleepLogs.value, []) : [];
          const mergedSleep = mergeArrayByIdServer(curSleep, p.sleepLogs, 'wakeTimeIso', 30);
          setMetaKey(ss, metaMap, 'sleepLogs', mergedSleep, now);
        }
        if (p.cycleSettings) {
          const curCs = metaMap.cycleSettings ? safeJsonParse(metaMap.cycleSettings.value, {}) : {};
          if ((p.cycleSettings.updatedAt || now) >= (curCs.updatedAt || '')) {
            setMetaKey(ss, metaMap, 'cycleSettings', p.cycleSettings, p.cycleSettings.updatedAt || now);
          }
        }
        if (p.deletedMediaId) {
          recordTombstone(ss, metaMap, 'media:' + p.deletedMediaId, now);
        }
        dirty.meta = true;
        break;
      }
      case 'schedule_upsert': {
        if (payload.id) {
          upsertScheduleRow(ss, payload, false);
          dirty.schedule = true;
        }
        break;
      }
      case 'schedule_delete': {
        const id = String(op.key || payload.id || '');
        if (id) {
          upsertScheduleRow(ss, { id: id, updatedAt: now }, true);
          recordTombstone(ss, metaMap, 'schedule:' + id, now);
          dirty.schedule = true;
          dirty.meta = true;
        }
        break;
      }
      case 'todo_upsert': {
        if (payload.id) {
          upsertTodoRow(ss, payload, false);
          dirty.todos = true;
        }
        break;
      }
      case 'todo_delete': {
        const id = String(op.key || payload.id || '');
        if (id) {
          upsertTodoRow(ss, { id: id, updatedAt: now }, true);
          recordTombstone(ss, metaMap, 'todo:' + id, now);
          dirty.todos = true;
          dirty.meta = true;
        }
        break;
      }
      case 'pack_upsert': {
        if (payload.id && !BUILTIN_PACK_IDS[payload.id]) {
          upsertCustomPack(ss, payload, false);
          dirty.packs = true;
        }
        break;
      }
      case 'pack_delete': {
        const id = String(op.key || payload.id || '');
        if (id && !BUILTIN_PACK_IDS[id]) {
          upsertCustomPack(ss, { id: id, updatedAt: now }, true);
          recordTombstone(ss, metaMap, 'pack:' + id, now);
          dirty.packs = true;
          dirty.meta = true;
        }
        break;
      }
      case 'couple_upsert': {
        const col = String(payload.collection || '');
        const id = String(payload.id || op.key || '');
        if (col && id && payload.item) {
          upsertCoupleRow(ss, col, id, payload.item, false);
          dirty.couple = true;
        }
        break;
      }
      case 'couple_delete': {
        const col = String(payload.collection || '');
        const id = String(payload.id || op.key || '');
        if (col && id) {
          upsertCoupleRow(ss, col, id, null, true);
          recordTombstone(ss, metaMap, col + ':' + id, now);
          dirty.couple = true;
          dirty.meta = true;
        }
        break;
      }
      case 'cycle_period_upsert': {
        if (payload.id && payload.startDate) {
          upsertCyclePeriodRow(ss, payload, false);
          dirty.cyclePeriods = true;
        }
        break;
      }
      case 'cycle_period_delete': {
        const id = String(op.key || payload.id || '');
        if (id) {
          upsertCyclePeriodRow(ss, { id: id, updatedAt: now }, true);
          recordTombstone(ss, metaMap, 'cyclePeriod:' + id, now);
          dirty.cyclePeriods = true;
          dirty.meta = true;
        }
        break;
      }
      case 'health_log_upsert': {
        const date = String(op.key || payload.date || '');
        if (date) {
          upsertHealthLogRow(ss, date, payload, false);
          dirty.healthLogs = true;
        }
        break;
      }
      case 'health_log_delete': {
        const date = String(op.key || payload.date || '');
        if (date) {
          upsertHealthLogRow(ss, date, { updatedAt: now }, true);
          dirty.healthLogs = true;
        }
        break;
      }
      case 'health_reminder_upsert': {
        if (payload.id) {
          upsertHealthReminderRow(ss, payload, false);
          dirty.healthReminders = true;
        }
        break;
      }
      case 'health_reminder_delete': {
        const id = String(op.key || payload.id || '');
        if (id) {
          upsertHealthReminderRow(ss, { id: id, updatedAt: now }, true);
          recordTombstone(ss, metaMap, 'healthReminder:' + id, now);
          dirty.healthReminders = true;
          dirty.meta = true;
        }
        break;
      }
      default:
        break;
    }

    if (op.opId) appliedOpIds.push(op.opId);
  }

  const nextState = bumpChannels(ss, metaMap, state, dirty);
  return { state: nextState, appliedOpIds: appliedOpIds };
}

/* ==================== FULL SYNC & MIGRATION ==================== */

function mergeAndPersistFull(ss, metaMap, state, incoming) {
  const now = new Date().toISOString();
  const dirty = {};

  // Merge tombstones
  const deleted = getDeletedIds(metaMap);
  const incDeleted = incoming.deletedIds || {};
  Object.keys(incDeleted).forEach(function (k) {
    if (!deleted[k] || incDeleted[k] > deleted[k]) {
      deleted[k] = incDeleted[k];
    }
  });
  setMetaKey(ss, metaMap, 'deletedIds', deleted, now);

  // Meta fields
  const metaOp = {
    type: 'meta_patch',
    payload: {
      streak: incoming.streak,
      lovePoints: incoming.lovePoints,
      coupleMeta: incoming.coupleMeta,
      partnerStatuses: incoming.partnerStatuses,
      locations: incoming.locations,
      togetherRoom: incoming.togetherRoom,
      sharedPet: incoming.sharedPet || (incoming.coupleMeta && incoming.coupleMeta.sharedPet),
      moodJournal: incoming.moodJournal || (incoming.coupleMeta && incoming.coupleMeta.moodJournal),
      sleepLogs: incoming.sleepLogs || (incoming.coupleMeta && incoming.coupleMeta.sleepLogs),
      cycleSettings: incoming.cycleHealth && incoming.cycleHealth.settings,
    },
  };
  applyOpsBatch(ss, metaMap, state, [metaOp]);
  dirty.meta = true;

  // Progress
  const incProgress = incoming.progress || {};
  Object.keys(incProgress).forEach(function (packId) {
    upsertProgressRow(ss, packId, incProgress[packId]);
    dirty.progress = true;
  });

  // StudyLogs & Wellness
  const incLogs = incoming.studyLogs || {};
  const incWell = incoming.wellness || {};
  const dates = uniqueStrings(Object.keys(incLogs), Object.keys(incWell));
  dates.forEach(function (d) {
    const l = incLogs[d] || {};
    const w = incWell[d] || {};
    upsertStudyLogRow(ss, d, {
      minutes: l.minutes || 0,
      pomodoroCount: l.pomodoroCount || 0,
      waterCups: w.waterCups,
      waterGoal: w.waterGoal,
      mood: w.mood,
      updatedAt: w.updatedAt || now,
    });
    dirty.studyLogs = true;
    dirty.wellness = true;
  });

  // Custom packs (skip static built-in packs)
  (incoming.packs || []).forEach(function (p) {
    if (p && p.id && !BUILTIN_PACK_IDS[p.id]) {
      const tomb = deleted['pack:' + p.id];
      if (!tomb || (p.updatedAt || p.createdAt || '') > tomb) {
        upsertCustomPack(ss, p, false);
        dirty.packs = true;
      }
    }
  });

  // Schedule
  (incoming.schedule || []).forEach(function (s) {
    if (s && s.id) {
      const tomb = deleted['schedule:' + s.id];
      if (!tomb || (s.updatedAt || '') > tomb) {
        upsertScheduleRow(ss, s, false);
        dirty.schedule = true;
      }
    }
  });

  // Todos
  (incoming.todos || []).forEach(function (t) {
    if (t && t.id) {
      const tomb = deleted['todo:' + t.id];
      if (!tomb || (t.updatedAt || t.createdAt || '') > tomb) {
        upsertTodoRow(ss, t, false);
        dirty.todos = true;
      }
    }
  });

  // Chat
  (incoming.chatMessages || []).forEach(function (m) {
    if (m && m.id) {
      upsertChatMessage(ss, m);
      dirty.chat = true;
    }
  });

  // Couple collections
  ['lovePokes', 'coupons', 'bucketList', 'checkIns', 'sharedMemories'].forEach(function (col) {
    const arr = incoming[col] || [];
    arr.forEach(function (item) {
      if (item && item.id) {
        const tomb = deleted[col + ':' + item.id];
        if (!tomb || (item.updatedAt || item.timestamp || item.createdAt || '') > tomb) {
          upsertCoupleRow(ss, col, item.id, item, false);
          dirty.couple = true;
        }
      }
    });
  });
  const incAns = incoming.dailyAnswers || {};
  Object.keys(incAns).forEach(function (d) {
    if (incAns[d]) {
      upsertCoupleRow(ss, 'dailyAnswers', d, incAns[d], false);
      dirty.couple = true;
    }
  });

  // CycleHealth
  const incCh = incoming.cycleHealth || {};
  (incCh.periods || []).forEach(function (p) {
    if (p && p.id && p.startDate) {
      const tomb = deleted['cyclePeriod:' + p.id];
      if (!tomb || (p.updatedAt || '') > tomb) {
        upsertCyclePeriodRow(ss, p, false);
        dirty.cyclePeriods = true;
      }
    }
  });
  const incHealthLogs = incCh.dailyLogs || {};
  Object.keys(incHealthLogs).forEach(function (d) {
    if (incHealthLogs[d]) {
      upsertHealthLogRow(ss, d, incHealthLogs[d], false);
      dirty.healthLogs = true;
    }
  });
  (incCh.reminders || []).forEach(function (r) {
    if (r && r.id) {
      const tomb = deleted['healthReminder:' + r.id];
      if (!tomb || (r.updatedAt || '') > tomb) {
        upsertHealthReminderRow(ss, r, false);
        dirty.healthReminders = true;
      }
    }
  });

  // Dọn ảnh mồ côi an toàn
  const refPhotos = {};
  readSheetRows(ss.getSheetByName('Chat')).forEach(function (r) {
    const pid = normStr(r[7]).trim();
    if (pid) refPhotos[pid] = true;
  });
  readSheetRows(ss.getSheetByName('Couple')).forEach(function (r) {
    const p = safeJsonParse(r[4], null);
    if (p && p.photoId) refPhotos[p.photoId] = true;
  });
  pruneUnusedPhotos(ss, refPhotos);

  const nextState = bumpChannels(ss, metaMap, state, dirty);
  const fullMerged = readSelectedChannels(ss, metaMap, ALL_CHANNELS);
  return { state: nextState, data: fullMerged };
}

/* ==================== DAILY DIGEST EMAILS (10:00 & 20:00) ==================== */

const EMAIL_MOOD_LABELS = {
  calm: 'Bình tĩnh',
  happy: 'Vui vẻ',
  energetic: 'Mạnh mẽ',
  frisky: 'Phấn chấn',
  mood_swings: 'Thất thường',
  irritated: 'Bực bội',
  sad: 'Buồn',
  anxious: 'Lo lắng',
  depressed: 'Trầm cảm',
  guilty: 'Cảm thấy có lỗi',
  obsessive_thoughts: 'Suy nghĩ ám ảnh',
  low_energy: 'Thiếu năng lượng',
  apathetic: 'Lãnh đạm',
  confused: 'Bối rối',
  self_critical: 'Tự trách mình',
};

const EMAIL_SYMPTOM_LABELS = {
  everything_fine: 'Mọi thứ đều ổn',
  cramps: 'Chuột rút',
  tender_breasts: 'Sưng đau ngực',
  headache: 'Đau đầu',
  acne: 'Mụn',
  backache: 'Đau lưng',
  fatigue: 'Mệt mỏi',
  cravings: 'Thèm ăn',
  insomnia: 'Mất ngủ',
  abdominal_pain: 'Đau bụng',
  vaginal_itching: 'Ngứa vùng kín',
  vaginal_dryness: 'Khô hạn',
};

function defaultEmailSettings() {
  return {
    enabled: true,
    recipients: DEFAULT_DIGEST_RECIPIENTS.slice(),
    morningHour: MORNING_DIGEST_HOUR,
    eveningHour: EVENING_DIGEST_HOUR,
    updatedAt: new Date().toISOString(),
  };
}

function sanitizeRecipients(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    list = raw.split(/[,;\s]+/);
  }
  const clean = [];
  for (let i = 0; i < list.length; i++) {
    const email = String(list[i] || '').trim().toLowerCase();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && clean.indexOf(email) === -1) {
      clean.push(email);
    }
  }
  return clean.length > 0 ? clean : DEFAULT_DIGEST_RECIPIENTS.slice();
}

function getEmailSettings(metaMap) {
  const base = defaultEmailSettings();
  if (!metaMap || !metaMap.emailSettings || !metaMap.emailSettings.value) return base;
  const parsed = safeJsonParse(metaMap.emailSettings.value, null);
  if (!parsed || typeof parsed !== 'object') return base;
  return {
    enabled: parsed.enabled !== false,
    recipients: sanitizeRecipients(parsed.recipients),
    morningHour: Math.min(23, Math.max(0, Number(parsed.morningHour !== undefined ? parsed.morningHour : MORNING_DIGEST_HOUR))),
    eveningHour: Math.min(23, Math.max(0, Number(parsed.eveningHour !== undefined ? parsed.eveningHour : EVENING_DIGEST_HOUR))),
    updatedAt: parsed.updatedAt || base.updatedAt,
  };
}

function saveEmailSettings(ss, metaMap, incoming) {
  const cur = getEmailSettings(metaMap);
  const next = {
    enabled: incoming.enabled !== undefined ? Boolean(incoming.enabled) : cur.enabled,
    recipients: incoming.recipients !== undefined ? sanitizeRecipients(incoming.recipients) : cur.recipients,
    morningHour:
      incoming.morningHour !== undefined
        ? Math.min(23, Math.max(0, Number(incoming.morningHour)))
        : cur.morningHour,
    eveningHour:
      incoming.eveningHour !== undefined
        ? Math.min(23, Math.max(0, Number(incoming.eveningHour)))
        : cur.eveningHour,
    updatedAt: new Date().toISOString(),
  };
  setMetaKey(ss, metaMap, 'emailSettings', next, next.updatedAt);
  return next;
}

function getEmailStatus(metaMap) {
  const settings = getEmailSettings(metaMap);
  let triggersInstalled = false;
  const triggerHours = [];
  try {
    const triggers = ScriptApp.getProjectTriggers();
    let hasMorning = false;
    let hasEvening = false;
    for (let i = 0; i < triggers.length; i++) {
      const fn = triggers[i].getHandlerFunction();
      if (fn === 'sendMorningDigest') {
        hasMorning = true;
        triggerHours.push(settings.morningHour);
      } else if (fn === 'sendEveningDigest') {
        hasEvening = true;
        triggerHours.push(settings.eveningHour);
      }
    }
    triggersInstalled = hasMorning && hasEvening;
  } catch (err) {
    triggersInstalled = false;
  }
  return {
    settings: settings,
    triggersInstalled: triggersInstalled,
    triggerHours: triggerHours,
    lastMorningSent: metaMap && metaMap.lastMorningSent ? normStr(metaMap.lastMorningSent.value) : '',
    lastEveningSent: metaMap && metaMap.lastEveningSent ? normStr(metaMap.lastEveningSent.value) : '',
    scriptVersion: SCRIPT_VERSION,
  };
}

function installDailyEmailTriggers(settingsOpt) {
  const settings = settingsOpt || defaultEmailSettings();
  const morningHour = Math.min(23, Math.max(0, Number(settings.morningHour !== undefined ? settings.morningHour : MORNING_DIGEST_HOUR)));
  const eveningHour = Math.min(23, Math.max(0, Number(settings.eveningHour !== undefined ? settings.eveningHour : EVENING_DIGEST_HOUR)));

  const existing = ScriptApp.getProjectTriggers();
  for (let i = 0; i < existing.length; i++) {
    const fn = existing[i].getHandlerFunction();
    if (fn === 'sendMorningDigest' || fn === 'sendEveningDigest') {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }

  ScriptApp.newTrigger('sendMorningDigest')
    .timeBased()
    .everyDays(1)
    .atHour(morningHour)
    .nearMinute(0)
    .inTimezone(DIGEST_TIMEZONE)
    .create();

  ScriptApp.newTrigger('sendEveningDigest')
    .timeBased()
    .everyDays(1)
    .atHour(eveningHour)
    .nearMinute(0)
    .inTimezone(DIGEST_TIMEZONE)
    .create();

  return { ok: true, triggers: [morningHour, eveningHour] };
}

function sendMorningDigest() {
  const ss = getSpreadsheet();
  ensureSheets(ss);
  const metaMap = readMetaMap(ss);
  return sendDigestEmailNow(ss, metaMap, 'morning', false);
}

function sendEveningDigest() {
  const ss = getSpreadsheet();
  ensureSheets(ss);
  const metaMap = readMetaMap(ss);
  return sendDigestEmailNow(ss, metaMap, 'evening', false);
}

function escapeHtml(raw) {
  return String(raw === null || raw === undefined ? '' : raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function dateDiffDays(fromDateStr, toDateStr) {
  const a = new Date(fromDateStr + 'T12:00:00Z').getTime();
  const b = new Date(toDateStr + 'T12:00:00Z').getTime();
  if (!isFinite(a) || !isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function formatLitersForEmail(ml) {
  const val = Math.max(0, Number(ml || 0)) / 1000;
  if (val === 0) return '0';
  return String(Math.round(val * 100) / 100).replace('.', ',');
}

function formatShortViDate(dateStr) {
  const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? m[3] + '/' + m[2] : String(dateStr || '');
}

function computeCycleSummaryForEmail(periods, settings, todayStr) {
  const valid = (periods || [])
    .filter(function (p) {
      return p && /^\d{4}-\d{2}-\d{2}$/.test(p.startDate);
    })
    .sort(function (a, b) {
      return a.startDate.localeCompare(b.startDate);
    });
  if (valid.length === 0) return null;

  const fallbackCycle = Math.min(45, Math.max(21, Number(settings.defaultCycleLength || 28)));
  const fallbackPeriod = Math.min(10, Math.max(2, Number(settings.defaultPeriodLength || 5)));
  const cycleLens = [];
  for (let i = 0; i < valid.length - 1; i++) {
    const gap = dateDiffDays(valid[i].startDate, valid[i + 1].startDate);
    if (gap >= 15 && gap <= 60) cycleLens.push(gap);
  }
  const avgCycle =
    cycleLens.length > 0
      ? Math.round(
          cycleLens.reduce(function (s, n) {
            return s + n;
          }, 0) / cycleLens.length
        )
      : fallbackCycle;

  const latest = valid[valid.length - 1];
  const sinceStart = dateDiffDays(latest.startDate, todayStr);
  if (sinceStart < 0) return null;
  const cycleDay = sinceStart + 1;
  const inPeriod = latest.endDate
    ? todayStr >= latest.startDate && todayStr <= latest.endDate
    : sinceStart < fallbackPeriod;
  const daysUntilNext = avgCycle - sinceStart;
  const ovOffset = Math.max(8, avgCycle - 14);
  const dToOv = cycleDay - ovOffset;

  let phaseLabel = 'Pha hoàng thể 🌙';
  let careHint = 'Giai đoạn dễ nhạy cảm/thèm ăn nhẹ — nhớ ngủ sớm và quan tâm nhau dịu dàng nhé!';
  if (inPeriod) {
    phaseLabel = 'Đang trong kỳ kinh 🩸';
    careHint = 'Chườm ấm bụng dưới, uống nước ấm/trà gừng và ưu tiên nghỉ ngơi nhẹ nhàng nha!';
  } else if (dToOv >= -5 && dToOv <= 1) {
    phaseLabel = 'Cửa sổ rụng trứng ✨';
    careHint = 'Năng lượng rạng rỡ nhất chu kỳ — uống đủ nước và lưu ý an toàn nhé!';
  } else if (cycleDay < ovOffset - 5) {
    phaseLabel = 'Pha nang trứng 🌱';
    careHint = 'Tinh thần tươi tỉnh và tập trung cao — rất hợp chinh phục các bài khó!';
  }

  return {
    cycleDay: cycleDay,
    avgCycle: avgCycle,
    inPeriod: inPeriod,
    daysUntilNext: daysUntilNext,
    isLate: !inPeriod && daysUntilNext <= 0,
    lateDays: !inPeriod && daysUntilNext <= 0 ? Math.abs(daysUntilNext) + 1 : 0,
    phaseLabel: phaseLabel,
    careHint: careHint,
  };
}

function buildDigestEmail(ss, metaMap, slot, recipientEmail) {
  const isMorning = slot !== 'evening';
  const addrLower = String(recipientEmail || '').trim().toLowerCase();
  const isNhiRecipient = Boolean(addrLower && addrLower.indexOf('pn852007') === -1);
  const now = new Date();
  const todayStr = Utilities.formatDate(now, DIGEST_TIMEZONE, 'yyyy-MM-dd');
  const todayPretty = Utilities.formatDate(now, DIGEST_TIMEZONE, 'dd/MM/yyyy');
  const jsDay = Number(Utilities.formatDate(now, DIGEST_TIMEZONE, 'u')); // 1 = Mon .. 7 = Sun

  const streak = metaMap.streak ? safeJsonParse(metaMap.streak.value, { current: 1, best: 1 }) : { current: 1, best: 1 };
  const lovePoints = metaMap.lovePoints ? Number(metaMap.lovePoints.value || 120) : 120;
  const loveLevel = Math.floor(lovePoints / 100) + 1;
  const coupleMeta = metaMap.coupleMeta ? safeJsonParse(metaMap.coupleMeta.value, {}) : {};
  const partnerStatuses = metaMap.partnerStatuses ? safeJsonParse(metaMap.partnerStatuses.value, {}) : {};
  const annivDate = coupleMeta.anniversaryDate || ANNIVERSARY_DATE;
  const daysTogether = Math.max(1, dateDiffDays(annivDate, todayStr) + 1);
  const dailyGoalMinutes = Number(coupleMeta.dailyGoalMinutes || 60);

  const cycleSettings = metaMap.cycleSettings
    ? safeJsonParse(metaMap.cycleSettings.value, { defaultCycleLength: 28, defaultPeriodLength: 5, waterGoalMl: 2250, waterCupMl: 250, shareCyclePhase: true, shareMoodSymptoms: true, periodAlertDaysBefore: 2 })
    : { defaultCycleLength: 28, defaultPeriodLength: 5, waterGoalMl: 2250, waterCupMl: 250, shareCyclePhase: true, shareMoodSymptoms: true, periodAlertDaysBefore: 2 };

  const progressMap = readProgress(ss);
  const sw = readStudyLogsAndWellness(ss);
  const todayLog = sw.studyLogs[todayStr] || { minutes: 0, pomodoroCount: 0 };
  const todayWell = sw.wellness[todayStr] || { waterCups: 0, waterGoal: 9 };
  const schedules = readSchedule(ss);
  const todos = readTodos(ss);
  const chatAll = readChat(ss, {});
  const couple = readCouple(ss, {});
  const periods = readCyclePeriods(ss);
  const healthLogs = readHealthLogs(ss);
  const reminders = readHealthReminders(ss);

  // Study mastery summary
  let totalMasteredQ = 0;
  let totalAttempts = 0;
  Object.keys(progressMap).forEach(function (packId) {
    const p = progressMap[packId];
    totalMasteredQ += (p.masteredQuestionIds || []).length;
    totalAttempts += (p.attempts || []).length;
  });

  // Schedule for today
  const todaySchedule = schedules.filter(function (s) {
    return Number(s.dayOfWeek) === 0 || Number(s.dayOfWeek) === jsDay;
  });
  const doneScheduleCount = todaySchedule.filter(function (s) {
    return (s.doneDates || []).indexOf(todayStr) !== -1;
  }).length;

  // Pending todos
  const openTodos = todos.filter(function (t) {
    return !t.done;
  });
  const doneTodosCount = todos.length - openTodos.length;

  // Check-in today
  const todayCheckIn = (couple.checkIns || []).find
    ? (couple.checkIns || []).find(function (c) {
        return c.date === todayStr;
      })
    : (couple.checkIns || []).filter(function (c) {
        return c.date === todayStr;
      })[0];

  // Chat today (no raw base64)
  const todayChats = (chatAll || []).filter(function (m) {
    return normDateCell(m.timestamp) === todayStr || String(m.timestamp || '').indexOf(todayStr) === 0;
  });
  const recentChats = (chatAll || []).slice(-3);

  // Love pokes today
  const todayPokes = (couple.lovePokes || []).filter(function (p) {
    return String(p.timestamp || '').indexOf(todayStr) === 0;
  });

  // Daily question status
  const todayAnswer = (couple.dailyAnswers || {})[todayStr];
  const unusedCoupons = (couple.coupons || []).filter(function (c) {
    return !c.redeemed;
  }).length;

  // Upcoming countdown
  const countdowns = Array.isArray(coupleMeta.countdowns) ? coupleMeta.countdowns : [];
  const nextCd = countdowns
    .map(function (c) {
      return { title: c.title, emoji: c.emoji || '', left: dateDiffDays(todayStr, c.targetDate) };
    })
    .filter(function (c) {
      return c.left >= 0;
    })
    .sort(function (a, b) {
      return a.left - b.left;
    })[0];

  // Privacy-safe Health summary (NEVER includes sexActivities, libido, discharge, ocStatus, note!)
  const todayHealth = healthLogs[todayStr] || {};
  const waterGoalMl = Number(cycleSettings.waterGoalMl || 2250);
  const waterMl =
    todayHealth.waterMl !== undefined
      ? Number(todayHealth.waterMl)
      : Number(todayWell.waterCups || 0) * Number(cycleSettings.waterCupMl || 250);
  const cycleSummary =
    cycleSettings.shareCyclePhase !== false ? computeCycleSummaryForEmail(periods, cycleSettings, todayStr) : null;
  const moodList =
    cycleSettings.shareMoodSymptoms !== false && Array.isArray(todayHealth.moods)
      ? todayHealth.moods.map(function (id) {
          return EMAIL_MOOD_LABELS[id] || id;
        })
      : [];
  const symptomList =
    cycleSettings.shareMoodSymptoms !== false && Array.isArray(todayHealth.symptoms)
      ? todayHealth.symptoms.map(function (id) {
          return EMAIL_SYMPTOM_LABELS[id] || id;
        })
      : [];
  const activeReminders = (reminders || []).filter(function (r) {
    return r.enabled;
  });

  const slotTitle = isMorning ? 'Nhắc nhở buổi sáng' : 'Tổng kết buổi tối';
  const slotGreeting = isNhiRecipient
    ? isMorning
      ? 'Nhi ơi, chào buổi sáng! Chúc em một ngày học tập thật nhẹ nhàng và nhiều năng lượng nhé.'
      : 'Nhi ơi, tối nay nghỉ ngơi sớm nha. Dưới đây là tóm tắt nhanh hôm nay của hai đứa mình.'
    : isMorning
      ? 'Phúc ơi, chào buổi sáng! Dưới đây là kế hoạch và nhắc nhở hôm nay cho Phúc và Nhi.'
      : 'Phúc ơi, cùng xem lại hoạt động hôm nay của Phúc và Nhi nhé.';

  const subject = isMorning
    ? 'Nhắc nhở sáng ' + todayPretty + ' cho Phúc và Nhi'
    : 'Tổng kết tối ' + todayPretty + ' của Phúc và Nhi';

  // Clean personal-letter HTML (anti-spam: no gradients, no heavy button CTAs, no bot footer)
  let checkInHtml = '';
  if (todayCheckIn) {
    const modeLabel = todayCheckIn.photoDataUrl ? 'Đã gửi ảnh check-in' : 'Đã trả lời câu hỏi điểm danh';
    checkInHtml =
      '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:10px 12px;margin-top:8px;font-size:13px;color:#166534;">' +
      '<strong>' + modeLabel + ':</strong> “' + escapeHtml(todayCheckIn.caption || '') + '”' +
      (todayCheckIn.question ? '<br/><span style="font-size:12px;color:#15803d;">Câu hỏi: ' + escapeHtml(todayCheckIn.question) + '</span>' : '') +
      '</div>';
  } else {
    checkInHtml =
      '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px 12px;margin-top:8px;font-size:13px;color:#92400e;">' +
      'Hôm nay Nhi chưa điểm danh — nhớ vào trả lời 1 câu hỏi nhỏ hoặc gửi ảnh check-in nhé.' +
      '</div>';
  }

  let scheduleHtml = '';
  if (todaySchedule.length === 0) {
    scheduleHtml = '<p style="margin:6px 0 0;font-size:13px;color:#64748b;">Chưa có lịch học cố định hôm nay.</p>';
  } else {
    scheduleHtml = '<ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:#334155;">';
    todaySchedule.slice(0, 6).forEach(function (s) {
      const done = (s.doneDates || []).indexOf(todayStr) !== -1;
      scheduleHtml +=
        '<li style="margin:4px 0;">' +
        (done ? '[Xong] ' : '[ ] ') +
        '<strong>' + escapeHtml(s.time || '') + '</strong> — ' + escapeHtml(s.title || '') +
        '</li>';
    });
    scheduleHtml += '</ul>';
  }

  let todosHtml = '';
  if (openTodos.length === 0) {
    todosHtml = '<p style="margin:6px 0 0;font-size:13px;color:#15803d;">Không còn việc nào tồn đọng.</p>';
  } else {
    todosHtml = '<ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:#334155;">';
    openTodos.slice(0, 6).forEach(function (t) {
      const prio = t.priority === 'high' ? '(Ưu tiên) ' : t.priority === 'low' ? '(Nhẹ) ' : '';
      todosHtml += '<li style="margin:4px 0;">' + prio + escapeHtml(t.title || '') + '</li>';
    });
    if (openTodos.length > 6) {
      todosHtml += '<li style="margin:4px 0;color:#64748b;">...và ' + (openTodos.length - 6) + ' việc khác trên app</li>';
    }
    todosHtml += '</ul>';
  }

  let chatHtml = '';
  if (recentChats.length === 0) {
    chatHtml = '<p style="margin:6px 0 0;font-size:13px;color:#64748b;">Chưa có tin nhắn nào hôm nay.</p>';
  } else {
    recentChats.forEach(function (m) {
      const who = m.sender === 'phuc' ? 'Phúc' : 'Nhi';
      const content = m.text
        ? escapeHtml(m.text) + (m.photoDataUrl ? ' (kèm ảnh)' : '')
        : m.photoDataUrl
          ? '[Đã gửi ảnh]'
          : m.stickerKey
            ? '[Sticker ' + escapeHtml(m.stickerKey) + ']'
            : '...';
      chatHtml +=
        '<div style="background:#ffffff;border:1px solid #fce7f3;border-radius:8px;padding:7px 10px;margin-top:6px;font-size:12.5px;color:#334155;">' +
        '<strong>' + who + ':</strong> ' + content +
        '</div>';
    });
  }

  let healthHtml = '';
  if (cycleSummary) {
    const alertBadge = cycleSummary.inPeriod
      ? ' <span style="background:#ffe4e6;color:#9f1239;padding:1px 7px;border-radius:6px;font-size:11px;font-weight:600;">Cần giữ ấm</span>'
      : cycleSummary.isLate
        ? ' <span style="background:#fef3c7;color:#92400e;padding:1px 7px;border-radius:6px;font-size:11px;font-weight:600;">Trễ kỳ ' + cycleSummary.lateDays + ' ngày</span>'
        : cycleSummary.daysUntilNext <= Number(cycleSettings.periodAlertDaysBefore || 2)
          ? ' <span style="background:#ffe4e6;color:#9f1239;padding:1px 7px;border-radius:6px;font-size:11px;font-weight:600;">Sắp tới kỳ (' + cycleSummary.daysUntilNext + ' ngày)</span>'
          : '';
    const cleanPhase = String(cycleSummary.phaseLabel || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
    healthHtml +=
      '<div style="font-size:13px;color:#334155;margin-bottom:6px;">' +
      '<strong>Ngày chu kỳ ' + cycleSummary.cycleDay + '</strong> — ' + escapeHtml(cleanPhase) + alertBadge +
      '<div style="font-size:12.5px;color:#475569;margin-top:3px;">Gợi ý: ' + escapeHtml(cycleSummary.careHint) + '</div>' +
      '</div>';
  }
  healthHtml +=
    '<div style="font-size:13px;color:#0f172a;margin-bottom:4px;">' +
    '<strong>Nước hôm nay:</strong> ' + formatLitersForEmail(waterMl) + ' / ' + formatLitersForEmail(waterGoalMl) + ' L' +
    '</div>';
  if (moodList.length > 0) {
    healthHtml += '<div style="font-size:12.5px;color:#334155;margin-bottom:4px;"><strong>Tâm trạng:</strong> ' + escapeHtml(moodList.join(', ')) + '</div>';
  }
  if (symptomList.length > 0) {
    healthHtml += '<div style="font-size:12.5px;color:#334155;margin-bottom:4px;"><strong>Triệu chứng:</strong> ' + escapeHtml(symptomList.join(', ')) + '</div>';
  }
  if (activeReminders.length > 0) {
    const remTexts = activeReminders.slice(0, 4).map(function (r) {
      const safeLabel = r.type === 'oc' ? 'Uống thuốc hằng ngày' : r.label || 'Lời nhắc sức khỏe';
      return r.time + ' — ' + safeLabel;
    });
    healthHtml += '<div style="font-size:12.5px;color:#475569;margin-top:4px;"><strong>Lời nhắc đang bật:</strong> ' + escapeHtml(remTexts.join(' | ')) + '</div>';
  }

  const nhiStatusText = partnerStatuses.nhi ? (partnerStatuses.nhi.mood || '') + ' — ' + (partnerStatuses.nhi.statusText || '') : 'Chưa cập nhật';
  const phucStatusText = partnerStatuses.phuc ? (partnerStatuses.phuc.mood || '') + ' — ' + (partnerStatuses.phuc.statusText || '') : 'Chưa cập nhật';

  // Shared Virtual Pet brief summary (safe & cute)
  const sharedPet = metaMap.sharedPet
    ? safeJsonParse(metaMap.sharedPet.value, null)
    : coupleMeta.sharedPet || null;
  let petHtml = '';
  let petTextLine = '';
  if (sharedPet && sharedPet.name) {
    let remXp = Math.max(0, Number(sharedPet.xp || 0));
    let petLv = 1;
    while (remXp >= 40 + (petLv - 1) * 25 && petLv < 99) {
      remXp -= 40 + (petLv - 1) * 25;
      petLv += 1;
    }
    const ps = sharedPet.stats || {};
    const hunger = ps.hunger !== undefined ? Math.round(Number(ps.hunger)) : 80;
    const happy = ps.happiness !== undefined ? Math.round(Number(ps.happiness)) : 80;
    petHtml =
      '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px 12px;margin-top:8px;font-size:12.5px;color:#78350f;">' +
      '<strong>Thú cưng chung ' + escapeHtml(sharedPet.name) + '</strong> (Cấp ' + petLv + '): No ' + hunger + '% • Hạnh phúc ' + happy + '% • ' + Number(sharedPet.coins || 0) + ' xu sao' +
      '</div>';
    petTextLine = 'Thú cưng chung ' + sharedPet.name + ' (Lv.' + petLv + '): No ' + hunger + '% | Vui ' + happy + '%';
  }

  // Sleep & latest open-ended mood summary
  const sleepArr = metaMap.sleepLogs ? safeJsonParse(metaMap.sleepLogs.value, []) : coupleMeta.sleepLogs || [];
  const latestSleep = (sleepArr || []).filter(function (s) {
    return s && s.role === 'nhi';
  })[0] || (sleepArr || [])[0];
  let sleepHtml = '';
  let sleepTextLine = '';
  if (latestSleep && latestSleep.durationMinutes) {
    const durM = Math.max(0, Math.round(Number(latestSleep.durationMinutes)));
    const durStr = Math.floor(durM / 60) + 'g ' + (durM % 60) + 'p';
    sleepHtml =
      '<div style="font-size:12.5px;color:#312e81;margin-top:4px;">' +
      '<strong>Giấc ngủ đêm qua:</strong> ' + durStr + ' (' + (latestSleep.source === 'accessibility' ? 'Trợ năng tự đo' : 'Ghi tay') + ')' +
      '</div>';
    sleepTextLine = 'Giấc ngủ đêm qua: ' + durStr;
  }

  const moodArr = metaMap.moodJournal ? safeJsonParse(metaMap.moodJournal.value, []) : coupleMeta.moodJournal || [];
  const latestMood = (moodArr || [])[0];
  let moodEntryHtml = '';
  if (latestMood && latestMood.answer) {
    moodEntryHtml =
      '<div style="background:#fdf2f8;border:1px solid #fbcfe8;border-radius:10px;padding:9px 12px;margin-top:8px;font-size:12.5px;color:#831843;">' +
      '<strong>Tâm trạng mới nhất (' + escapeHtml(latestMood.moodLabel || '') + '):</strong> “' + escapeHtml(latestMood.answer) + '”' +
      '</div>';
  }

  const htmlBody =
    '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"/></head>' +
    '<body style="margin:0;padding:16px;background:#fffafd;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;color:#1f2937;line-height:1.55;">' +
    '<div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #f9a8d4;border-radius:16px;padding:22px 24px;">' +
    // Header (simple personal-letter style, no gradient banner)
    '<div style="border-bottom:1px solid #fce7f3;padding-bottom:14px;margin-bottom:16px;">' +
    '<div style="font-size:12px;color:#9d174d;font-weight:600;">Phúc và Nhi • ' + todayPretty + '</div>' +
    '<h2 style="margin:4px 0 8px;font-size:20px;color:#831843;">' + slotTitle + '</h2>' +
    '<p style="margin:0;font-size:14px;color:#374151;">' + escapeHtml(slotGreeting) + '</p>' +
    '<p style="margin:8px 0 0;font-size:12.5px;color:#9d174d;">Ngày thứ ' + daysTogether + ' bên nhau • Lv.' + loveLevel + ' (' + lovePoints + ' điểm)</p>' +
    '</div>' +
    // Section 1: Study & Work
    '<div style="background:#fff9fb;border:1px solid #fce7f3;border-radius:12px;padding:14px 16px;margin-bottom:12px;">' +
    '<h3 style="margin:0 0 8px;font-size:15px;color:#831843;">Học tập và làm việc</h3>' +
    '<div style="font-size:13px;color:#334155;line-height:1.6;">' +
    'Chuỗi học (Streak): <strong>' + (streak.current || 1) + ' ngày</strong> (Kỷ lục: ' + (streak.best || 1) + ' ngày)<br/>' +
    'Thời gian học: <strong>' + todayLog.minutes + ' / ' + dailyGoalMinutes + ' phút</strong> • Pomodoro: ' + todayLog.pomodoroCount + ' phiên<br/>' +
    'Trắc nghiệm đã chinh phục: <strong>' + totalMasteredQ + ' câu</strong> (' + totalAttempts + ' lượt làm bài)<br/>' +
    'Lịch hôm nay: <strong>' + doneScheduleCount + '/' + todaySchedule.length + ' xong</strong> • Todo xong: <strong>' + doneTodosCount + '/' + todos.length + '</strong>' +
    '</div>' +
    scheduleHtml +
    '<div style="margin-top:10px;font-size:13px;font-weight:600;color:#831843;">Việc cần nhớ:</div>' +
    todosHtml +
    '</div>' +
    // Section 2: Check-in, Chat & Couple
    '<div style="background:#fff9fb;border:1px solid #fce7f3;border-radius:12px;padding:14px 16px;margin-bottom:12px;">' +
    '<h3 style="margin:0 0 8px;font-size:15px;color:#831843;">Hoạt động và nhắn tin</h3>' +
    '<div style="font-size:13px;color:#334155;line-height:1.6;">' +
    '<strong>Nhi:</strong> ' + escapeHtml(nhiStatusText) + '<br/>' +
    '<strong>Phúc:</strong> ' + escapeHtml(phucStatusText) + '<br/>' +
    'Tin nhắn hôm nay: <strong>' + todayChats.length + '</strong> • Chọc yêu: <strong>' + todayPokes.length + '</strong> • Phiếu quà chưa dùng: <strong>' + unusedCoupons + '</strong>' +
    (todayAnswer ? '<br/>Câu hỏi cặp đôi hôm nay: Nhi ' + (todayAnswer.nhi ? 'đã trả lời' : 'chưa trả lời') + ' • Phúc ' + (todayAnswer.phuc ? 'đã trả lời' : 'chưa trả lời') : '') +
    (nextCd ? '<br/>Sắp tới: <strong>' + escapeHtml(nextCd.title) + '</strong> (còn ' + nextCd.left + ' ngày)' : '') +
    '</div>' +
    checkInHtml +
    moodEntryHtml +
    chatHtml +
    petHtml +
    '</div>' +
    // Section 3: Health & Cycle (Privacy-safe)
    '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin-bottom:16px;">' +
    '<h3 style="margin:0 0 8px;font-size:15px;color:#0f172a;">Chu kỳ và sức khỏe</h3>' +
    healthHtml +
    sleepHtml +
    '</div>' +
    // Gentle plain text link instead of gradient button
    '<p style="margin:0 0 14px;font-size:13.5px;color:#374151;">' +
    '<a href="' + APP_LIVE_URL + '" style="color:#be185d;text-decoration:underline;font-weight:600;">Mở góc học tập của Phúc và Nhi</a>' +
    '</p>' +
    '<p style="margin:0;padding-top:12px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;">' +
    'Nhắn cho nhau biết hôm nay thấy thế nào nhé. Các ghi chú riêng tư luôn được giữ kín trong app.' +
    '</p>' +
    '</div></body></html>';

  const cleanCycleText = cycleSummary
    ? 'Chu kỳ: Ngày ' + cycleSummary.cycleDay + ' - ' + String(cycleSummary.phaseLabel || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim()
    : 'Chu kỳ: Chưa ghi nhận';

  const textBody = [
    slotTitle + ' (' + todayPretty + ')',
    slotGreeting,
    'Ngày thứ ' + daysTogether + ' bên nhau | Lv.' + loveLevel + ' (' + lovePoints + ' điểm)',
    '',
    'Học tập và làm việc:',
    '- Streak: ' + (streak.current || 1) + ' ngày | Phút học: ' + todayLog.minutes + '/' + dailyGoalMinutes + 'p | Pomodoro: ' + todayLog.pomodoroCount,
    '- Câu đã chinh phục: ' + totalMasteredQ + ' | Lịch xong: ' + doneScheduleCount + '/' + todaySchedule.length + ' | Todo tồn: ' + openTodos.length,
    '',
    'Hoạt động và nhắn tin:',
    '- Check-in: ' + (todayCheckIn ? todayCheckIn.caption : 'Chưa điểm danh'),
    '- Tin nhắn hôm nay: ' + todayChats.length + ' | Chọc yêu: ' + todayPokes.length,
    petTextLine ? '- ' + petTextLine : '',
    '',
    'Chu kỳ và sức khỏe:',
    '- Nước: ' + formatLitersForEmail(waterMl) + ' / ' + formatLitersForEmail(waterGoalMl) + ' L',
    '- ' + cleanCycleText,
    sleepTextLine ? '- ' + sleepTextLine : '',
    '',
    'Mở góc học tập của Phúc và Nhi: ' + APP_LIVE_URL,
    'Nhắn cho nhau biết hôm nay thấy thế nào nhé. Các ghi chú riêng tư luôn được giữ kín trong app.',
  ].join('\n');

  return { subject: subject, htmlBody: htmlBody, body: textBody, todayStr: todayStr };
}

function sendDigestEmailNow(ss, metaMap, slot, forceSend) {
  const settings = getEmailSettings(metaMap);
  if (!forceSend && !settings.enabled) {
    return { ok: false, message: 'Email tổng hợp tự động đang tắt.' };
  }
  const todayStr = Utilities.formatDate(new Date(), DIGEST_TIMEZONE, 'yyyy-MM-dd');
  const sentKey = slot === 'evening' ? 'lastEveningSent' : 'lastMorningSent';
  const lastSent = metaMap[sentKey] ? normStr(metaMap[sentKey].value) : '';
  if (!forceSend && lastSent === todayStr) {
    return { ok: true, skipped: true, message: 'Đã gửi bản tin ' + slot + ' hôm nay rồi.' };
  }

  const recipients = sanitizeRecipients(settings.recipients);
  const sentTo = [];
  const failed = [];
  let transportUsed = 'GmailApp';
  let lastSubject = '';

  for (let i = 0; i < recipients.length; i++) {
    const addr = recipients[i];
    const digest = buildDigestEmail(ss, metaMap, slot, addr);
    lastSubject = digest.subject;
    let delivered = false;
    try {
      if (typeof GmailApp !== 'undefined' && GmailApp && typeof GmailApp.sendEmail === 'function') {
        GmailApp.sendEmail(addr, digest.subject, digest.body, {
          htmlBody: digest.htmlBody,
        });
        delivered = true;
      } else {
        throw new Error('GmailApp unavailable');
      }
    } catch (gmailErr) {
      try {
        transportUsed = 'MailApp';
        MailApp.sendEmail({
          to: addr,
          subject: digest.subject,
          body: digest.body,
          htmlBody: digest.htmlBody,
        });
        delivered = true;
      } catch (mailErr) {
        failed.push({
          email: addr,
          error: String(mailErr && mailErr.message ? mailErr.message : mailErr),
        });
      }
    }
    if (delivered) {
      sentTo.push(addr);
    }
    if (i < recipients.length - 1 && typeof Utilities !== 'undefined' && Utilities && typeof Utilities.sleep === 'function') {
      Utilities.sleep(350);
    }
  }

  if (sentTo.length > 0) {
    setMetaKey(ss, metaMap, sentKey, todayStr, new Date().toISOString());
  }

  const slotLabel = slot === 'evening' ? '20:00 tối' : '10:00 sáng';
  let msg =
    sentTo.length > 0
      ? 'Đã gửi email ' + slotLabel + ' qua ' + transportUsed + ' tới ' + sentTo.join(', ') + '!'
      : 'Không gửi được email ' + slotLabel + '.';
  if (failed.length > 0) {
    msg +=
      ' Lỗi gửi tới: ' +
      failed
        .map(function (f) {
          return f.email + ' (' + f.error + ')';
        })
        .join('; ');
  }

  return {
    ok: sentTo.length > 0,
    sentTo: sentTo,
    failed: failed,
    transport: transportUsed,
    subject: lastSubject,
    message: msg,
  };
}
