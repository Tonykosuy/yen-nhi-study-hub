package com.phucnhi.studyhub;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class SleepWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        JSONObject snap = CompanionStorage.getWidgetSnapshot(ctx);
        boolean accEnabled = SleepAccessibilityService.isServiceEnabled(ctx);
        String duration = snap.optString("sleepDurationText", "Chưa ghi nhận");
        String range = snap.optString(
            "sleepRangeText",
            accEnabled ? "Trợ năng đang bật tự đo giờ ngủ" : "Bật Trợ năng để tự đo giờ ngủ/dậy"
        );
        String water = snap.optString("waterText", "0 / 2,25 L");

        for (int id : ids) {
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_sleep);
            views.setTextViewText(R.id.widget_sleep_duration, "🌙 Ngủ đêm qua: " + duration);
            views.setTextViewText(R.id.widget_sleep_range, range);
            views.setTextViewText(
                R.id.widget_sleep_extra,
                "💧 Nước: " + water + (accEnabled ? " • 🟢 Trợ năng bật" : " • ⚪ Trợ năng tắt")
            );
            views.setOnClickPendingIntent(R.id.widget_sleep_root, CompanionStorage.createLaunchAppIntent(ctx, 103));
            mgr.updateAppWidget(id, views);
        }
    }
}
