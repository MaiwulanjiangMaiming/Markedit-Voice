import AppKit

// Handle NSWorkspace's launch event before starting the on-demand worker.
final class Engine: NSObject, NSApplicationDelegate {
    let worker = Process()
    func applicationDidFinishLaunching(_ notification: Notification) {
        let home = Bundle.main.bundleURL.deletingLastPathComponent()
        worker.currentDirectoryURL = home
        worker.executableURL = home.appendingPathComponent("runtime/bin/python")
        worker.arguments = ["-I", "-B", home.appendingPathComponent("service.py").path]
        worker.standardOutput = FileHandle.nullDevice
        worker.standardError = FileHandle.nullDevice
        worker.terminationHandler = { _ in DispatchQueue.main.async { NSApp.terminate(nil) } }
        do { try worker.run() } catch { NSApp.terminate(nil) }
    }
    func applicationWillTerminate(_ notification: Notification) {
        if worker.isRunning { worker.terminate() }
    }
}
let app = NSApplication.shared
let delegate = Engine()
app.delegate = delegate
app.setActivationPolicy(.prohibited)
app.run()
