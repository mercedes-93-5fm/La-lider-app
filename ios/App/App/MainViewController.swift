import UIKit
import Capacitor

/// The app's main screen. It is Capacitor's usual web view, plus La Líder's own
/// radio player (LiveRadioPlugin.swift), which lives inside the app.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LiveRadioPlugin())
    }

    #if DEBUG
    // Test builds only: the App Store screenshot job (.github/workflows/ios.yml)
    // opens a given screen with LALIDER_SCREEN=comunidad and similar. Not in the store build.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard let raw = ProcessInfo.processInfo.environment["LALIDER_SCREEN"] else { return }
        let screen = raw.filter { $0.isLetter }
        guard !screen.isEmpty else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { [weak self] in
            let js = "(function(){var b=document.querySelector('[data-go=\"\(screen)\"]');if(b)b.click();})()"
            self?.webView?.evaluateJavaScript(js, completionHandler: nil)
        }
    }
    #endif
}
