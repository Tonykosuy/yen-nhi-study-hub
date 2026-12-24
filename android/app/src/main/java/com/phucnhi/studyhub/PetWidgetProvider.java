package com.phucnhi.studyhub;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class PetWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgets(context, appWidgetManager, appWidgetIds);
    }

    public static void updateWidgets(Context ctx, AppWidgetManager mgr, int[] ids) {
        JSONObject snap = CompanionStorage.getWidgetSnapshot(ctx);
        String emoji = snap.optString("petEmoji", "🐱");
        String name = snap.optString("petName", "Mochi");
        int level = snap.optInt("petLevel", 1);
        int hunger = snap.optInt("petHunger", 82);
        int happy = snap.optInt("petHappiness", 85);
        int coins = snap.optInt("petCoins", 40);
        String note = snap.optString("petNote", "Chạm để chăm bé ngay!");

        for (int id : ids) {
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_pet);
            views.setTextViewText(R.id.widget_pet_emoji, emoji);
            views.setTextViewText(R.id.widget_pet_title, name + " • Cấp " + level);
            views.setTextViewText(
                R.id.widget_pet_stats,
                "No " + hunger + "% • Vui " + happy + "% • " + coins + " xu"
            );
            views.setTextViewText(R.id.widget_pet_note, note);
            views.setOnClickPendingIntent(R.id.widget_pet_root, CompanionStorage.createLaunchAppIntent(ctx, 101));
            mgr.updateAppWidget(id, views);
        }
    }
}
