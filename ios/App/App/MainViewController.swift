import UIKit
import WebKit
import Capacitor

/// The app's main screen. It is Capacitor's usual web view, plus La Líder's own
/// radio player (LiveRadioPlugin.swift), which lives inside the app.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LiveRadioPlugin())
        #if DEBUG
        // Test builds only: the App Store screenshot job (.github/workflows/ios.yml)
        // opens a given screen with LALIDER_SCREEN=comunidad and similar. Not in the store build.
        if let raw = ProcessInfo.processInfo.environment["LALIDER_SCREEN"] {
            let screen = raw.filter { $0.isLetter }
            if !screen.isEmpty {
                let js = "window.addEventListener('load',function(){setTimeout(function(){var b=document.querySelector('[data-go=\(screen)]');if(b)b.click();},1500);});"
                webView?.configuration.userContentController.addUserScript(
                    WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
            }
        }
        #endif
    }
}
