package com.app.lalider;

import android.os.Bundle;

import androidx.activity.EdgeToEdge;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LiveRadioPlugin.class);
        super.onCreate(savedInstanceState);
        // Draw behind the status and navigation bars on every Android version,
        // the way Android 15 and newer already do. The screens keep clear of the
        // bars using the safe-area padding in styles.css.
        // This must come after super.onCreate: there the app's own theme is in
        // place. Before it, the window was built with the launch theme and showed
        // the app name over a squashed splash picture across the top.
        EdgeToEdge.enable(this);
    }
}
