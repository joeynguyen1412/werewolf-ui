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

// An invalid control says so to VoiceOver, as aria-invalid does on the web. The content key stays on the view either
// way, so a field that turns invalid while it has focus keeps its identity and its focus.
private struct WerewolfInvalidModifier: ViewModifier {
    @Environment(\.werewolfStrings) private var strings
    let invalid: Bool

    func body(content: Content) -> some View {
        content.accessibilityCustomContent(
            AccessibilityCustomContentKey(Text(strings.invalid), id: "werewolf.invalid"),
            invalid ? Text(strings.invalid) : nil,
            importance: .high
        )
    }
}

private struct WerewolfDynamicVerticalPaddingModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    let enabled: Bool

    func body(content: Content) -> some View {
        if enabled {
            content.padding(.vertical, theme.spacing2xs)
        } else {
            content
        }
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

    /// A toggle that flips when the finger lifts inside it, like a system control, and shows its pressed
    /// look while the finger is down. The long press never completes; it only reports the pressing state,
    /// and moving away cancels both the pressed look and the tap.
    public func werewolfToggleTap(isPressed: Binding<Bool>, perform action: @escaping () -> Void) -> some View {
        self
            .onTapGesture(perform: action)
            .onLongPressGesture(minimumDuration: .infinity, maximumDistance: 10, pressing: { isPressed.wrappedValue = $0 }, perform: {})
    }

    public func werewolfInvalid(_ invalid: Bool) -> some View {
        modifier(WerewolfInvalidModifier(invalid: invalid))
    }

    public func werewolfDynamicVerticalPadding(_ enabled: Bool = true) -> some View {
        modifier(WerewolfDynamicVerticalPaddingModifier(enabled: enabled))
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
            // The Liquid Glass call is only in the iOS 26 SDK; #available alone still fails to compile on Xcode 15 and 16.
            #if compiler(>=6.2)
            if #available(iOS 26.0, *) {
                content.glassEffect(.regular, in: shape)
            } else {
                material(content)
            }
            #else
            material(content)
            #endif
        }
    }

    private func material(_ content: Content) -> some View {
        content
            .background(shape.fill(fill))
            .background(shape.fill(.ultraThinMaterial))
            .overlay(shape.strokeBorder(theme.colorBorderMaterialEdge, lineWidth: theme.borderWidth))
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

public func werewolfClusterMoreText(_ rest: Int, showText: Bool, showPlus: Bool) -> String {
    guard showText, rest > 0 else { return "" }
    if showPlus { return rest > 9 ? "9+" : "+\(rest)" }
    return rest > 9 ? "+" : "\(rest)"
}

public struct WerewolfCluster<TileContent: View, MoreContent: View>: View {
    private let count: Int
    private let rootSize: CGFloat
    private let ringWidth: CGFloat
    private let ringColor: Color
    private let tile: (Int) -> TileContent
    private let more: (Int) -> MoreContent

    public init(
        count: Int,
        rootSize: CGFloat,
        ringWidth: CGFloat,
        ringColor: Color,
        @ViewBuilder tile: @escaping (Int) -> TileContent,
        @ViewBuilder more: @escaping (Int) -> MoreContent
    ) {
        self.count = count
        self.rootSize = rootSize
        self.ringWidth = ringWidth
        self.ringColor = ringColor
        self.tile = tile
        self.more = more
    }

    private var many: Bool { count > 4 }
    private var shownCount: Int { Swift.min(Swift.max(0, count), many ? 3 : 4) }
    private var tileCount: Int { shownCount + (many ? 1 : 0) }
    private var rest: Int { Swift.max(0, count - 3) }

    public var body: some View {
        ZStack(alignment: .topLeading) {
            if tileCount == 1 {
                tile(0)
                    .frame(width: rootSize, height: rootSize)
                    .clipShape(Circle())
            } else if tileCount > 1 {
                let tileSize = rootSize * (tileCount == 2 ? 0.64 : 0.56)
                let far = rootSize - tileSize
                ForEach(0..<shownCount, id: \.self) { index in
                    let origin = placement(index: index, tileCount: tileCount, far: far)
                    tile(index)
                        .frame(width: tileSize, height: tileSize)
                        .clipShape(Circle())
                        .background(Circle().fill(ringColor).padding(-ringWidth))
                        .padding(.leading, origin.x)
                        .padding(.top, origin.y)
                }
                if many {
                    let origin = placement(index: 3, tileCount: 4, far: far)
                    more(rest)
                        .frame(width: tileSize, height: tileSize)
                        .clipShape(Circle())
                        .background(Circle().fill(ringColor).padding(-ringWidth))
                        .padding(.leading, origin.x)
                        .padding(.top, origin.y)
                }
            }
        }
        .frame(width: rootSize, height: rootSize, alignment: .topLeading)
    }

    private func placement(index: Int, tileCount: Int, far: CGFloat) -> CGPoint {
        switch (tileCount, index) {
        case (2, 0): return CGPoint(x: 0, y: 0)
        case (2, 1): return CGPoint(x: far, y: far)
        case (3, 0): return CGPoint(x: rootSize * 0.22, y: 0)
        case (3, 1): return CGPoint(x: 0, y: far)
        case (3, 2): return CGPoint(x: far, y: far)
        case (4, 0): return CGPoint(x: 0, y: 0)
        case (4, 1): return CGPoint(x: far, y: 0)
        case (4, 2): return CGPoint(x: 0, y: far)
        default: return CGPoint(x: far, y: far)
        }
    }
}

extension View {
    public func werewolfSeatBackground<S: Shape>(_ shape: S, color: Color?, seated: Bool, theme: WerewolfTokens) -> some View {
        background {
            if seated, let color {
                shape.fill(LinearGradient(colors: [color, theme.colorBackgroundSeatBottom], startPoint: .top, endPoint: .bottom))
            } else {
                shape.fill(color ?? .clear)
            }
        }
    }
}

private struct WerewolfInsetRim<S: Shape>: View {
    let layers: [WerewolfShadowLayer]
    let shape: S
    let edge: CGFloat

    var body: some View {
        GeometryReader { proxy in
            let box = CGRect(origin: .zero, size: proxy.size).insetBy(dx: edge, dy: edge)
            ZStack {
                ForEach(Array(layers.enumerated().reversed()), id: \.offset) { _, layer in
                    Path { path in
                        path.addPath(shape.path(in: box))
                        path.addPath(shape.path(in: box.offsetBy(dx: layer.x, dy: layer.y)))
                    }
                    .fill(layer.color, style: FillStyle(eoFill: true))
                    .mask(shape.path(in: box))
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

extension View {
    public func werewolfInsetShadow<S: Shape>(_ layers: [WerewolfShadowLayer], in shape: S, edge: CGFloat = 0) -> some View {
        let rims = layers.filter { $0.inset && $0.blur == 0 }
        return background {
            if !rims.isEmpty {
                WerewolfInsetRim(layers: rims, shape: shape, edge: edge)
            }
        }
    }
}

extension View {
    public func werewolfTrackBackground<S: Shape>(_ shape: S, color: Color, heat: Bool, shadow: [WerewolfShadowLayer], theme: WerewolfTokens) -> some View {
        background {
            if heat {
                shape.fill(LinearGradient(colors: [color, theme.colorAccent], startPoint: .leading, endPoint: .trailing))
            } else {
                shape.fill(color)
                ForEach(Array(shadow.filter { $0.inset }.enumerated().reversed()), id: \.offset) { _, layer in
                    GeometryReader { proxy in
                        let box = CGRect(origin: .zero, size: proxy.size).insetBy(dx: theme.borderWidth, dy: theme.borderWidth)
                        let margin = layer.blur * 2 + abs(layer.x) + abs(layer.y)
                        Path { path in
                            path.addRect(box.insetBy(dx: -margin, dy: -margin))
                            path.addPath(shape.path(in: box.offsetBy(dx: layer.x, dy: layer.y)))
                        }
                        .fill(layer.color, style: FillStyle(eoFill: true))
                        .blur(radius: layer.blur / 2)
                        .mask(shape.path(in: box))
                    }
                }
            }
        }
    }
}
