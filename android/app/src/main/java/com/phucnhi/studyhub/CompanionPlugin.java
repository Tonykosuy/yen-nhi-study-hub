package com.phucnhi.studyhub;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "CompanionBridge")
public class CompanionPlugin extends Plugin {
    @PluginMethod
    public void getSleepStatus(PluginCall call) {
        Context ctx = getContext();
        JSObject ret = new JSObject();
        ret.put("accessibilityEnabled", SleepAccessibilityService.isServiceEnabled(ctx));
        ret.put("lastScreenOffMs", CompanionStorage.getLastScreenOffMs(ctx));
        ret.put("lastActiveMs", CompanionStorage.getLastActiveMs(ctx));
        ret.put("sleepLogsJson", CompanionStorage.getSleepLogs(ctx).toString());
        call.resolve(ret);
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("ok", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Không mở được Cài đặt Trợ năng: " + e.getMessage());
        }
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        String snapshotJson = call.getString("snapshotJson", "{}");
        Context ctx = getContext();
        CompanionStorage.saveWidgetSnapshot(ctx, snapshotJson);
        CompanionStorage.updateAllWidgets(ctx);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        String kind = call.getString("kind", "pet");
        Context ctx = getContext();
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            ret.put("ok", false);
            ret.put("message", "Nhấn giữ màn hình chính → Widget → Góc Học Yến Nhi để thêm thủ công.");
            call.resolve(ret);
            return;
        }
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        if (!mgr.isRequestPinAppWidgetSupported()) {
            ret.put("ok", false);
            ret.put("message", "Trình khởi chạy hiện tại không hỗ trợ ghim nhanh. Hãy nhấn giữ màn hình chính → Widget!");
            call.resolve(ret);
            return;
        }
        Class<?> providerCls = PetWidgetProvider.class;
        if ("couple".equals(kind)) {
            providerCls = CoupleMoodWidgetProvider.class;
        } else if ("sleep".equals(kind)) {
            providerCls = SleepWidgetProvider.class;
        }
        ComponentName provider = new ComponentName(ctx, providerCls);
        boolean requested = mgr.requestPinAppWidget(provider, null, null);
        ret.put("ok", requested);
        ret.put(
            "message",
            requested
                ? "Đã gửi yêu cầu ghim Widget ra màn hình chính Samsung!"
                : "Hãy nhấn giữ màn hình chính Samsung → Widget → Góc Học Yến Nhi để thêm."
        );
        call.resolve(ret);
    }
}
