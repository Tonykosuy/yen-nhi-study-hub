/**
 * ============================================================================
 *  PHÚC & NHI STUDY HUB (v1.3.0) — GOOGLE SHEETS APPS SCRIPT REAL-TIME BACKEND
 * ============================================================================
 *  Hướng dẫn cài đặt nhanh (60 giây):
 *  1. Tạo 1 Google Sheet mới (ví dụ: "Phuc & Nhi Study Hub DB").
 *  2. Trên thanh menu: Tiện ích mở rộng (Extensions) → Apps Script.
 *  3. Xóa hết code mặc định, dán toàn bộ file này vào Code.gs → bấm Lưu (Ctrl+S).
 *  4. Chọn hàm `setupDatabase` ở thanh trên → bấm Chạy (Run) → cấp quyền 1 lần.
 *  5. Bấm Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment):
 *       - Loại (Type): Ứng dụng web (Web app)
 *       - Thực thi dưới dạng (Execute as): Tôi (Me)
 *       - Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 *  6. Copy URL kết thúc bằng `/exec` → dán vào nút Đồng bộ trong web/app là xong!
 *
 *  Lưu ý:
 *  - Nếu dán vào Apps Script gắn liền với Google Sheet, cứ để SPREADSHEET_ID = ''.
 *  - Có thể đặt mật mã phòng ở ROOM_KEY (tùy chọn, để trống nếu không cần).
 *  - Toàn bộ ngày tháng & chuỗi Base64 đã được bảo vệ chống lỗi tự convert/50k ký tự.
 */

const SPREADSHEET_ID = '';
const ROOM_KEY = '';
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
  const state = loadSyncState(ss, true);
  saveSyncStateCache(state);
  return {
    ok: true,
    spreadsheetName: ss.getName(),
    sheets: Object.keys(SHEET_SCHEMAS),
    rev: state.rev,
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
        spreadsheetName: ss.getName(),
        rev: state.rev,
        channelRevs: state.channelRevs,
        stats: collectStats(ss),
        presence: presence,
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
