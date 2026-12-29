package io.github.falapps001.timetracker;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Sinkron di latar belakang: tiap 15 menit, dan segera setelah ada ketukan di widget atau kabar dari FCM. */
public class SyncJob extends JobService {

    static void periodic(Context c) {
        JobScheduler j = c.getSystemService(JobScheduler.class);
        if (j.getPendingJob(1) == null) j.schedule(job(c, 1).setPeriodic(15 * Core.MIN).setPersisted(true).build());
    }

    static void now(Context c) {
        c.getSystemService(JobScheduler.class).schedule(job(c, 2).setExpedited(true).build());
    }

    private static JobInfo.Builder job(Context c, int id) {
        return new JobInfo.Builder(id, new ComponentName(c, SyncJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            boolean ok = Sync.run(this);
            Engine.refresh(this);
            jobFinished(p, !ok && p.getJobId() == 2);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return true;
    }
}
