// Builds the mockup's icons from SF Symbols, using the SF Pro font on this Mac.
//
//   swift mockup/tools/build-icons.swift              rebuild every icon the pages use
//   swift mockup/tools/build-icons.swift --find NAME  just look up symbols, change nothing
//
// Every icon in the pages is an inline <svg class="…" data-sf="NAME">, where NAME is
// the symbol's name in the SF Symbols app. This finds each NAME in SF Pro, writes
// mockup/icons/NAME.svg, and refreshes the inline copies in the pages. To change an
// icon, edit its data-sf name and run this again.
//
// SF Pro stores symbols by character code, not by name, and macOS has no public
// name-to-code list. So each symbol is located by having macOS draw it by name and
// picking the SF Pro glyph that looks the same. The SVG is then that glyph's outline.
//
// Needs SF Pro (https://developer.apple.com/fonts/) installed in /Library/Fonts.

import AppKit
import CoreText

let fontPath = "/Library/Fonts/SF-Pro.ttf"
let mockupDir = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent()
let iconsDir = mockupDir.appendingPathComponent("icons")

func fail(_ message: String) -> Never {
    FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
    exit(1)
}

// MARK: - SF Pro, Regular weight, sized so one point is one font unit

guard FileManager.default.fileExists(atPath: fontPath),
      let descriptors = CTFontManagerCreateFontDescriptorsFromURL(URL(fileURLWithPath: fontPath) as CFURL) as? [CTFontDescriptor],
      let baseDescriptor = descriptors.first
else { fail("\(fontPath) not found. Install SF Pro from https://developer.apple.com/fonts/ and run this again.") }

let wghtAxis = 0x7767_6874 // 'wght'
let regular = CTFontDescriptorCreateCopyWithAttributes(baseDescriptor, [kCTFontVariationAttribute: [wghtAxis: 400]] as CFDictionary)
let unitsPerEm = CGFloat(CTFontGetUnitsPerEm(CTFontCreateWithFontDescriptor(regular, 12, nil)))
let font = CTFontCreateWithFontDescriptor(regular, unitsPerEm, nil)
let ascent = CTFontGetAscent(font).rounded()
let descent = CTFontGetDescent(font).rounded()

struct Glyph {
    let code: UInt32
    let glyph: CGGlyph
    let path: CGPath
}

// Every symbol in the font: they live in Unicode's Supplementary Private Use Area-B.
let symbolGlyphs: [Glyph] = {
    let charset = CTFontCopyCharacterSet(font) as CharacterSet
    var result: [Glyph] = []
    for code in UInt32(0x10_0000)...UInt32(0x10_FFFD) {
        guard let scalar = Unicode.Scalar(code), charset.contains(scalar) else { continue }
        var utf16 = Array(String(Character(scalar)).utf16)
        var glyphs = [CGGlyph](repeating: 0, count: utf16.count)
        guard CTFontGetGlyphsForCharacters(font, &utf16, &glyphs, utf16.count), glyphs[0] != 0,
              let path = CTFontCreatePathForGlyph(font, glyphs[0], nil), !path.boundingBoxOfPath.isEmpty
        else { continue }
        result.append(Glyph(code: code, glyph: glyphs[0], path: path))
    }
    return result
}()

// MARK: - Matching a symbol name to its glyph

let side = 40 // compare shapes as 40x40 thumbnails, each scaled to fit and centered

func thumbnail(fitting box: CGRect, draw: (CGContext) -> Void) -> [UInt8] {
    let ctx = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side,
                        space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
    ctx.setFillColor(gray: 1, alpha: 1)
    ctx.fill(CGRect(x: 0, y: 0, width: side, height: side))
    let scale = CGFloat(side - 4) / max(box.width, box.height)
    ctx.translateBy(x: CGFloat(side) / 2, y: CGFloat(side) / 2)
    ctx.scaleBy(x: scale, y: scale)
    ctx.translateBy(x: -box.midX, y: -box.midY)
    draw(ctx)
    let pixels = ctx.data!.bindMemory(to: UInt8.self, capacity: side * side)
    return (0..<side * side).map { 255 - pixels[$0] } // ink = high
}

func glyphThumbnail(_ g: Glyph) -> [UInt8] {
    thumbnail(fitting: g.path.boundingBoxOfPath) { ctx in
        ctx.addPath(g.path)
        ctx.setFillColor(gray: 0, alpha: 1)
        ctx.fillPath()
    }
}

// macOS's own drawing of the named symbol, or nil if there's no symbol by that name.
func systemThumbnail(_ name: String) -> [UInt8]? {
    guard let symbol = NSImage(systemSymbolName: name, accessibilityDescription: nil)?
            .withSymbolConfiguration(.init(pointSize: 64, weight: .regular, scale: .medium)),
          let image = symbol.cgImage(forProposedRect: nil, context: nil, hints: nil)
    else { return nil }

    // Draw it once at full size to find where the ink is.
    let w = image.width, h = image.height
    let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w,
                        space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
    let full = CGRect(x: 0, y: 0, width: w, height: h)
    ctx.setFillColor(gray: 1, alpha: 1)
    ctx.fill(full)
    ctx.draw(image, in: full)
    let pixels = ctx.data!.bindMemory(to: UInt8.self, capacity: w * h)
    var minX = w, maxX = -1, minRow = h, maxRow = -1
    for row in 0..<h {
        for x in 0..<w where pixels[row * w + x] < 128 {
            minX = min(minX, x); maxX = max(maxX, x)
            minRow = min(minRow, row); maxRow = max(maxRow, row)
        }
    }
    guard maxX >= 0 else { return nil }
    let ink = CGRect(x: minX, y: h - 1 - maxRow, width: maxX - minX + 1, height: maxRow - minRow + 1) // rows run top-down

    return thumbnail(fitting: ink) { $0.draw(image, in: full) }
}

struct Match {
    let glyph: Glyph
    let difference: Double // share of the thumbnail that differs, 0...1
    let runnerUp: Double
}

let glyphThumbnails = symbolGlyphs.map(glyphThumbnail)

func find(_ name: String) -> Match? {
    guard let target = systemThumbnail(name) else { return nil }
    var best = (index: -1, score: Int.max), second = Int.max
    for (i, thumb) in glyphThumbnails.enumerated() {
        var score = 0
        for p in 0..<target.count { score += abs(Int(target[p]) - Int(thumb[p])) }
        if score < best.score { second = best.score; best = (i, score) }
        else if score < second { second = score }
    }
    let total = Double(side * side * 255)
    return Match(glyph: symbolGlyphs[best.index], difference: Double(best.score) / total, runnerUp: Double(second) / total)
}

// MARK: - SVG

func number(_ v: CGFloat) -> String {
    let n = Int(v.rounded())
    return n == 0 ? "0" : String(n)
}

func svgPathData(_ path: CGPath) -> String {
    var d = ""
    func pt(_ p: CGPoint) -> String { number(p.x) + " " + number(-p.y) } // SVG's y runs down
    path.applyWithBlock { element in
        let e = element.pointee
        switch e.type {
        case .moveToPoint: d += "M" + pt(e.points[0])
        case .addLineToPoint: d += "L" + pt(e.points[0])
        case .addQuadCurveToPoint: d += "Q" + pt(e.points[0]) + " " + pt(e.points[1])
        case .addCurveToPoint: d += "C" + pt(e.points[0]) + " " + pt(e.points[1]) + " " + pt(e.points[2])
        case .closeSubpath: d += "Z"
        @unknown default: break
        }
    }
    return d
}

// Each icon is framed like a character of SF Pro (its advance width by the font's
// line height) and sized in em, so icons share one scale and center like text.
func svgAttributes(_ g: Glyph) -> String {
    var glyph = g.glyph
    var advance = CGSize.zero
    CTFontGetAdvancesForGlyphs(font, .horizontal, &glyph, &advance, 1)
    let width = advance.width.rounded()
    func em(_ v: CGFloat) -> String { String(format: "%.3fem", Double(v / unitsPerEm)) }
    return "viewBox=\"0 \(number(-ascent)) \(number(width)) \(number(ascent + descent))\" "
        + "width=\"\(em(width))\" height=\"\(em(ascent + descent))\""
}

// MARK: - Run

let args = Array(CommandLine.arguments.dropFirst())

if args.first == "--find" {
    for name in args.dropFirst() {
        guard let m = find(name) else { print("\(name): no symbol by that name on this Mac"); continue }
        print(String(format: "%@  U+%X  differs %.1f%% (next closest %.1f%%)", name, m.glyph.code, m.difference * 100, m.runnerUp * 100))
    }
    exit(0)
}

let fm = FileManager.default
let pages = (try? fm.contentsOfDirectory(at: mockupDir, includingPropertiesForKeys: nil))?
    .filter { $0.pathExtension == "html" }.sorted { $0.lastPathComponent < $1.lastPathComponent } ?? []
let iconTag = try! NSRegularExpression(pattern: #"<svg class="([^"]*)" data-sf="([^"]+)"[^>]*>.*?</svg>"#,
                                       options: [.dotMatchesLineSeparators])

var html: [URL: String] = [:]
var names = Set<String>()
for page in pages {
    let text = try! String(contentsOf: page, encoding: .utf8)
    html[page] = text
    for m in iconTag.matches(in: text, range: NSRange(text.startIndex..., in: text)) {
        names.insert(String(text[Range(m.range(at: 2), in: text)!]))
    }
}
if names.isEmpty { fail("No <svg class=\"…\" data-sf=\"…\"> icons found in \(mockupDir.path).") }

var inline: [String: String] = [:]
var problems: [String] = []
try? fm.createDirectory(at: iconsDir, withIntermediateDirectories: true)

for name in names.sorted() {
    guard let m = find(name) else { problems.append("\(name): no symbol by that name on this Mac"); continue }
    // A real match differs by ~2–12% (macOS may draw a newer version than the font has);
    // far more means SF Pro lacks the symbol.
    guard m.difference < 0.15 else {
        problems.append(String(format: "%@: not in this SF Pro (closest glyph differs %.0f%%); update SF Pro", name, m.difference * 100))
        continue
    }
    let attributes = svgAttributes(m.glyph)
    let path = svgPathData(m.glyph.path)
    inline[name] = "data-sf=\"\(name)\" \(attributes) aria-hidden=\"true\"><path d=\"\(path)\"/></svg>"
    let file = "<svg xmlns=\"http://www.w3.org/2000/svg\" \(attributes) fill=\"currentColor\"><path d=\"\(path)\"/></svg>\n"
    try! file.write(to: iconsDir.appendingPathComponent("\(name).svg"), atomically: true, encoding: .utf8)
    print(String(format: "%-36@ U+%X  (differs %.1f%%, next closest %.1f%%)", name as NSString, m.glyph.code, m.difference * 100, m.runnerUp * 100))
}

if !problems.isEmpty { fail("\n" + problems.joined(separator: "\n") + "\n\nNothing written to the pages.") }

for (page, text) in html {
    let ns = NSMutableString(string: text)
    for m in iconTag.matches(in: text, range: NSRange(text.startIndex..., in: text)).reversed() {
        let cls = ns.substring(with: m.range(at: 1)), name = ns.substring(with: m.range(at: 2))
        ns.replaceCharacters(in: m.range, with: "<svg class=\"\(cls)\" " + inline[name]!)
    }
    if ns as String != text { try! (ns as String).write(to: page, atomically: true, encoding: .utf8) }
}

// Drop icon files no page uses any more.
for file in (try? fm.contentsOfDirectory(at: iconsDir, includingPropertiesForKeys: nil)) ?? []
where file.pathExtension == "svg" && !names.contains(file.deletingPathExtension().lastPathComponent) {
    try? fm.removeItem(at: file)
}

print("\n\(names.count) icons written to \(iconsDir.path) and updated in \(pages.count) pages.")
