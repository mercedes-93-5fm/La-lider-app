package com.app.lalider;

import android.os.Bundle;

import androidx.activity.EdgeToEdge;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Draw behind the status and navigation bars on every Android version,
        // the way Android 15 and newer already do. The screens keep clear of the
        // bars using the safe-area padding in styles.css.
        EdgeToEdge.enable(this);
        registerPlugin(LiveRadioPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
