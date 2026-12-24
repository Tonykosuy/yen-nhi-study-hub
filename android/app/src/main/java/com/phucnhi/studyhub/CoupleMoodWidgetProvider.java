package com.phucnhi.studyhub;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class CoupleMoodWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        JSONObject snap = CompanionStorage.getWidgetSnapshot(ctx);
        int days = snap.optInt("daysTogether", 39);
        String nhiMood = snap.optString("nhiMood", "🌸 Bình yên");
        String phucMood = snap.optString("phucMood", "💙 Yêu em");
        String latestAnswer = snap.optString("latestMoodAnswer", "Chạm mở app để chia sẻ tâm trạng hôm nay nhé!");

        for (int id : ids) {
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_couple_mood);
            views.setTextViewText(R.id.widget_couple_days, "💖 Phúc & Nhi • Ngày thứ " + days);
            views.setTextViewText(R.id.widget_couple_moods, "Nhi: " + nhiMood + " • Phúc: " + phucMood);
            views.setTextViewText(R.id.widget_couple_answer, latestAnswer);
            views.setOnClickPendingIntent(R.id.widget_couple_root, CompanionStorage.createLaunchAppIntent(ctx, 102));
            mgr.updateAppWidget(id, views);
        }
    }
}
