package com.phucnhi.studyhub;

import android.accessibilityservice.AccessibilityService;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.accessibility.AccessibilityEvent;
import java.util.Calendar;

public class SleepAccessibilityService extends AccessibilityService {
    private static final long MIN_NIGHT_REST_MS = 2L * 3600L * 1000L; // 2h if started between 21:00–06:00
    private static final long MIN_DAY_REST_MS = 3L * 3600L * 1000L;   // 3h otherwise
    private static final long MAX_SLEEP_MS = 16L * 3600L * 1000L;
    private static final long EVENT_THROTTLE_MS = 60L * 1000L;

    private long lastEventCheckMs = 0L;
    private BroadcastReceiver screenReceiver;

    public static boolean isServiceEnabled(Context ctx) {
        try {
            String enabled = Settings.Secure.getString(
                ctx.getContentResolver(),
                Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
            );
            if (TextUtils.isEmpty(enabled)) return false;
            String expected = new ComponentName(ctx, SleepAccessibilityService.class).flattenToString();
            for (String item : enabled.split(":")) {
                if (expected.equalsIgnoreCase(item.trim())) {
                    return true;
                }
            }
        } catch (Exception ignored) {
            return false;
        }
        return false;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        registerScreenReceiver();
        CompanionStorage.setLastActiveMs(this, System.currentTimeMillis());
        CompanionStorage.updateAllWidgets(this);
    }

    private void registerScreenReceiver() {
        if (screenReceiver != null) return;
        screenReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || intent.getAction() == null) return;
                String action = intent.getAction();
                long now = System.currentTimeMillis();
                if (Intent.ACTION_SCREEN_OFF.equals(action)) {
                    CompanionStorage.setLastScreenOffMs(context, now);
                } else if (Intent.ACTION_USER_PRESENT.equals(action) || Intent.ACTION_SCREEN_ON.equals(action)) {
                    evaluateWakeUp(context, now);
                }
            }
        };
        IntentFilter filter = new IntentFilter();
        filter.addAction(Intent.ACTION_SCREEN_OFF);
        filter.addAction(Intent.ACTION_SCREEN_ON);
        filter.addAction(Intent.ACTION_USER_PRESENT);
        registerReceiver(screenReceiver, filter);
    }

    private void evaluateWakeUp(Context ctx, long nowMs) {
        long offMs = CompanionStorage.getLastScreenOffMs(ctx);
        CompanionStorage.setLastActiveMs(ctx, nowMs);
        if (offMs <= 0L || nowMs <= offMs) return;

        long elapsed = nowMs - offMs;
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(offMs);
        int hour = cal.get(Calendar.HOUR_OF_DAY);
        boolean isNightWindow = hour >= 21 || hour < 6;
        long minThreshold = isNightWindow ? MIN_NIGHT_REST_MS : MIN_DAY_REST_MS;

        if (elapsed >= minThreshold && elapsed <= MAX_SLEEP_MS) {
            CompanionStorage.appendSleepLog(ctx, offMs, nowMs);
            CompanionStorage.setLastScreenOffMs(ctx, 0L);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // Privacy rule: we NEVER inspect event text, window nodes, or app contents.
        // Only used as a throttled heartbeat to verify wake-up timestamp.
        long now = System.currentTimeMillis();
        if (now - lastEventCheckMs < EVENT_THROTTLE_MS) return;
        lastEventCheckMs = now;
        evaluateWakeUp(this, now);
    }

    @Override
    public void onInterrupt() {
        // No-op
    }

    @Override
    public void onDestroy() {
        if (screenReceiver != null) {
            try {
                unregisterReceiver(screenReceiver);
            } catch (Exception ignored) {
                // ignore
            }
            screenReceiver = null;
        }
        super.onDestroy();
    }
}
