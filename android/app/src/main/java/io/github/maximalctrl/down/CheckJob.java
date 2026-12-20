package io.github.maximalctrl.down;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Läuft alle paar Stunden: Trainingspause prüfen, auf neue Version prüfen, Widget auffrischen */
public class CheckJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try { Notify.check(getApplicationContext()); Notify.updateWidgets(getApplicationContext()); Notify.scheduleHabits(getApplicationContext()); }
            finally { jobFinished(params, false); }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }
}
