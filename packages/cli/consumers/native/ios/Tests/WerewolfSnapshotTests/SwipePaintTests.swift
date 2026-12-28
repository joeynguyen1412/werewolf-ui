import SwiftUI
import UIKit
@testable import WerewolfNative
import XCTest

// A bleed is a few dozen pixels, far under what a picture comparison allows, so they are counted.
@MainActor
final class SwipePaintTests: XCTestCase {
    func testAClosedRowPaintsNothingOfItsActions() throws {
        let bounds = CGRect(x: 0, y: 0, width: 390, height: 120)
        let window = UIWindow(frame: bounds)
        let hosting = UIHostingController(
            rootView: WerewolfRoot(colorMode: .dark) {
                WerewolfList(label: "Customers", variant: .cards) {
                    WerewolfListItem(
                        action: {},
                        trailingActions: [WerewolfListAction(label: "Delete", tone: .danger, action: {}, icon: { Image(systemName: "trash") })]
                    ) { Text("Acme Inc") }
                }
                .padding(12)
                .frame(width: bounds.width, height: bounds.height, alignment: .top)
                .background(Color.black)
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

        XCTAssertEqual(try reddish(image), 0, "pixels of the Delete tile")
    }

    // A negative position uncovers the trailing tiles, which lie on the left right to left, so the row goes right.
    func testARowSlidesOffItsOwnTilesRightToLeft() throws {
        XCTAssertEqual(try slid(-60, .leftToRight), -60, "left to right")
        XCTAssertEqual(try slid(-60, .rightToLeft), 60, "right to left")
    }

    private func slid(_ position: CGFloat, _ direction: LayoutDirection) throws -> CGFloat {
        let bounds = CGRect(x: 0, y: 0, width: 200, height: 120)
        let window = UIWindow(frame: bounds)
        let hosting = UIHostingController(
            rootView: Rectangle()
                .fill(Color.red)
                .frame(width: 40, height: 40)
                .modifier(WerewolfSwipeSlide(position: position))
                .padding(.top, 12)
                .frame(width: bounds.width, height: bounds.height, alignment: .top)
                .background(Color.black)
                .environment(\.layoutDirection, direction)
        )
        hosting.view.frame = bounds
        window.rootViewController = hosting
        window.isHidden = false
        window.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.5))

        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        format.preferredRange = .standard
        let image = UIGraphicsImageRenderer(bounds: bounds, format: format).image { context in
            hosting.view.layer.render(in: context.cgContext)
        }
        window.isHidden = true

        let columns = try redColumns(image)
        let left = try XCTUnwrap(columns.first, "no red pixel")
        return CGFloat(left) - (bounds.width - 40) / 2
    }

    private func redColumns(_ image: UIImage) throws -> [Int] {
        let width = try XCTUnwrap(image.cgImage).width
        return try redPixels(image).map { $0 % width }.sorted()
    }

    private func reddish(_ image: UIImage) throws -> Int {
        try redPixels(image).count
    }

    private func redPixels(_ image: UIImage) throws -> [Int] {
        let source = try XCTUnwrap(image.cgImage)
        let (width, height) = (source.width, source.height)
        var pixels = [UInt8](repeating: 0, count: width * height * 4)
        try pixels.withUnsafeMutableBytes { bytes in
            let context = try XCTUnwrap(
                CGContext(
                    data: bytes.baseAddress,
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
        var found: [Int] = []
        for offset: Int in stride(from: 0, to: pixels.count, by: 4) {
            let red: Int = Int(pixels[offset])
            let green: Int = Int(pixels[offset + 1])
            let blue: Int = Int(pixels[offset + 2])
            if red - green > 5 && red - blue > 5 {
                found.append(offset / 4)
            }
        }
        return found
    }
}
