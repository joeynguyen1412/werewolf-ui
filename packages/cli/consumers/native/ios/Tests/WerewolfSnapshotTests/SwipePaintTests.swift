import SwiftUI
import UIKit
import WerewolfNative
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

    private func reddish(_ image: UIImage) throws -> Int {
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
        return stride(from: 0, to: pixels.count, by: 4).filter { at in
            let red = Int(pixels[at])
            return red - Int(pixels[at + 1]) > 5 && red - Int(pixels[at + 2]) > 5
        }.count
    }
}
