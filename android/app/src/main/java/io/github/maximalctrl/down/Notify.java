package io.github.maximalctrl.down;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;

import java.util.Random;

/** Benachrichtigungen, Erinnerungs-Job, Zirkel-Countdown und Widget – alles lokal auf dem Handy. */
final class Notify {
    static final String CH_REMIND = "remind", CH_CIRCUIT = "circuit", CH_DONE = "circuit_done";
    static final int ID_REMIND = 1, ID_UPDATE = 2, ID_CIRCUIT = 3, ID_DONE = 4, JOB = 7;
    private static final long HOUR = 3600_000L, DAY = 24 * HOUR;

    static final int[] LEVELS = {7, 10, 14, 21, 30, 45, 60, 90};
    static final String[][] QUOTES = {
        {"7 Tage. Dein Körper hat nicht vergessen, wie es geht. Nur dein Kopf tut so.", "Eine Woche Pause ist Erholung. Jeder Tag mehr ist eine Ausrede.", "Die Hantel liegt da, wo du sie gelassen hast. Sie wartet nicht ewig."},
        {"10 Tage. Komfort ist ein leiser Dieb. Hol dir zurück, was er dir nimmt.", "Niemand kommt, um dich vom Sofa zu holen. Das machst du selbst. Heute."},
        {"Zwei Wochen. Du bist nicht müde – du bist weich geworden. Ändere das heute.", "14 Tage ohne Training. Die Version von dir, die du sein willst, schaut dir gerade zu.", "Dein Kopf verhandelt seit zwei Wochen. Hör auf zu verhandeln. Zieh die Schuhe an."},
        {"Drei Wochen. Gewohnheiten sterben leise. Rette deine – mit einem einzigen Training.", "Du hast schon Schwereres geschafft als einen Neustart. Ein Satz reicht für heute."},
        {"30 Tage. Kein Vorwurf, nur Fakten: Es wird nicht leichter, wenn du wartest.", "Ein Monat. Fang klein an, aber fang an. Heute. Nicht Montag.", "Der schwerste Satz ist der erste nach einer Pause. Bring ihn hinter dich."},
        {"45 Tage. Du schuldest niemandem etwas – außer dir selbst. Zahl heute die erste Rate."},
        {"Zwei Monate. Leg die Messlatte auf den Boden und steig drüber. Hauptsache Bewegung."},
        {"90 Tage. Der beste Zeitpunkt war vor drei Monaten. Der zweitbeste ist jetzt."},
    };

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm == null || nm.areNotificationsEnabled();
    }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("down", Context.MODE_PRIVATE); }

    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CH_REMIND, "Erinnerungen & Updates", NotificationManager.IMPORTANCE_DEFAULT));
        NotificationChannel ci = new NotificationChannel(CH_CIRCUIT, "Zirkel-Timer", NotificationManager.IMPORTANCE_LOW);
        ci.setShowBadge(false);
        nm.createNotificationChannel(ci);
        nm.createNotificationChannel(new NotificationChannel(CH_DONE, "Zirkel: Zeit um", NotificationManager.IMPORTANCE_HIGH));
    }

    static PendingIntent open(Context c, String hash, int req) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(MainActivity.HOME + hash), c, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @SuppressWarnings("deprecation")
    static Notification.Builder builder(Context c, String ch) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, ch) : new Notification.Builder(c);
        return b.setSmallIcon(R.drawable.ic_stat).setColor(0xFFD9A43B);
    }

    static void show(Context c, int id, String title, String body, String hash) {
        channels(c);
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
        Notification n = builder(c, CH_REMIND).setContentTitle(title).setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body)).setAutoCancel(true)
                .setContentIntent(open(c, hash, id)).build();
        c.getSystemService(NotificationManager.class).notify(id, n);
    }

    /** Erinnerungs-Job alle paar Stunden (überlebt Neustarts) */
    static void schedule(Context c, boolean on) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null) return;
        if (!on) { js.cancel(JOB); return; }
        JobInfo job = new JobInfo.Builder(JOB, new ComponentName(c, CheckJob.class))
                .setPeriodic(6 * HOUR).setPersisted(true).build();
        js.schedule(job);
    }

    /** Prüft letzte Trainingszeit und Update – wird vom Job aufgerufen */
    static void check(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.getBoolean("notify", false)) return;
        long lw = p.getLong("lastWorkout", 0);
        if (lw > 0) {
            int days = (int) ((System.currentTimeMillis() - lw) / DAY);
            int lvl = 0, idx = -1;
            for (int i = 0; i < LEVELS.length; i++) if (days >= LEVELS[i]) { lvl = LEVELS[i]; idx = i; }
            int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
            if (idx >= 0 && lvl > p.getInt("lastLevel", 0) && hour >= 9 && hour < 21) {
                String[] q = QUOTES[idx];
                show(c, ID_REMIND, days + " Tage kein Training", q[new Random().nextInt(q.length)], "#/home");
                p.edit().putInt("lastLevel", lvl).apply();
            }
        }
        // Neue Version der Web-App?
        try {
            java.net.HttpURLConnection con = (java.net.HttpURLConnection) new java.net.URL(MainActivity.HOME + "version.json?t=" + System.currentTimeMillis()).openConnection();
            con.setConnectTimeout(8000); con.setReadTimeout(8000);
            if (con.getResponseCode() == 200) {
                String s = new java.util.Scanner(con.getInputStream(), "UTF-8").useDelimiter("\\A").next();
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("\"version\"\\s*:\\s*\"([^\"]+)\"").matcher(s);
                if (m.find()) {
                    String v = m.group(1), seen = p.getString("seenVersion", "");
                    if (!seen.isEmpty() && !seen.equals(v)) show(c, ID_UPDATE, "Down " + v.replaceAll("\\.0$", ""), "Es gibt ein neues Update – check's direkt aus. 🔥", "#/home");
                    p.edit().putString("seenVersion", v).apply();
                }
            }
            con.disconnect();
        } catch (Exception ignored) { }
    }

    /* ---------- Zirkel ---------- */
    static void circuitStart(Context c, long endAt, String name, int rounds, String station) {
        channels(c);
        prefs(c).edit().putLong("ciEnd", endAt).putString("ciName", name).putInt("ciRounds", rounds).putString("ciStation", station).apply();
        if (Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            Notification.Builder b = builder(c, CH_CIRCUIT).setContentTitle(name + " · Runde " + (rounds + 1))
                    .setContentText(station == null || station.isEmpty() ? "Zirkel läuft" : station)
                    .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(true).setWhen(endAt).setUsesChronometer(true)
                    .setContentIntent(open(c, "#/circuit", ID_CIRCUIT));
            if (Build.VERSION.SDK_INT >= 24) b.setChronometerCountDown(true);
            if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(Math.max(1000, endAt - System.currentTimeMillis()));
            c.getSystemService(NotificationManager.class).notify(ID_CIRCUIT, b.build());
        }
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, endAt, doneIntent(c));
        updateWidgets(c);
    }

    static void circuitStop(Context c) {
        prefs(c).edit().remove("ciEnd").apply();
        c.getSystemService(NotificationManager.class).cancel(ID_CIRCUIT);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am != null) am.cancel(doneIntent(c));
        updateWidgets(c);
    }

    static PendingIntent doneIntent(Context c) {
        Intent i = new Intent(c, CircuitAlarm.class);
        return PendingIntent.getBroadcast(c, 5, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void circuitDone(Context c) {
        SharedPreferences p = prefs(c);
        if (p.getLong("ciEnd", 0) == 0) return;
        p.edit().remove("ciEnd").apply();
        c.getSystemService(NotificationManager.class).cancel(ID_CIRCUIT);
        channels(c);
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) { updateWidgets(c); return; }
        Notification n = builder(c, CH_DONE).setContentTitle("Zeit um! 🔔").setContentText("Trag ein, wie viele Runden du geschafft hast.")
                .setAutoCancel(true).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH)
                .setContentIntent(open(c, "#/circuit", ID_DONE)).build();
        c.getSystemService(NotificationManager.class).notify(ID_DONE, n);
        updateWidgets(c);
    }

    static void updateWidgets(Context c) {
        AppWidgetManager wm = AppWidgetManager.getInstance(c);
        int[] ids = wm.getAppWidgetIds(new ComponentName(c, CircuitWidget.class));
        if (ids.length == 0) return;
        wm.updateAppWidget(ids, widgetViews(c));
    }

    static RemoteViews widgetViews(Context c) {
        SharedPreferences p = prefs(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_circuit);
        long end = p.getLong("ciEnd", 0), now = System.currentTimeMillis();
        if (end > now) {
            v.setViewVisibility(R.id.w_clock, android.view.View.VISIBLE);
            v.setViewVisibility(R.id.w_idle, android.view.View.GONE);
            v.setChronometer(R.id.w_clock, SystemClock.elapsedRealtime() + (end - now), null, true);
            if (Build.VERSION.SDK_INT >= 24) v.setChronometerCountDown(R.id.w_clock, true);
            v.setTextViewText(R.id.w_label, (p.getString("ciName", "Zirkel") + " · Runde " + (p.getInt("ciRounds", 0) + 1)).toUpperCase());
            v.setTextViewText(R.id.w_sub, p.getString("ciStation", ""));
            v.setOnClickPendingIntent(R.id.w_root, open(c, "#/circuit", 11));
        } else {
            v.setViewVisibility(R.id.w_clock, android.view.View.GONE);
            v.setViewVisibility(R.id.w_idle, android.view.View.VISIBLE);
            long lw = p.getLong("lastWorkout", 0);
            int days = lw > 0 ? (int) ((now - lw) / DAY) : -1;
            v.setTextViewText(R.id.w_label, "DOWN");
            v.setTextViewText(R.id.w_idle, days < 0 ? "Los geht's" : days == 0 ? "Heute ✓" : days + (days == 1 ? " Tag" : " Tage"));
            v.setTextViewText(R.id.w_sub, days < 0 ? "Tippen: Zirkel starten" : days == 0 ? "Stark. Morgen wieder." : "seit dem letzten Training · Tippen für Zirkel");
            v.setOnClickPendingIntent(R.id.w_root, open(c, "#/circuit", 12));
        }
        return v;
    }
}
