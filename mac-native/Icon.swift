import AppKit
let dir = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
for size in [16,32,128,256,512] {
    for scale in [1,2] {
        let px = size * scale
        let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
        let s = CGFloat(px)
        NSColor.clear.setFill()
        NSRect(x:0,y:0,width:s,height:s).fill()
        let bg = NSBezierPath(roundedRect: NSRect(x:s*0.055,y:s*0.055,width:s*0.89,height:s*0.89), xRadius:s*0.20,yRadius:s*0.20)
        NSColor(srgbRed:0.063,green:0.176,blue:0.329,alpha:1).setFill()
        bg.fill()
        let attrs: [NSAttributedString.Key:Any] = [.font: NSFont(name:"Georgia-Bold",size:s*0.59) ?? NSFont.boldSystemFont(ofSize:s*0.59), .foregroundColor:NSColor(srgbRed:0.894,green:0.761,blue:0.486,alpha:1)]
        let mark = NSAttributedString(string:"L",attributes:attrs)
        let ms = mark.size()
        mark.draw(at:NSPoint(x:(s-ms.width)/2,y:(s-ms.height)/2))
        NSGraphicsContext.restoreGraphicsState()
        let suffix = scale == 2 ? "@2x" : ""
        try bitmap.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent("icon_\(size)x\(size)\(suffix).png"))
    }
}
