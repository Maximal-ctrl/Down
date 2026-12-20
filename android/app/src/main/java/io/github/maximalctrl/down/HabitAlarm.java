package io.github.maximalctrl.down;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Gewohnheits-Erinnerung zur gewählten Uhrzeit – plant danach die nächste. */
public class HabitAlarm extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Notify.habitFire(c, i.getLongExtra("at", 0));
    }
}
