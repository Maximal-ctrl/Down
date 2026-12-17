package io.github.maximalctrl.down;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Homescreen-Widget: laufender Zirkel-Countdown, sonst Tage seit dem letzten Training */
public class CircuitWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager wm, int[] ids) {
        wm.updateAppWidget(ids, Notify.widgetViews(c));
    }
}
