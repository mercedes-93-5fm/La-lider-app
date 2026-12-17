import UIKit
import WebKit
import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LiveRadioPlugin())
        #if DEBUG
        MainViewController.checkLog("native: LiveRadio registered")
        addScreenshotHelper()
        #endif
    }

    #if DEBUG
    // Used only by the iPhone build check on GitHub: opens one tab at start for the
    // App Store screenshots and notes what happened in Documents/check.txt.
    // Capacitor sets up the web page before the first load, so scripts go in here.
    private func addScreenshotHelper() {
        guard let controller = webView?.configuration.userContentController else {
            MainViewController.checkLog("native: no web view yet")
            return
        }
        let raw = ProcessInfo.processInfo.environment["LALIDER_SCREEN"]
            ?? UserDefaults.standard.string(forKey: "lalider_screen")
        MainViewController.checkLog("native: screen setting = \(raw ?? "none")")
        controller.add(CheckLogHandler(), name: "laliderCheck")
        let screen = (raw ?? "").filter { $0.isLetter }
        let js = """
        (function(){var s='\(screen)',n=0,ok=0;function log(m){try{window.webkit.messageHandlers.laliderCheck.postMessage(m);}catch(e){}}
        log('js: loaded, LiveRadio available = '+!!(window.Capacitor&&Capacitor.isPluginAvailable&&Capacitor.isPluginAvailable('LiveRadio')));
        if(!s)return;var t=setInterval(function(){n++;var v=document.getElementById('v-'+s);var b=document.querySelector('nav [data-go='+s+'], [data-go='+s+']');
        if(v&&b&&n>4){if(v.classList.contains('hidden')){ok=0;b.click();}else if(++ok>=3){log('js: showing '+s);clearInterval(t);}}
        if(n>60){log('js: gave up on '+s+' v='+!!v+' b='+!!b);clearInterval(t);}},500);})();
        """
        controller.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
    }
    #endif

    #if DEBUG
    static func checkLog(_ line: String) {
        guard let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        let url = dir.appendingPathComponent("check.txt")
        let data = Data((line + "\n").utf8)
        if let h = try? FileHandle(forWritingTo: url) { h.seekToEndOfFile(); h.write(data); h.closeFile() }
        else { try? data.write(to: url) }
    }
    #endif
}

#if DEBUG
private class CheckLogHandler: NSObject, WKScriptMessageHandler {
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        MainViewController.checkLog("\(message.body)")
    }
}
#endif
