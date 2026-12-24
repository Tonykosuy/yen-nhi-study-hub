package com.phucnhi.studyhub;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class CompanionStorage {
    private static final String PREFS = "phuc_nhi_companion";
    private static final String KEY_WIDGET_SNAPSHOT = "widget_snapshot";
    private static final String KEY_SLEEP_LOGS = "sleep_logs";
    private static final String KEY_LAST_SCREEN_OFF = "last_screen_off_ms";
    private static final String KEY_LAST_ACTIVE = "last_active_ms";
    private static final int MAX_SLEEP_LOGS = 30;

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static void saveWidgetSnapshot(Context ctx, String jsonStr) {
        prefs(ctx).edit().putString(KEY_WIDGET_SNAPSHOT, jsonStr != null ? jsonStr : "{}").apply();
    }

    public static JSONObject getWidgetSnapshot(Context ctx) {
        try {
            String raw = prefs(ctx).getString(KEY_WIDGET_SNAPSHOT, "{}");
            return new JSONObject(raw != null ? raw : "{}");
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    public static long getLastScreenOffMs(Context ctx) {
        return prefs(ctx).getLong(KEY_LAST_SCREEN_OFF, 0L);
    }

    public static void setLastScreenOffMs(Context ctx, long ms) {
        prefs(ctx).edit().putLong(KEY_LAST_SCREEN_OFF, ms).apply();
    }

    public static long getLastActiveMs(Context ctx) {
        return prefs(ctx).getLong(KEY_LAST_ACTIVE, 0L);
    }

    public static void setLastActiveMs(Context ctx, long ms) {
        prefs(ctx).edit().putLong(KEY_LAST_ACTIVE, ms).apply();
    }

    public static JSONArray getSleepLogs(Context ctx) {
        try {
            String raw = prefs(ctx).getString(KEY_SLEEP_LOGS, "[]");
            return new JSONArray(raw != null ? raw : "[]");
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static void appendSleepLog(Context ctx, long sleepStartMs, long wakeMs) {
        long durationMin = Math.round((wakeMs - sleepStartMs) / 60000.0);
        if (durationMin < 120 || durationMin > 960) return;

        try {
            SimpleDateFormat isoFmt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
            isoFmt.setTimeZone(TimeZone.getTimeZone("UTC"));
            SimpleDateFormat dateFmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            dateFmt.setTimeZone(TimeZone.getDefault());

            String sleepIso = isoFmt.format(new Date(sleepStartMs));
            String wakeIso = isoFmt.format(new Date(wakeMs));
            String dateKey = dateFmt.format(new Date(wakeMs));
            String quality = durationMin >= 420 ? "great" : durationMin >= 360 ? "good" : durationMin >= 270 ? "short" : "late";

            JSONObject entry = new JSONObject();
            entry.put("id", "sl-acc-" + wakeMs);
            entry.put("date", dateKey);
            entry.put("role", "nhi");
            entry.put("sleepStartIso", sleepIso);
            entry.put("wakeTimeIso", wakeIso);
            entry.put("durationMinutes", durationMin);
            entry.put("quality", quality);
            entry.put("source", "accessibility");
            entry.put("updatedAt", wakeIso);

            JSONArray existing = getSleepLogs(ctx);
            JSONArray next = new JSONArray();
            next.put(entry);
            for (int i = 0; i < existing.length() && next.length() < MAX_SLEEP_LOGS; i++) {
                JSONObject item = existing.optJSONObject(i);
                if (item != null && !entry.getString("id").equals(item.optString("id"))) {
                    next.put(item);
                }
            }
            prefs(ctx).edit().putString(KEY_SLEEP_LOGS, next.toString()).apply();

            // Refresh summary inside snapshot so SleepWidgetProvider displays instantly
            JSONObject snap = getWidgetSnapshot(ctx);
            SimpleDateFormat hm = new SimpleDateFormat("HH:mm", Locale.getDefault());
            long hrs = durationMin / 60;
            long mins = durationMin % 60;
            snap.put("sleepDurationText", hrs + "g " + mins + "p");
            snap.put("sleepRangeText", hm.format(new Date(sleepStartMs)) + " → " + hm.format(new Date(wakeMs)));
            saveWidgetSnapshot(ctx, snap.toString());
            updateAllWidgets(ctx);
        } catch (Exception ignored) {
            // Safe ignore
        }
    }

    public static PendingIntent createLaunchAppIntent(Context ctx, int requestCode) {
        Intent intent = new Intent(ctx, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(ctx, requestCode, intent, flags);
    }

    public static void updateAllWidgets(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] petIds = mgr.getAppWidgetIds(new ComponentName(ctx, PetWidgetProvider.class));
            if (petIds != null && petIds.length > 0) {
                PetWidgetProvider.updateWidgets(ctx, mgr, petIds);
            }
            int[] coupleIds = mgr.getAppWidgetIds(new ComponentName(ctx, CoupleMoodWidgetProvider.class));
            if (coupleIds != null && coupleIds.length > 0) {
                CoupleMoodWidgetProvider.updateWidgets(ctx, mgr, coupleIds);
            }
            int[] sleepIds = mgr.getAppWidgetIds(new ComponentName(ctx, SleepWidgetProvider.class));
            if (sleepIds != null && sleepIds.length > 0) {
                SleepWidgetProvider.updateWidgets(ctx, mgr, sleepIds);
            }
        } catch (Exception ignored) {
            // Safe ignore
        }
    }
}
