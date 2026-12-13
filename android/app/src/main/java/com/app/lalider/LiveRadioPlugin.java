package com.app.lalider;

import android.content.ComponentName;

import androidx.core.content.ContextCompat;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.session.MediaController;
import androidx.media3.session.SessionToken;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.common.util.concurrent.ListenableFuture;

/**
 * Bridge between the app's screens (www/app.js) and the native radio player
 * (RadioService), so the stream keeps playing with the screen off.
 */
@CapacitorPlugin(name = "LiveRadio")
public class LiveRadioPlugin extends Plugin {

    private ListenableFuture<MediaController> future;
    private MediaController controller;
    private boolean gaveUp = false;

    private interface WithController { void run(MediaController c); }

    private void withController(WithController job) {
        if (controller != null) { job.run(controller); return; }
        if (future == null) {
            SessionToken token = new SessionToken(getContext(), new ComponentName(getContext(), RadioService.class));
            future = new MediaController.Builder(getContext(), token).buildAsync();
        }
        future.addListener(() -> {
            try {
                if (controller == null) {
                    controller = future.get();
                    controller.addListener(new Player.Listener() {
                        @Override public void onEvents(Player p, Player.Events e) { sendState(); }
                        @Override public void onPlayWhenReadyChanged(boolean pwr, int reason) {
                            // The player itself turned off after several failed reconnects.
                            gaveUp = !pwr && reason == Player.PLAY_WHEN_READY_CHANGE_REASON_USER_REQUEST
                                    && controller != null && controller.getPlaybackState() == Player.STATE_IDLE
                                    && controller.getPlayerError() != null;
                        }
                        @Override public void onPlayerError(PlaybackException error) {
                            JSObject o = new JSObject(); o.put("message", error.getErrorCodeName());
                            notifyListeners("error", o);
                        }
                    });
                }
                job.run(controller);
            } catch (Exception e) {
                JSObject o = new JSObject(); o.put("message", String.valueOf(e.getMessage()));
                notifyListeners("error", o);
            }
        }, ContextCompat.getMainExecutor(getContext()));
    }

    private void sendState() {
        if (controller == null) return;
        JSObject o = new JSObject();
        o.put("playing", controller.isPlaying());
        o.put("playWhenReady", controller.getPlayWhenReady());
        o.put("buffering", controller.getPlaybackState() == Player.STATE_BUFFERING);
        o.put("idle", controller.getPlaybackState() == Player.STATE_IDLE);
        o.put("gaveUp", gaveUp);
        CharSequence t = controller.getMediaMetadata().title;
        o.put("title", t != null ? t.toString() : "");
        notifyListeners("state", o);
    }

    @PluginMethod
    public void play(PluginCall call) {
        String url = call.getString("url", RadioService.DEFAULT_STREAM);
        String subtitle = call.getString("subtitle", null);
        if (!url.startsWith("https://")) { call.reject("La dirección del sonido debe empezar con https://"); return; }
        RadioService.saveStreamUrl(getContext(), url);
        withController(c -> {
            MediaItem item = new MediaItem.Builder()
                    .setMediaId(RadioService.LIVE_ID)
                    .setUri(url)
                    .setMediaMetadata(new androidx.media3.common.MediaMetadata.Builder()
                            .setTitle("La Líder 93.5 FM")
                            .setArtist(subtitle != null ? subtitle : "En vivo · Knoxville")
                            .setStation("La Líder 93.5 FM")
                            .setArtworkUri(android.net.Uri.parse("android.resource://" + getContext().getPackageName() + "/" + R.drawable.radio_logo))
                            .setIsPlayable(true).setIsBrowsable(false)
                            .build())
                    .build();
            gaveUp = false;
            c.setMediaItem(item);
            c.prepare();
            c.play();
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        withController(c -> { c.stop(); c.clearMediaItems(); call.resolve(); });
    }

    @PluginMethod
    public void getState(PluginCall call) {
        withController(c -> {
            JSObject o = new JSObject();
            o.put("playing", c.isPlaying());
            o.put("playWhenReady", c.getPlayWhenReady());
            o.put("buffering", c.getPlaybackState() == Player.STATE_BUFFERING);
            o.put("idle", c.getPlaybackState() == Player.STATE_IDLE);
            call.resolve(o);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (future != null) MediaController.releaseFuture(future);
        controller = null; future = null;
    }
}
