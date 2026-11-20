// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfMotion: DynamicProperty {
    @Environment(\.accessibilityReduceMotion) private var systemReduced

    public init() {}

    public var reduced: Bool { systemReduced }

    public func animation(_ easing: WerewolfEasing, duration: TimeInterval) -> Animation? {
        reduced ? nil : .timingCurve(easing.x1, easing.y1, easing.x2, easing.y2, duration: duration)
    }
}

private struct WerewolfOverlayModifier<S: Shape>: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    private let motion = WerewolfMotion()
    let color: Color
    let shape: S
    let active: Bool

    func body(content: Content) -> some View {
        content
            .overlay(shape.fill(active ? color : Color.clear).allowsHitTesting(false))
            .animation(motion.animation(theme.easeStandard, duration: theme.durationFast), value: active)
    }
}

private struct WerewolfFocusRingModifier<S: InsettableShape>: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    let shape: S
    let color: Color?
    let visible: Bool
    var inside = false

    func body(content: Content) -> some View {
        let stroke = visible ? (color ?? theme.colorFocusRing) : Color.clear
        let grow = inside ? -(theme.outlineWidthFocusRing / 2) : theme.outlineOffsetFocusRing + theme.outlineWidthFocusRing / 2
        return content.overlay(
            shape
                .inset(by: -grow)
                .stroke(stroke, lineWidth: theme.outlineWidthFocusRing)
                .allowsHitTesting(false)
        )
    }
}

private struct WerewolfHitAreaModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme

    func body(content: Content) -> some View {
        content
            .frame(minWidth: theme.sizeTargetMin, minHeight: theme.sizeTargetMin)
            .contentShape(Rectangle())
    }
}

private struct WerewolfPressScaleModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    private let motion = WerewolfMotion()
    let pressed: Bool

    func body(content: Content) -> some View {
        content
            .scaleEffect(pressed && !motion.reduced ? theme.scalePressed : 1)
            .animation(motion.animation(theme.easeStandard, duration: theme.durationFast), value: pressed)
    }
}

extension View {
    public func werewolfOverlay<S: Shape>(_ color: Color, in shape: S, active: Bool = true) -> some View {
        modifier(WerewolfOverlayModifier(color: color, shape: shape, active: active))
    }

    public func werewolfFocusRing<S: InsettableShape>(_ visible: Bool, in shape: S) -> some View {
        modifier(WerewolfFocusRingModifier(shape: shape, color: nil, visible: visible))
    }

    public func werewolfFocusRing<S: InsettableShape>(_ visible: Bool, in shape: S, inside: Bool) -> some View {
        modifier(WerewolfFocusRingModifier(shape: shape, color: nil, visible: visible, inside: inside))
    }

    public func werewolfFocusRing<S: InsettableShape>(_ color: Color?, in shape: S) -> some View {
        modifier(WerewolfFocusRingModifier(shape: shape, color: color, visible: color != nil))
    }

    public func werewolfHitArea() -> some View {
        modifier(WerewolfHitAreaModifier())
    }

    public func werewolfPressScale(_ pressed: Bool) -> some View {
        modifier(WerewolfPressScaleModifier(pressed: pressed))
    }
}

private struct WerewolfPulseModifier: ViewModifier {
    private let motion = WerewolfMotion()
    let duration: TimeInterval
    @State private var dimmed = false

    func body(content: Content) -> some View {
        content
            .opacity(dimmed && !motion.reduced ? 0.5 : 1)
            .animation(motion.reduced ? nil : .easeInOut(duration: duration / 2).repeatForever(autoreverses: true), value: dimmed)
            .onAppear { dimmed = true }
    }
}

extension View {
    public func werewolfPulse(duration: TimeInterval) -> some View {
        modifier(WerewolfPulseModifier(duration: duration))
    }
}

private struct WerewolfIndicatorBoundsKey: PreferenceKey {
    static let defaultValue: [String: Anchor<CGRect>] = [:]
    static func reduce(value: inout [String: Anchor<CGRect>], nextValue: () -> [String: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, next in next }
    }
}

private struct WerewolfGlassModifier<S: InsettableShape>: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    let shape: S
    let fill: Color

    func body(content: Content) -> some View {
        if reduceTransparency {
            content.background(shape.fill(theme.colorBackgroundSurface))
        } else {
            content
                .background(shape.fill(fill))
                .background(shape.fill(.ultraThinMaterial))
                .overlay(shape.strokeBorder(theme.colorBorderMaterialEdge, lineWidth: theme.borderWidth))
        }
    }
}

private struct WerewolfMeasuredInsetModifier: ViewModifier {
    let margin: CGFloat

    func body(content: Content) -> some View {
        content.background(
            GeometryReader { proxy in
                Color.clear.preference(key: WerewolfBottomInsetKey.self, value: proxy.size.height + margin)
            }
        )
    }
}

private struct WerewolfBarWidthModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme

    func body(content: Content) -> some View {
        content
            .frame(maxWidth: theme.sizePanelSm)
            .padding(.horizontal, theme.spacingMd)
            .frame(maxWidth: .infinity)
    }
}

private struct WerewolfIconFrameModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme

    func body(content: Content) -> some View {
        content.frame(width: theme.sizeIconLg, height: theme.sizeIconLg)
    }
}

private struct WerewolfIconMdFrameModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme

    func body(content: Content) -> some View {
        content.frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
    }
}

extension View {
    public func werewolfIndicatorBounds(_ destination: String) -> some View {
        anchorPreference(key: WerewolfIndicatorBoundsKey.self, value: .bounds) { [destination: $0] }
    }

    public func werewolfSelectionIndicator<S: Shape>(selected: String?, fill: Color, in shape: S, animation: Animation?) -> some View {
        backgroundPreferenceValue(WerewolfIndicatorBoundsKey.self) { bounds in
            GeometryReader { proxy in
                if let selected, let anchor = bounds[selected] {
                    let frame = proxy[anchor]
                    shape
                        .fill(fill)
                        .frame(width: frame.width, height: frame.height)
                        .offset(x: frame.minX, y: frame.minY)
                        .animation(animation, value: frame)
                }
            }
        }
    }

    public func werewolfGlass<S: InsettableShape>(in shape: S, fill: Color) -> some View {
        modifier(WerewolfGlassModifier(shape: shape, fill: fill))
    }

    public func werewolfMeasuredBottomInset(margin: CGFloat) -> some View {
        modifier(WerewolfMeasuredInsetModifier(margin: margin))
    }

    public func werewolfRequireBarItems() -> some View {
        onPreferenceChange(WerewolfIndicatorBoundsKey.self) { bounds in
            precondition((3...5).contains(bounds.count), "A bottom bar holds 3 to 5 destinations.")
        }
    }

    public func werewolfBarWidth() -> some View {
        modifier(WerewolfBarWidthModifier())
    }

    public func werewolfIconFrame() -> some View {
        modifier(WerewolfIconFrameModifier())
    }

    public func werewolfIconMdFrame() -> some View {
        modifier(WerewolfIconMdFrameModifier())
    }

    public func werewolfHalfTurn(_ open: Bool, animation: Animation?) -> some View {
        rotationEffect(.degrees(open ? 180 : 0))
            .animation(animation, value: open)
    }
}
