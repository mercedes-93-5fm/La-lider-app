package com.app.lalider;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LiveRadioPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
