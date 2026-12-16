import AppKit
import WebKit

final class LogosDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    private var status: NSTextField!
    private let origin = URL(string: "https://fulvioleitepr-cyber.github.io/logos-editor/")!
    private let gold = NSColor(srgbRed: 228/255, green: 194/255, blue: 124/255, alpha: 1)
    private let navy = NSColor(srgbRed: 16/255, green: 45/255, blue: 84/255, alpha: 1)

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        let script = WKUserScript(source: """
        document.documentElement.classList.add('logos-native-mac');
        document.body.classList.add('logos726-desktop');
        const style = document.createElement('style');
        style.textContent = 'body>header #logos728-brand{visibility:hidden!important}';
        (document.head || document.documentElement).appendChild(style);
        """, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
        config.userContentController.addUserScript(script)
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1260, height: 840),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Logos Edition"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.isMovableByWindowBackground = true
        window.minSize = NSSize(width: 760, height: 500)
        window.backgroundColor = navy
        window.appearance = NSAppearance(named: .aqua)
        let root = NSView()
        root.wantsLayer = true
        root.layer?.backgroundColor = navy.cgColor
        window.contentView = root
        let header = NSView()
        header.translatesAutoresizingMaskIntoConstraints = false
        let brand = NSTextField(labelWithString: "Logos Edition")
        brand.font = NSFont(name: "Georgia-Bold", size: 18) ?? .systemFont(ofSize: 18, weight: .semibold)
        brand.textColor = gold
        brand.alignment = .center
        brand.translatesAutoresizingMaskIntoConstraints = false
        status = NSTextField(labelWithString: "")
        status.textColor = NSColor(white: 0.85, alpha: 1)
        status.font = .systemFont(ofSize: 11)
        status.translatesAutoresizingMaskIntoConstraints = false
        let refresh = NSButton(title: "Atualizar", target: self, action: #selector(updateEditor))
        refresh.bezelStyle = .rounded
        refresh.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(header)
        header.addSubview(brand)
        header.addSubview(status)
        header.addSubview(refresh)
        root.addSubview(web)
        NSLayoutConstraint.activate([
            header.topAnchor.constraint(equalTo: root.topAnchor),
            header.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            header.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            header.heightAnchor.constraint(equalToConstant: 44),
            brand.centerXAnchor.constraint(equalTo: header.centerXAnchor),
            brand.centerYAnchor.constraint(equalTo: header.centerYAnchor, constant: 3),
            status.leadingAnchor.constraint(equalTo: header.leadingAnchor, constant: 90),
            status.centerYAnchor.constraint(equalTo: brand.centerYAnchor),
            refresh.trailingAnchor.constraint(equalTo: header.trailingAnchor, constant: -12),
            refresh.centerYAnchor.constraint(equalTo: brand.centerYAnchor),
            web.topAnchor.constraint(equalTo: header.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: root.bottomAnchor)
        ])
        let menu = NSMenu()
        let appItem = NSMenuItem()
        menu.addItem(appItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Encerrar Logos", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        let editItem = NSMenuItem()
        menu.addItem(editItem)
        let edit = NSMenu(title: "Editar")
        for (label, action, key) in [("Desfazer","undo:","z"),("Recortar","cut:","x"),("Copiar","copy:","c"),("Colar","paste:","v"),("Selecionar tudo","selectAll:","a")] {
            edit.addItem(withTitle: label, action: NSSelectorFromString(action), keyEquivalent: key)
        }
        edit.addItem(.separator())
        let printItem = NSMenuItem(title: "Imprimir / PDF", action: #selector(printEditor), keyEquivalent: "p")
        printItem.target = self
        edit.addItem(printItem)
        editItem.submenu = edit
        NSApplication.shared.mainMenu = menu
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApplication.shared.activate(ignoringOtherApps: true)
        loadEditor()
    }
    private func loadEditor() {
        web.load(URLRequest(url: origin, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30))
    }
    @objc private func updateEditor() {
        web.evaluateJavaScript("typeof save === 'function' && save() === true") { [weak self] result, _ in
            guard let self = self else { return }
            if (result as? Bool) == true { self.loadEditor() }
            else {
                let alert = NSAlert()
                alert.messageText = "Não foi possível confirmar o salvamento."
                alert.informativeText = "Exporte uma cópia antes de atualizar."
                alert.runModal()
            }
        }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { status.stringValue = "" }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { status.stringValue = "Sem conexão" }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if navigationAction.shouldPerformDownload { decisionHandler(.download); return }
        guard let u = navigationAction.request.url else { decisionHandler(.cancel); return }
        if u.scheme == "https" && u.host == origin.host && u.path.hasPrefix("/logos-editor/") { decisionHandler(.allow) }
        else { decisionHandler(.cancel); if u.scheme == "https" && navigationAction.navigationType == .linkActivated { NSWorkspace.shared.open(u) } }
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = true
        panel.beginSheetModal(for: window) { response in completionHandler(response == .OK ? panel.urls : nil) }
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "OK")
        alert.beginSheetModal(for: window) { _ in completionHandler() }
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "Confirmar")
        alert.addButton(withTitle: "Cancelar")
        alert.beginSheetModal(for: window) { response in completionHandler(response == .alertFirstButtonReturn) }
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let alert = NSAlert()
        alert.messageText = prompt
        let field = NSTextField(string: defaultText ?? "")
        field.frame = NSRect(x: 0, y: 0, width: 300, height: 26)
        alert.accessoryView = field
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancelar")
        alert.beginSheetModal(for: window) { response in completionHandler(response == .alertFirstButtonReturn ? field.stringValue : nil) }
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.beginSheetModal(for: window) { result in completionHandler(result == .OK ? panel.url : nil) }
    }
    func downloadDidFinish(_ download: WKDownload) { status.stringValue = "Arquivo salvo" }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) { status.stringValue = "Falha na exportação" }
    @objc private func printEditor() {
        let info = NSPrintInfo.shared.copy() as! NSPrintInfo
        let operation = web.printOperation(with: info)
        operation.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}
let app = NSApplication.shared
let delegate = LogosDelegate()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
