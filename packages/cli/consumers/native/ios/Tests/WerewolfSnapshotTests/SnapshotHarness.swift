import SnapshotTesting
import SwiftUI
import UIKit
import WerewolfNative
import XCTest

enum SnapshotAppearance: String, CaseIterable {
    case dark = "dark"
    case darkAX5 = "dark-ax5"
    case light = "light"

    var colorMode: WerewolfColorMode {
        switch self {
        case .dark, .darkAX5: return .dark
        case .light: return .light
        }
    }

    var colorScheme: ColorScheme {
        switch self {
        case .dark, .darkAX5: return .dark
        case .light: return .light
        }
    }

    var dynamicTypeSize: DynamicTypeSize {
        switch self {
        case .dark, .light: return .large
        case .darkAX5: return .accessibility5
        }
    }

    var contentSizeCategory: UIContentSizeCategory {
        switch self {
        case .dark, .light: return .large
        case .darkAX5: return .accessibilityExtraExtraExtraLarge
        }
    }

    var interfaceStyle: UIUserInterfaceStyle {
        switch self {
        case .dark, .darkAX5: return .dark
        case .light: return .light
        }
    }

    var traits: UITraitCollection {
        UITraitCollection(traitsFrom: [
            UITraitCollection(userInterfaceStyle: interfaceStyle),
            UITraitCollection(preferredContentSizeCategory: contentSizeCategory),
            UITraitCollection(displayScale: 2.0),
            UITraitCollection(displayGamut: .SRGB),
            UITraitCollection(layoutDirection: .leftToRight),
        ])
    }
}

struct SnapshotCanvas<Content: View>: View {
    @Environment(\.werewolfTheme) private var theme
    let width: CGFloat
    let fixedHeight: CGFloat?
    let content: Content

    init(width: CGFloat, fixedHeight: CGFloat?, @ViewBuilder content: () -> Content) {
        self.width = width
        self.fixedHeight = fixedHeight
        self.content = content()
    }

    var body: some View {
        Group {
            if let fixedHeight {
                content
                    .padding(theme.spacingMd)
                    .frame(width: width, height: fixedHeight, alignment: .topLeading)
                    .background(theme.colorBackgroundPage)
            } else {
                content
                    .padding(theme.spacingMd)
                    .frame(width: width, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .background(theme.colorBackgroundPage)
            }
        }
    }
}

struct SnapshotRoot<Content: View>: View {
    let appearance: SnapshotAppearance
    let width: CGFloat
    let fixedHeight: CGFloat?
    let content: Content

    init(
        appearance: SnapshotAppearance,
        width: CGFloat,
        fixedHeight: CGFloat?,
        @ViewBuilder content: () -> Content
    ) {
        self.appearance = appearance
        self.width = width
        self.fixedHeight = fixedHeight
        self.content = content()
    }

    var body: some View {
        WerewolfRoot(colorMode: appearance.colorMode) {
            SnapshotCanvas(width: width, fixedHeight: fixedHeight) {
                content
            }
        }
        .environment(\.colorScheme, appearance.colorScheme)
        .environment(\.dynamicTypeSize, appearance.dynamicTypeSize)
        .environment(\.locale, Locale(identifier: "en_US"))
    }
}

private struct MeasurementRoot<Content: View>: View {
    let appearance: SnapshotAppearance
    let width: CGFloat
    let content: Content

    var body: some View {
        SnapshotCanvas(width: width, fixedHeight: nil) {
            content
        }
        .environment(\.werewolfTheme, appearance.colorMode == .dark ? .dark : .light)
        .environment(\.colorScheme, appearance.colorScheme)
        .environment(\.dynamicTypeSize, appearance.dynamicTypeSize)
        .environment(\.locale, Locale(identifier: "en_US"))
    }
}

enum SnapshotConfig {
    static let canvasWidth: CGFloat = 390
    static let settlePollInterval: TimeInterval = 0.1
    static let settleStableFrames = 3
    static let settleTimeout: TimeInterval = 10
    static let precision: Float = 0.98
    static let perceptualPrecision: Float = 0.98
    static let defaultAppearances: [SnapshotAppearance] = [.dark, .darkAX5]
    static let fullAppearances: [SnapshotAppearance] = [.dark, .darkAX5, .light]

    static var isRecordingFromEnv: Bool? {
        guard let raw = ProcessInfo.processInfo.environment["WW_SNAPSHOT_RECORD"]?.lowercased() else {
            return nil
        }
        return raw == "1" || raw == "true" || raw == "all"
    }
}

/// Renders until the picture stops changing, so an overlay that is still fading or scaling in is not captured mid-animation on a slow simulator.
@MainActor
private func settledImage(of view: UIView, renderer: UIGraphicsImageRenderer) -> UIImage {
    func render() -> UIImage {
        view.layoutIfNeeded()
        return renderer.image { context in
            view.layer.render(in: context.cgContext)
        }
    }

    var image = render()
    var previous = image.pngData()
    var stableFrames = 0
    let deadline = Date().addingTimeInterval(SnapshotConfig.settleTimeout)
    while stableFrames < SnapshotConfig.settleStableFrames && Date() < deadline {
        RunLoop.main.run(until: Date().addingTimeInterval(SnapshotConfig.settlePollInterval))
        image = render()
        let data = image.pngData()
        stableFrames = data == previous ? stableFrames + 1 : 0
        previous = data
    }
    return image
}

@MainActor
func assertWerewolfSnapshot<V: View>(
    fixedHeight: CGFloat? = nil,
    inWindow: Bool = false,
    settleDuration: TimeInterval = 0.08,
    appearances: [SnapshotAppearance] = SnapshotConfig.defaultAppearances,
    file: StaticString = #filePath,
    testName: String = #function,
    line: UInt = #line,
    @ViewBuilder content: () -> V
) {
    UIView.setAnimationsEnabled(false)
    for appearance in appearances {
        let resolvedHeight: CGFloat
        if let fixedHeight {
            resolvedHeight = fixedHeight
        } else {
            let measure = MeasurementRoot(
                appearance: appearance,
                width: SnapshotConfig.canvasWidth,
                content: content()
            )
            let hosting = UIHostingController(rootView: measure)
            hosting.overrideUserInterfaceStyle = appearance.interfaceStyle
            hosting.sizingOptions = .intrinsicContentSize
            let target = CGSize(width: SnapshotConfig.canvasWidth, height: UIView.layoutFittingExpandedSize.height)
            let measured = hosting.sizeThatFits(in: target).height
            resolvedHeight = max(48, min(2400, ceil(measured)))
        }

        let root = SnapshotRoot(
            appearance: appearance,
            width: SnapshotConfig.canvasWidth,
            fixedHeight: resolvedHeight,
            content: content
        )

        if inWindow {
            let bounds = CGRect(x: 0, y: 0, width: SnapshotConfig.canvasWidth, height: resolvedHeight)
            let window = UIWindow(frame: bounds)
            window.overrideUserInterfaceStyle = appearance.interfaceStyle
            let hosting = UIHostingController(rootView: root)
            hosting.overrideUserInterfaceStyle = appearance.interfaceStyle
            hosting.view.frame = bounds
            if fixedHeight == nil, #available(iOS 16.4, *) {
                hosting.safeAreaRegions = []
            }
            window.rootViewController = hosting
            window.isHidden = false
            window.layoutIfNeeded()
            hosting.view.layoutIfNeeded()
            RunLoop.main.run(until: Date().addingTimeInterval(settleDuration))

            let rendererFormat = UIGraphicsImageRendererFormat(for: appearance.traits)
            rendererFormat.scale = 2.0
            rendererFormat.opaque = true
            rendererFormat.preferredRange = .standard
            let renderer = UIGraphicsImageRenderer(bounds: bounds, format: rendererFormat)
            let image = settledImage(of: hosting.view, renderer: renderer)
            window.isHidden = true
            window.rootViewController = nil

            assertSnapshot(
                of: image,
                as: .image(
                    precision: SnapshotConfig.precision,
                    perceptualPrecision: SnapshotConfig.perceptualPrecision,
                    scale: 2.0
                ),
                named: appearance.rawValue,
                record: SnapshotConfig.isRecordingFromEnv,
                file: file,
                testName: testName,
                line: line
            )
        } else {
            assertSnapshot(
                of: AnyView(root),
                as: .image(
                    drawHierarchyInKeyWindow: false,
                    precision: SnapshotConfig.precision,
                    perceptualPrecision: SnapshotConfig.perceptualPrecision,
                    layout: .fixed(width: SnapshotConfig.canvasWidth, height: resolvedHeight),
                    traits: appearance.traits
                ),
                named: appearance.rawValue,
                record: SnapshotConfig.isRecordingFromEnv,
                file: file,
                testName: testName,
                line: line
            )
        }
    }
}
