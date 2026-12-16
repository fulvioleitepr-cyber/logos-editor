// swift-tools-version: 5.9
import PackageDescription
let package = Package(name: "LogosMac", platforms: [.macOS(.v13)], products: [.executable(name: "LogosMac", targets: ["LogosMac"])], targets: [.executableTarget(name: "LogosMac")])
