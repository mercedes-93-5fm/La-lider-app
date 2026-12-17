import UIKit
import WebKit
import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LiveRadioPlugin())
    }

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        #if DEBUG
        // Used only by the screenshot step of the iPhone build check: opens one tab at start.
        let raw = ProcessInfo.processInfo.environment["LALIDER_SCREEN"]
            ?? UserDefaults.standard.string(forKey: "lalider_screen")
        NSLog("LALIDER screen hook: %@", raw ?? "none")
        if let raw = raw {
            let screen = raw.filter { $0.isLetter }
            if !screen.isEmpty {
                let js = """
                (function(){var s='\(screen)',n=0,ok=0;var t=setInterval(function(){n++;var v=document.getElementById('v-'+s);var b=document.querySelector('nav [data-go='+s+'], [data-go='+s+']');if(v&&b&&n>4){if(v.classList.contains('hidden')){ok=0;b.click();}else if(++ok>=3){clearInterval(t);}}if(n>60)clearInterval(t);},500);})();
                """
                config.userContentController.addUserScript(
                    WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
            }
        }
        #endif
        return config
    }
}
