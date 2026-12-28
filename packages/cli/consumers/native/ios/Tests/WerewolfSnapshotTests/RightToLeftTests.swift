import SwiftUI
import UIKit
import WerewolfNative
import XCTest

// A part placed by an x offset takes no layout room, so its place is read from the columns of pixels it changes.
@MainActor
final class RightToLeftTests: XCTestCase {
    func testTheBottomNavPillLiesUnderTheSelectedItem() throws {
        func pill(_ direction: LayoutDirection) throws -> ClosedRange<Int> {
            try changedColumns(bottomNav(direction, selected: "b"), bottomNav(direction))
        }
        try assertMirrored(pill(.rightToLeft), pill(.leftToRight))
    }

    func testTheBottomNavDotSitsOutward() throws {
        func dot(_ direction: LayoutDirection) throws -> ClosedRange<Int> {
            try changedColumns(bottomNav(direction, dot: true), bottomNav(direction))
        }
        try assertMirrored(dot(.rightToLeft), dot(.leftToRight))
    }

    func testTheSwitchThumbStaysInItsTrack() throws {
        func parts(_ direction: LayoutDirection) throws -> ClosedRange<Int> {
            try changedColumns(
                render(direction) { WerewolfSwitch(isOn: .constant(true)) },
                render(direction) { WerewolfSwitch(isOn: .constant(false)) }
            )
        }
        try assertMirrored(parts(.rightToLeft), parts(.leftToRight))
    }

    private let bounds = CGRect(x: 0, y: 0, width: 390, height: 120)

    private func assertMirrored(_ rtl: ClosedRange<Int>, _ ltr: ClosedRange<Int>, line: UInt = #line) {
        let last = Int(bounds.width) * 2 - 1
        XCTAssertEqual(Double(rtl.lowerBound), Double(last - ltr.upperBound), accuracy: 2, "left edge, \(rtl) against \(ltr)", line: line)
        XCTAssertEqual(Double(rtl.upperBound), Double(last - ltr.lowerBound), accuracy: 2, "right edge, \(rtl) against \(ltr)", line: line)
    }

    private func bottomNav(_ direction: LayoutDirection, selected: String? = nil, dot: Bool = false) -> UIImage {
        render(direction) {
            WerewolfBottomNav(label: "Main", selectedValue: selected, onSelect: { _ in }) {
                ForEach(["a", "b", "c", "d"], id: \.self) { destination in
                    WerewolfBottomNavItem(
                        destination: destination,
                        icon: AnyView(Image(systemName: "circle")),
                        activeIcon: AnyView(Image(systemName: "circle.fill")),
                        label: "Item",
                        dot: dot && destination == "b"
                    )
                }
            }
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

    private func changedColumns(_ first: UIImage, _ second: UIImage) throws -> ClosedRange<Int> {
        let (a, width) = try pixels(first)
        let (b, _) = try pixels(second)
        var columns: [Int] = []
        for offset: Int in stride(from: 0, to: a.count, by: 4) {
            if a[offset] != b[offset] || a[offset + 1] != b[offset + 1] || a[offset + 2] != b[offset + 2] {
                columns.append(offset / 4 % width)
            }
        }
        let left = try XCTUnwrap(columns.min(), "the two pictures match")
        let right = try XCTUnwrap(columns.max())
        return left ... right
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
