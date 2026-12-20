package io.github.maximalctrl.down;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Zirkel-Zeit abgelaufen, auch wenn die App im Hintergrund ist; nach Neustart Job wieder anmelden */
public class CircuitAlarm extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) {
            Notify.schedule(c, Notify.prefs(c).getBoolean("notify", false));
            Notify.updateWidgets(c);
            Notify.scheduleHabits(c);
            return;
        }
        Notify.circuitDone(c);
    }
}
