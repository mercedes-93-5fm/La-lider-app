import Foundation
import AVFoundation
import MediaPlayer
import UIKit
import Capacitor

/**
 * The iPhone radio player for La Líder (the same "LiveRadio" name that www/app.js
 * uses on Android). It keeps the live stream playing with the screen locked or the
 * app in the background, shows La Líder on the lock screen and in Control Center,
 * answers the play/pause buttons there and on headphones or in the car, and
 * reconnects by itself a few times if the signal drops.
 */
@objc(LiveRadioPlugin)
public class LiveRadioPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LiveRadioPlugin"
    public let jsName = "LiveRadio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getState", returnType: CAPPluginReturnPromise)
    ]

    static let defaultStream = "https://s5.radio.co/sd7364aa98/listen"
    private static let maxRetries = 5

    private var player: AVPlayer?
    private var statusObserver: NSKeyValueObservation?
    private var itemObserver: NSKeyValueObservation?
    private var streamUrl = LiveRadioPlugin.defaultStream
    private var subtitle = "En vivo · Knoxville"
    private var wantPlaying = false      // the listener wants sound (like Android's playWhenReady)
    private var gaveUp = false           // stopped after several failed reconnects
    private var retries = 0
    private var retryWork: DispatchWorkItem?
    private var remoteReady = false

    override public func load() {
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(onInterruption(_:)), name: AVAudioSession.interruptionNotification, object: nil)
        nc.addObserver(self, selector: #selector(onRouteChange(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        nc.addObserver(self, selector: #selector(onItemProblem(_:)), name: .AVPlayerItemFailedToPlayToEndTime, object: nil)
        nc.addObserver(self, selector: #selector(onItemProblem(_:)), name: .AVPlayerItemPlaybackStalled, object: nil)
        nc.addObserver(self, selector: #selector(onItemProblem(_:)), name: .AVPlayerItemDidPlayToEndTime, object: nil)
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - Calls from the app screens

    @objc func play(_ call: CAPPluginCall) {
        let url = call.getString("url") ?? LiveRadioPlugin.defaultStream
        guard url.hasPrefix("https://") else {
            call.reject("La dirección del sonido debe empezar con https://")
            return
        }
        DispatchQueue.main.async {
            self.streamUrl = url
            if let s = call.getString("subtitle"), !s.isEmpty { self.subtitle = s }
            self.retries = 0
            self.gaveUp = false
            self.start()
            call.resolve()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.stopPlayback(keepLockScreen: false)
            call.resolve()
        }
    }

    @objc func getState(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(self.state())
        }
    }

    // MARK: - Player

    private func start() {
        retryWork?.cancel()
        wantPlaying = true
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [])
            try session.setActive(true)
        } catch {
            notifyListeners("error", data: ["message": "audio session: \(error.localizedDescription)"])
        }
        setUpRemoteCommands()

        guard let u = URL(string: streamUrl) else { return }
        // A fresh connection each time, so listeners hear what is live now.
        let item = AVPlayerItem(url: u)
        item.preferredForwardBufferDuration = 4
        if player == nil {
            let p = AVPlayer()
            p.automaticallyWaitsToMinimizeStalling = true
            statusObserver = p.observe(\.timeControlStatus, options: [.new]) { [weak self] _, _ in
                DispatchQueue.main.async { self?.playerChanged() }
            }
            player = p
        }
        itemObserver = item.observe(\.status, options: [.new]) { [weak self] it, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                if it.status == .failed { self.retryOrGiveUp() } else { self.playerChanged() }
            }
        }
        player?.replaceCurrentItem(with: item)
        player?.play()
        updateNowPlaying()
        sendState()
    }

    private func stopPlayback(keepLockScreen: Bool) {
        retryWork?.cancel()
        wantPlaying = false
        player?.pause()
        player?.replaceCurrentItem(with: nil)
        itemObserver = nil
        if keepLockScreen {
            updateNowPlaying()      // stays on the lock screen, paused, so Play works again
        } else {
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
        sendState()
    }

    private func retryOrGiveUp() {
        guard wantPlaying else { return }
        if retries < LiveRadioPlugin.maxRetries {
            retries += 1
            let work = DispatchWorkItem { [weak self] in
                guard let self = self, self.wantPlaying else { return }
                self.start()
            }
            retryWork = work
            DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(1500 * retries), execute: work)
            sendState()
        } else {
            gaveUp = true
            stopPlayback(keepLockScreen: true)
        }
    }

    private func playerChanged() {
        if player?.timeControlStatus == .playing { retries = 0; gaveUp = false }
        updateNowPlaying()
        sendState()
    }

    @objc private func onItemProblem(_ note: Notification) {
        guard let item = note.object as? AVPlayerItem, item === player?.currentItem else { return }
        DispatchQueue.main.async { self.retryOrGiveUp() }
    }

    @objc private func onInterruption(_ note: Notification) {
        guard let info = note.userInfo,
              let raw = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        DispatchQueue.main.async {
            switch type {
            case .began:
                // A phone call or alarm took the sound. Remember that the listener wanted it.
                self.player?.pause()
                self.sendState()
            case .ended:
                let optRaw = info[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0
                if self.wantPlaying && AVAudioSession.InterruptionOptions(rawValue: optRaw).contains(.shouldResume) {
                    self.retries = 0
                    self.start()
                } else if self.wantPlaying {
                    self.stopPlayback(keepLockScreen: true)
                }
            @unknown default:
                break
            }
        }
    }

    @objc private func onRouteChange(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              let reason = AVAudioSession.RouteChangeReason(rawValue: raw),
              reason == .oldDeviceUnavailable else { return }
        // Headphones unplugged or the car disconnected: pause instead of playing out loud.
        DispatchQueue.main.async {
            if self.wantPlaying { self.stopPlayback(keepLockScreen: true) }
        }
    }

    // MARK: - Lock screen, Control Center, headphones, car

    private func setUpRemoteCommands() {
        guard !remoteReady else { return }
        remoteReady = true
        let rc = MPRemoteCommandCenter.shared()
        rc.playCommand.isEnabled = true
        rc.playCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            self.retries = 0; self.gaveUp = false
            self.start()
            return .success
        }
        rc.pauseCommand.isEnabled = true
        rc.pauseCommand.addTarget { [weak self] _ in
            self?.stopPlayback(keepLockScreen: true)
            return .success
        }
        rc.stopCommand.isEnabled = true
        rc.stopCommand.addTarget { [weak self] _ in
            self?.stopPlayback(keepLockScreen: true)
            return .success
        }
        rc.togglePlayPauseCommand.isEnabled = true
        rc.togglePlayPauseCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            if self.wantPlaying { self.stopPlayback(keepLockScreen: true) } else { self.retries = 0; self.gaveUp = false; self.start() }
            return .success
        }
        // A live station has nothing to skip or scrub.
        [rc.nextTrackCommand, rc.previousTrackCommand, rc.skipForwardCommand,
         rc.skipBackwardCommand, rc.seekForwardCommand, rc.seekBackwardCommand].forEach { $0.isEnabled = false }
        rc.changePlaybackPositionCommand.isEnabled = false
    }

    private lazy var artwork: MPMediaItemArtwork? = {
        guard let path = Bundle.main.path(forResource: "logo", ofType: "png", inDirectory: "public/assets"),
              let img = UIImage(contentsOfFile: path) else { return nil }
        return MPMediaItemArtwork(boundsSize: img.size) { _ in img }
    }()

    private func updateNowPlaying() {
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: "La Líder 93.5 FM",
            MPMediaItemPropertyArtist: subtitle,
            MPMediaItemPropertyAlbumTitle: "En vivo · Knoxville",
            MPNowPlayingInfoPropertyIsLiveStream: true,
            MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue,
            MPNowPlayingInfoPropertyPlaybackRate: player?.timeControlStatus == .playing ? 1.0 : 0.0
        ]
        if let art = artwork { info[MPMediaItemPropertyArtwork] = art }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        if #available(iOS 13.0, *) {
            MPNowPlayingInfoCenter.default().playbackState = wantPlaying ? .playing : .paused
        }
    }

    // MARK: - State sent to www/app.js (same fields as Android)

    private func state() -> [String: Any] {
        let status = player?.timeControlStatus
        let idle = player?.currentItem == nil
        return [
            "playing": status == .playing,
            "playWhenReady": wantPlaying,
            "buffering": wantPlaying && !idle && status != .playing,
            "idle": idle,
            "gaveUp": gaveUp,
            "title": "La Líder 93.5 FM"
        ]
    }

    private func sendState() {
        notifyListeners("state", data: state())
    }
}
