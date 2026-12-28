import SwiftUI
import UIKit
import WerewolfNative
import XCTest

// A part placed by an x offset takes no layout room, so its place is read from the pixels it changes.
@MainActor
final class ButtonGroupRightToLeftTests: XCTestCase {
    func testTheButtonGroupSeamsFallBetweenTheButtons() throws {
        func seams(_ direction: LayoutDirection) throws -> (columns: ClosedRange<Int>, width: Int) {
            let (changed, width) = try changedPixels(buttonRow(direction, seams: true), buttonRow(direction))
            let columns = changed.map { $0 % width }
            let left = try XCTUnwrap(columns.min(), "the two pictures match")
            let right = try XCTUnwrap(columns.max())
            return (left ... right, width)
        }
        let (ltr, width) = try seams(.leftToRight)
        let rtl = try seams(.rightToLeft).columns
        XCTAssertEqual(Double(rtl.lowerBound), Double(width - 1 - ltr.upperBound), accuracy: 2, "left edge, \(rtl) against \(ltr)")
        XCTAssertEqual(Double(rtl.upperBound), Double(width - 1 - ltr.lowerBound), accuracy: 2, "right edge, \(rtl) against \(ltr)")
    }

    func testTheButtonGroupFocusRingFramesTheFocusedButton() throws {
        func ring(_ direction: LayoutDirection) throws -> (pixels: Set<Int>, width: Int) {
            try changedPixels(buttonRow(direction, ring: true), buttonRow(direction))
        }
        let (ltr, width) = try ring(.leftToRight)
        let rtl: Set<Int> = try ring(.rightToLeft).pixels
        let flipped = Set(rtl.map { (pixel: Int) -> Int in
            let column: Int = pixel % width
            return pixel - column + width - 1 - column
        })
        XCTAssertLessThan(flipped.symmetricDifference(ltr).count, ltr.count / 20, "the ring and its corners")
    }

    private let bounds = CGRect(x: 0, y: 0, width: 390, height: 120)

    private func buttonRow(_ direction: LayoutDirection, seams: Bool = false, ring: Bool = false) -> UIImage {
        render(direction) {
            HStack(spacing: 0) {
                ForEach([60, 120, 90], id: \.self) { width in
                    Color.clear
                        .frame(width: CGFloat(width), height: 40)
                        .werewolfButtonGroupItemBounds()
                        .werewolfButtonGroupFocusBounds(width == 60)
                }
            }
            .werewolfButtonGroupSeams(seams, isVertical: false)
            .werewolfButtonGroupFocusRing(ring, cornerRadius: 12)
            .padding(.top, 20)
        }
    }

    private func render<Content: View>(_ direction: LayoutDirection, @ViewBuilder content: () -> Content) -> UIImage {
        let window = UIWindow(frame: bounds)
        let hosting = UIHostingController(
            rootView: WerewolfRoot(colorMode: .light) {
                content()
                    .frame(width: bounds.width, height: bounds.height, alignment: .top)
                    .environment(\.layoutDirection, direction)
            }
        )
        hosting.view.frame = bounds
        window.rootViewController = hosting
        window.isHidden = false
        window.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.5))

        let format = UIGraphicsImageRendererFormat()
        format.scale = 2
        format.opaque = true
        format.preferredRange = .standard
        let image = UIGraphicsImageRenderer(bounds: bounds, format: format).image { context in
            hosting.view.layer.render(in: context.cgContext)
        }
        window.isHidden = true
        return image
    }

    private func changedPixels(_ first: UIImage, _ second: UIImage) throws -> (pixels: Set<Int>, width: Int) {
        let (a, width) = try pixels(first)
        let (b, _) = try pixels(second)
        var changed = Set<Int>()
        for pixel in 0 ..< a.count / 4 {
            let at: Int = pixel * 4
            if a[at] != b[at] || a[at + 1] != b[at + 1] || a[at + 2] != b[at + 2] {
                changed.insert(pixel)
            }
        }
        return (changed, width)
    }

    private func pixels(_ image: UIImage) throws -> ([UInt8], Int) {
        let source = try XCTUnwrap(image.cgImage)
        let (width, height) = (source.width, source.height)
        var bytes = [UInt8](repeating: 0, count: width * height * 4)
        try bytes.withUnsafeMutableBytes { buffer in
            let context = try XCTUnwrap(
                CGContext(
                    data: buffer.baseAddress,
                    width: width,
                    height: height,
                    bitsPerComponent: 8,
                    bytesPerRow: width * 4,
                    space: CGColorSpaceCreateDeviceRGB(),
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
                )
            )
            context.draw(source, in: CGRect(x: 0, y: 0, width: width, height: height))
        }
        return (bytes, width)
    }
}
