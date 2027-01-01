// Werewolf native runtime. Hand-written, independent of the seed.
//
// The glyphs drawn with WerewolfTablerGlyph trace the outline icons of Tabler Icons:
//
// MIT License
//
// Copyright (c) 2020-2026 Paweł Kuna
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
import SwiftUI
import UIKit

public struct WerewolfIcons: Equatable {
    public static let `default` = WerewolfIcons()

    public var clear: Image
    public var eye: Image
    public var eyeOff: Image
    public var chevronDown: Image
    public var chevronUp: Image
    public var chevronStart: Image
    public var chevronEnd: Image
    public var ellipsis: Image
    public var check: Image
    public var checkDouble: Image
    public var minus: Image
    public var plus: Image
    public var x: Image
    public var arrowUp: Image
    public var arrowDown: Image
    public var alertTriangle: Image
    public var circleCheck: Image
    public var circleCheckFilled: Image
    public var alertCircle: Image
    public var infoCircle: Image
    public var circleDashed: Image
    public var copy: Image
    public var calendar: Image
    public var clock: Image
    public var star: Image
    public var starFilled: Image
    public var gripVertical: Image
    public var file: Image
    public var fileText: Image
    public var filePdf: Image
    public var fileZip: Image
    public var music: Image
    public var photo: Image
    public var video: Image
    public var arrowBackUp: Image
    public var arrowForwardUp: Image
    public var pin: Image
    public var send: Image
    public var stop: Image
    public var externalLink: Image
    public var search: Image

    public init(
        clear: Image = Image(systemName: "xmark.circle.fill"),
        eye: Image = Image(systemName: "eye"),
        eyeOff: Image = Image(systemName: "eye.slash"),
        chevronDown: Image = Image(systemName: "chevron.down"),
        chevronUp: Image = Image(systemName: "chevron.up"),
        chevronStart: Image = Image(systemName: "chevron.backward"),
        chevronEnd: Image = Image(systemName: "chevron.forward"),
        ellipsis: Image = Image(systemName: "ellipsis"),
        check: Image = WerewolfTablerGlyph.image([CGPoint(x: 5, y: 12), CGPoint(x: 10, y: 17), CGPoint(x: 20, y: 7)]),
        checkDouble: Image = WerewolfTablerGlyph.image([[CGPoint(x: 7, y: 12), CGPoint(x: 12, y: 17), CGPoint(x: 22, y: 7)], [CGPoint(x: 2, y: 12), CGPoint(x: 7, y: 17)], [CGPoint(x: 12, y: 12), CGPoint(x: 17, y: 7)]]),
        minus: Image = WerewolfTablerGlyph.image([CGPoint(x: 5, y: 12), CGPoint(x: 19, y: 12)]),
        plus: Image = Image(systemName: "plus"),
        x: Image = Image(systemName: "xmark"),
        arrowUp: Image = Image(systemName: "arrow.up"),
        arrowDown: Image = Image(systemName: "arrow.down"),
        alertTriangle: Image = WerewolfTablerGlyph.alertTriangle,
        circleCheck: Image = WerewolfTablerGlyph.image([[CGPoint(x: 9, y: 12), CGPoint(x: 11, y: 14), CGPoint(x: 15, y: 10)]], circled: true),
        circleCheckFilled: Image = Image(systemName: "checkmark.circle.fill"),
        alertCircle: Image = WerewolfTablerGlyph.image([[CGPoint(x: 12, y: 8), CGPoint(x: 12, y: 12)], [CGPoint(x: 12, y: 16), CGPoint(x: 12.01, y: 16)]], circled: true),
        infoCircle: Image = WerewolfTablerGlyph.image([[CGPoint(x: 12, y: 9), CGPoint(x: 12.01, y: 9)], [CGPoint(x: 11, y: 12), CGPoint(x: 12, y: 12), CGPoint(x: 12, y: 16), CGPoint(x: 13, y: 16)]], circled: true),
        circleDashed: Image = Image(systemName: "circle.dashed"),
        copy: Image = Image(systemName: "doc.on.doc"),
        calendar: Image = Image(systemName: "calendar"),
        clock: Image = WerewolfTablerGlyph.image([[CGPoint(x: 12, y: 7), CGPoint(x: 12, y: 12), CGPoint(x: 15, y: 15)]], circled: true),
        star: Image = Image(systemName: "star"),
        starFilled: Image = Image(systemName: "star.fill"),
        gripVertical: Image = Image(systemName: "line.3.horizontal"),
        file: Image = Image(systemName: "doc"),
        fileText: Image = Image(systemName: "doc.text"),
        filePdf: Image = Image(systemName: "doc.richtext"),
        fileZip: Image = Image(systemName: "doc.zipper"),
        music: Image = Image(systemName: "music.note"),
        photo: Image = Image(systemName: "photo"),
        video: Image = Image(systemName: "video"),
        arrowBackUp: Image = Image(systemName: "arrow.uturn.backward"),
        arrowForwardUp: Image = WerewolfTablerGlyph.arrowForwardUp,
        pin: Image = WerewolfTablerGlyph.image([
            [CGPoint(x: 15, y: 4.5), CGPoint(x: 11, y: 8.5), CGPoint(x: 7, y: 10), CGPoint(x: 5.5, y: 11.5), CGPoint(x: 12.5, y: 18.5), CGPoint(x: 14, y: 17), CGPoint(x: 15.5, y: 13), CGPoint(x: 19.5, y: 9)],
            [CGPoint(x: 9, y: 15), CGPoint(x: 4.5, y: 19.5)],
            [CGPoint(x: 14.5, y: 4), CGPoint(x: 20, y: 9.5)],
        ]),
        send: Image = Image(systemName: "paperplane"),
        stop: Image = Image(systemName: "stop"),
        externalLink: Image = Image(systemName: "arrow.up.right.square"),
        search: Image = Image(systemName: "magnifyingglass")
    ) {
        self.clear = clear
        self.eye = eye
        self.eyeOff = eyeOff
        self.chevronDown = chevronDown
        self.chevronUp = chevronUp
        self.chevronStart = chevronStart
        self.chevronEnd = chevronEnd
        self.ellipsis = ellipsis
        self.check = check
        self.checkDouble = checkDouble
        self.minus = minus
        self.plus = plus
        self.x = x
        self.arrowUp = arrowUp
        self.arrowDown = arrowDown
        self.alertTriangle = alertTriangle
        self.circleCheck = circleCheck
        self.circleCheckFilled = circleCheckFilled
        self.alertCircle = alertCircle
        self.infoCircle = infoCircle
        self.circleDashed = circleDashed
        self.copy = copy
        self.calendar = calendar
        self.clock = clock
        self.star = star
        self.starFilled = starFilled
        self.gripVertical = gripVertical
        self.file = file
        self.fileText = fileText
        self.filePdf = filePdf
        self.fileZip = fileZip
        self.music = music
        self.photo = photo
        self.video = video
        self.arrowBackUp = arrowBackUp
        self.arrowForwardUp = arrowForwardUp
        self.pin = pin
        self.send = send
        self.stop = stop
        self.externalLink = externalLink
        self.search = search
    }
}

public enum WerewolfTablerGlyph {
    public static func image(_ points: [CGPoint]) -> Image {
        image([points])
    }

    public static func image(_ strokes: [[CGPoint]], circled: Bool = false) -> Image {
        image { path in
            if circled { path.addEllipse(in: CGRect(x: 3, y: 3, width: 18, height: 18)) }
            for stroke in strokes where !stroke.isEmpty {
                path.addLines(between: stroke)
            }
        }
    }

    public static func image(_ build: (CGMutablePath) -> Void) -> Image {
        let path = CGMutablePath()
        build(path)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 8
        format.opaque = false
        let rendered = UIGraphicsImageRenderer(size: CGSize(width: 24, height: 24), format: format).image { context in
            let cg = context.cgContext
            cg.addPath(path)
            cg.setLineWidth(2)
            cg.setLineCap(.round)
            cg.setLineJoin(.round)
            cg.setStrokeColor(UIColor.black.cgColor)
            cg.strokePath()
        }
        return Image(uiImage: rendered.withRenderingMode(.alwaysTemplate))
    }

    public static var alertTriangle: Image {
        image { path in
            path.addLines(between: [CGPoint(x: 12, y: 9), CGPoint(x: 12, y: 13)])
            path.addLines(between: [CGPoint(x: 12, y: 16), CGPoint(x: 12.01, y: 16)])
            let apex = CGPoint(x: 12, y: 0.858)
            let left = CGPoint(x: 0.537, y: 19.996)
            let right = CGPoint(x: 23.463, y: 19.996)
            path.move(to: CGPoint(x: 10.363, y: 3.591))
            path.addArc(tangent1End: left, tangent2End: right, radius: 1.914)
            path.addArc(tangent1End: right, tangent2End: apex, radius: 1.914)
            path.addArc(tangent1End: apex, tangent2End: left, radius: 1.914)
            path.closeSubpath()
        }
    }

    public static var arrowForwardUp: Image {
        image { path in
            path.addLines(between: [CGPoint(x: 15, y: 14), CGPoint(x: 19, y: 10), CGPoint(x: 15, y: 6)])
            path.move(to: CGPoint(x: 19, y: 10))
            path.addLine(to: CGPoint(x: 8, y: 10))
            path.addArc(tangent1End: CGPoint(x: 4, y: 10), tangent2End: CGPoint(x: 4, y: 14), radius: 4)
            path.addArc(tangent1End: CGPoint(x: 4, y: 18), tangent2End: CGPoint(x: 8, y: 18), radius: 4)
            path.addLine(to: CGPoint(x: 9, y: 18))
        }
    }
}

private struct WerewolfIconsKey: EnvironmentKey {
    static let defaultValue = WerewolfIcons.default
}

extension EnvironmentValues {
    public var werewolfIcons: WerewolfIcons {
        get { self[WerewolfIconsKey.self] }
        set { self[WerewolfIconsKey.self] = newValue }
    }
}
