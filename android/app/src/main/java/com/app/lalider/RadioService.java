package com.app.lalider;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.session.LibraryResult;
import androidx.media3.session.MediaLibraryService;
import androidx.media3.session.MediaSession;

import com.google.common.collect.ImmutableList;
import com.google.common.util.concurrent.Futures;
import com.google.common.util.concurrent.ListenableFuture;

import java.util.ArrayList;
import java.util.List;

/**
 * Plays the La Líder live stream in the background (screen off, other apps open),
 * shows the player in the notification and lock screen, and lists the station
 * for Android Auto in the car.
 */
public class RadioService extends MediaLibraryService {

    static final String LIVE_ID = "la-lider-en-vivo";
    static final String ROOT_ID = "la-lider-root";
    // Used when the car or a Bluetooth button starts the radio before the app has.
    static final String DEFAULT_STREAM = "https://s5.radio.co/sd7364aa98/listen";
    private static final String PREFS = "la_lider_radio";
    private static final int MAX_RETRIES = 5;

    private ExoPlayer player;
    private MediaLibrarySession session;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private int retries = 0;

    static void saveStreamUrl(Context ctx, String url) {
        ctx.getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("url", url).apply();
    }

    private String streamUrl() {
        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        return p.getString("url", DEFAULT_STREAM);
    }

    private Uri artworkUri() {
        return Uri.parse("android.resource://" + getPackageName() + "/" + R.drawable.radio_logo);
    }

    MediaItem liveItem(@Nullable String url, @Nullable String subtitle) {
        String u = url != null ? url : streamUrl();
        return new MediaItem.Builder()
                .setMediaId(LIVE_ID)
                .setUri(u)
                .setMediaMetadata(new MediaMetadata.Builder()
                        .setTitle("La Líder 93.5 FM")
                        .setArtist(subtitle != null ? subtitle : "En vivo · Knoxville")
                        .setStation("La Líder 93.5 FM")
                        .setArtworkUri(artworkUri())
                        .setIsPlayable(true)
                        .setIsBrowsable(false)
                        .setMediaType(MediaMetadata.MEDIA_TYPE_RADIO_STATION)
                        .build())
                .build();
    }

    @Override
    public void onCreate() {
        super.onCreate();
        player = new ExoPlayer.Builder(this)
                .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(C.USAGE_MEDIA)
                        .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                        .build(), /* handleAudioFocus= */ true)
                .setHandleAudioBecomingNoisy(true)          // pause when headphones are unplugged
                .setWakeMode(C.WAKE_MODE_NETWORK)          // keep CPU and Wi-Fi awake while playing
                .build();

        // If the signal drops, reconnect by itself a few times before giving up.
        player.addListener(new Player.Listener() {
            @Override
            public void onPlayerError(@NonNull PlaybackException error) {
                if (retries >= MAX_RETRIES) { retries = 0; player.setPlayWhenReady(false); return; }
                retries++;
                handler.postDelayed(() -> {
                    MediaItem cur = player.getCurrentMediaItem();
                    player.setMediaItem(cur != null ? cur : liveItem(null, null));
                    player.prepare();
                    player.play();
                }, 2000L * retries);
            }

            @Override
            public void onIsPlayingChanged(boolean isPlaying) {
                if (isPlaying) retries = 0;
            }
        });

        session = new MediaLibrarySession.Builder(this, player, new LibraryCallback()).build();
    }

    @Nullable
    @Override
    public MediaLibrarySession onGetSession(@NonNull MediaSession.ControllerInfo controllerInfo) {
        return session;
    }

    @Override
    public void onTaskRemoved(@Nullable Intent rootIntent) {
        // App swiped away: keep playing if the radio is on, otherwise close.
        if (player == null || !player.getPlayWhenReady() || player.getMediaItemCount() == 0) {
            stopSelf();
        }
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (session != null) { session.release(); session = null; }
        if (player != null) { player.release(); player = null; }
        super.onDestroy();
    }

    /** What the car (Android Auto) and other media controllers see. */
    private class LibraryCallback implements MediaLibrarySession.Callback {

        @NonNull
        @Override
        public ListenableFuture<LibraryResult<MediaItem>> onGetLibraryRoot(
                @NonNull MediaLibrarySession s, @NonNull MediaSession.ControllerInfo browser,
                @Nullable LibraryParams params) {
            MediaItem root = new MediaItem.Builder()
                    .setMediaId(ROOT_ID)
                    .setMediaMetadata(new MediaMetadata.Builder()
                            .setTitle("La Líder 93.5 FM")
                            .setIsBrowsable(true)
                            .setIsPlayable(false)
                            .setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_RADIO_STATIONS)
                            .build())
                    .build();
            return Futures.immediateFuture(LibraryResult.ofItem(root, params));
        }

        @NonNull
        @Override
        public ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> onGetChildren(
                @NonNull MediaLibrarySession s, @NonNull MediaSession.ControllerInfo browser,
                @NonNull String parentId, int page, int pageSize, @Nullable LibraryParams params) {
            ImmutableList<MediaItem> kids = ROOT_ID.equals(parentId)
                    ? ImmutableList.of(liveItem(null, null)) : ImmutableList.of();
            return Futures.immediateFuture(LibraryResult.ofItemList(kids, params));
        }

        @NonNull
        @Override
        public ListenableFuture<LibraryResult<MediaItem>> onGetItem(
                @NonNull MediaLibrarySession s, @NonNull MediaSession.ControllerInfo browser,
                @NonNull String mediaId) {
            if (LIVE_ID.equals(mediaId)) return Futures.immediateFuture(LibraryResult.ofItem(liveItem(null, null), null));
            return Futures.immediateFuture(LibraryResult.ofError(LibraryResult.RESULT_ERROR_BAD_VALUE));
        }

        // The car only sends an ID; turn it into the real stream address.
        @NonNull
        @Override
        public ListenableFuture<List<MediaItem>> onAddMediaItems(
                @NonNull MediaSession s, @NonNull MediaSession.ControllerInfo controller,
                @NonNull List<MediaItem> mediaItems) {
            List<MediaItem> out = new ArrayList<>();
            for (MediaItem m : mediaItems) {
                if (m.localConfiguration != null) out.add(m);
                else out.add(liveItem(null, null));
            }
            return Futures.immediateFuture(out);
        }

        // Bluetooth / car "play" button when nothing is loaded yet.
        @NonNull
        @Override
        public ListenableFuture<MediaSession.MediaItemsWithStartPosition> onPlaybackResumption(
                @NonNull MediaSession s, @NonNull MediaSession.ControllerInfo controller) {
            return Futures.immediateFuture(new MediaSession.MediaItemsWithStartPosition(
                    ImmutableList.of(liveItem(null, null)), 0, C.TIME_UNSET));
        }
    }
}
