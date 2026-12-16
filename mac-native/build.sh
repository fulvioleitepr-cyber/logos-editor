#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
swift build -c release --arch arm64
APP="$PWD/dist/Logos Edition Preview.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp .build/arm64-apple-macosx/release/LogosMac "$APP/Contents/MacOS/LogosMac"
cp Info.plist "$APP/Contents/Info.plist"
# Render the vector icon into a macOS Retina iconset using Swift/AppKit.
swift Icon.swift "$PWD/dist/Logos.iconset"
iconutil -c icns "$PWD/dist/Logos.iconset" -o "$APP/Contents/Resources/Logos.icns"
codesign --force --sign - "$APP"
codesign --verify --strict "$APP"
ditto -c -k --keepParent "$APP" "$PWD/dist/Logos-Mac-arm64-preview.zip"
hdiutil create -volname "Logos Edition Preview" -srcfolder "$APP" -ov -format UDZO "$PWD/dist/Logos-Mac-arm64-preview.dmg"
