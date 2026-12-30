// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public struct WerewolfMotion: DynamicProperty {
    @Environment(\.accessibilityReduceMotion) private var systemReduced

    public init() {}

    public var reduced: Bool { systemReduced }

    public func animation(_ easing: WerewolfEasing, duration: TimeInterval) -> Animation? {
        reduced ? nil : .timingCurve(easing.x1, easing.y1, easing.x2, easing.y2, duration: duration)
    }

    public func exitAnimation(duration: TimeInterval, theme: WerewolfTokens) -> Animation? {
        animation(theme.easeExit, duration: duration)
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
    var inset: CGFloat = 0

    func body(content: Content) -> some View {
        let stroke = visible ? (color ?? theme.colorFocusRing) : Color.clear
        let grow = inside ? -(theme.outlineWidthFocusRing / 2) - inset : theme.outlineOffsetFocusRing + theme.outlineWidthFocusRing / 2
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
        content.background(
            Color.clear
                .frame(minWidth: theme.sizeTargetMin, minHeight: theme.sizeTargetMin)
                .contentShape(Rectangle())
        )
    }
}

private struct WerewolfDirectionalHitAreaModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    let horizontal: Bool
    let vertical: Bool

    func body(content: Content) -> some View {
        content.background(
            Color.clear
                .frame(
                    minWidth: horizontal ? theme.sizeTargetMin : nil,
                    minHeight: vertical ? theme.sizeTargetMin : nil
                )
                .contentShape(Rectangle())
        )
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

private struct WerewolfOuterShadowsModifier: ViewModifier {
    let layers: [WerewolfShadowLayer]

    func body(content: Content) -> some View {
        let outer = layers.filter { !$0.inset }
        let first = outer.indices.contains(0) ? outer[0] : nil
        let second = outer.indices.contains(1) ? outer[1] : nil
        let third = outer.indices.contains(2) ? outer[2] : nil
        content
            .compositingGroup()
            .shadow(color: first?.color ?? .clear, radius: (first?.blur ?? 0) / 2, x: first?.x ?? 0, y: first?.y ?? 0)
            .shadow(color: second?.color ?? .clear, radius: (second?.blur ?? 0) / 2, x: second?.x ?? 0, y: second?.y ?? 0)
            .shadow(color: third?.color ?? .clear, radius: (third?.blur ?? 0) / 2, x: third?.x ?? 0, y: third?.y ?? 0)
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

    @ViewBuilder
    public func werewolfClipped<S: Shape>(_ shape: S, when clips: Bool) -> some View {
        if clips {
            clipShape(shape)
        } else {
            self
        }
    }

    public func werewolfFocusRing<S: InsettableShape>(_ visible: Bool, in shape: S, inside: Bool, inset: CGFloat) -> some View {
        modifier(WerewolfFocusRingModifier(shape: shape, color: nil, visible: visible, inside: inside, inset: inset))
    }

    public func werewolfFocusRing<S: InsettableShape>(_ color: Color?, in shape: S) -> some View {
        modifier(WerewolfFocusRingModifier(shape: shape, color: color, visible: color != nil))
    }

    /// The border of a field, drawn inside the shape. A disabled field dashes it, as the web's disabled:border-dashed,
    /// so the box reads as unavailable even where its color barely changes.
    public func werewolfBorder<S: InsettableShape>(_ color: Color, width: CGFloat, dashed: Bool, in shape: S) -> some View {
        overlay(shape.strokeBorder(color, style: StrokeStyle(lineWidth: width, dash: dashed ? [width * 4, width * 4] : [])))
    }

    /// A ring drawn flush outside the shape, as the web's ring-N box-shadow: the soft halo of a focused field, or the
    /// one-point edge of a raised surface. Unlike the focus ring it leaves no gap, so it reads as part of the box.
    public func werewolfRing<S: InsettableShape>(_ color: Color?, width: CGFloat?, in shape: S) -> some View {
        overlay(
            shape
                .inset(by: -(width ?? 0) / 2)
                .stroke(color ?? Color.clear, lineWidth: width ?? 0)
                .allowsHitTesting(false)
        )
    }

    public func werewolfOuterShadows(_ layers: [WerewolfShadowLayer]?) -> some View {
        modifier(WerewolfOuterShadowsModifier(layers: layers ?? []))
    }

    public func werewolfHitArea() -> some View {
        modifier(WerewolfHitAreaModifier())
    }

    public func werewolfHitArea(horizontal: Bool, vertical: Bool) -> some View {
        modifier(WerewolfDirectionalHitAreaModifier(horizontal: horizontal, vertical: vertical))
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
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    let shape: S
    let fill: Color
    let control: Bool

    func body(content: Content) -> some View {
        if reduceTransparency {
            content.background(shape.fill(theme.colorBackgroundSurface))
        } else {
            // The Liquid Glass call is only in the iOS 26 SDK; #available alone still fails to compile on Xcode 15 and 16.
            #if compiler(>=6.2)
            if #available(iOS 26.0, *) {
                chromeFinish(content.glassEffect(.regular, in: shape).background(shape.fill(fill)))
            } else {
                material(content)
            }
            #else
            material(content)
            #endif
        }
    }

    private func material(_ content: Content) -> some View {
        chromeFinish(
            content
                .background(shape.fill(fill))
                .background(shape.fill(.ultraThinMaterial))
        )
    }

    private func chromeFinish<V: View>(_ base: V) -> some View {
        let isDark = colorScheme == .dark
        let rim = LinearGradient(
            stops: [
                .init(color: theme.colorOverlayHighlightOnMaterial, location: 0),
                .init(color: .clear, location: 0.35),
                .init(color: .clear, location: 0.65),
                .init(color: theme.colorOverlayHighlightOnMaterial.opacity(0.7), location: 1),
            ],
            startPoint: .top,
            endPoint: .bottom
        )
        return base
            .overlay(shape.strokeBorder(rim, lineWidth: 1.25))
            .overlay(shape.strokeBorder(theme.colorBorderMaterialEdge, lineWidth: 0.5))
            // The web's glass drop (GLASS_DROP in the tokens' tailwind.mjs): 1pt down, 3pt blur, which SwiftUI takes as a
            // radius of half the blur. Faint under all light glass; in dark only a control keeps it.
            .shadow(
                color: Color.black.opacity(isDark ? (control ? 0.28 : 0) : 0.06),
                radius: 1.5,
                x: 0,
                y: 1
            )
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
            .frame(maxWidth: theme.sizePanelLg)
            .padding(.horizontal, theme.spacingMd)
            .frame(maxWidth: .infinity)
    }
}

private struct WerewolfIconFrameModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme

    func body(content: Content) -> some View {
        content.dynamicTypeSize(.large).frame(width: theme.sizeIconLg, height: theme.sizeIconLg)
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

    public func werewolfSelectionIndicator<S: Shape>(selected: String?, fill: Color, in shape: S, animation: Animation?, overhang: CGFloat = 0, inset: CGFloat = 0) -> some View {
        backgroundPreferenceValue(WerewolfIndicatorBoundsKey.self) { bounds in
            GeometryReader { proxy in
                if let selected, let anchor = bounds[selected] {
                    let frame = proxy[anchor]
                    let left = overhang > 0 ? max(inset, frame.minX - overhang) : frame.minX
                    let right = overhang > 0 ? min(proxy.size.width - inset, frame.maxX + overhang) : frame.maxX
                    let pill = CGRect(x: left, y: frame.minY, width: max(0, right - left), height: frame.height)
                    shape
                        .fill(fill)
                        .frame(width: pill.width, height: pill.height)
                        .offset(x: pill.minX, y: pill.minY)
                        .animation(animation, value: pill)
                }
            }
            // The bounds are read from the left, and right to left SwiftUI would mirror the offset on top of them.
            .environment(\.layoutDirection, .leftToRight)
        }
    }

    public func werewolfGlass<S: InsettableShape>(in shape: S, fill: Color, control: Bool = false) -> some View {
        modifier(WerewolfGlassModifier(shape: shape, fill: fill, control: control))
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

    public func werewolfTokenAvatar() -> some View {
        modifier(WerewolfTokenAvatarModifier())
    }

    public func werewolfCompactVerticalHitArea(iconHeight: CGFloat) -> some View {
        let _ = iconHeight
        return self
    }

    public func werewolfCompactCheckbox() -> some View {
        self
    }

    public func werewolfRowHitArea() -> some View {
        werewolfHitArea()
    }

    public func werewolfHalfTurn(_ open: Bool, animation: Animation?) -> some View {
        rotationEffect(.degrees(open ? 180 : 0))
            .animation(animation, value: open)
    }
}

private struct WerewolfTokenAvatarModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme

    func body(content: Content) -> some View {
        content
            .environment(\.werewolfAvatarOverride, WerewolfAvatarOverride(size: theme.sizeInlineXs, fontSize: theme.fontSizeXs))
            .frame(width: theme.sizeInlineXs, height: theme.sizeInlineXs)
            .padding(.leading, -theme.spacingXs)
    }
}

public struct WerewolfTightVStack<Content: View>: View {
    @Environment(\.werewolfTheme) private var theme
    private let compact: Bool
    private let content: Content

    public init(compact: Bool = false, @ViewBuilder content: () -> Content) {
        self.compact = compact
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: compact ? theme.spacing2xs : theme.spacingXs) {
            content
        }
    }
}

public struct WerewolfAvatarOverride: Equatable, Sendable {
    public let size: CGFloat
    public let fontSize: CGFloat?
    public let hideText: Bool

    public init(size: CGFloat, fontSize: CGFloat? = nil, hideText: Bool = false) {
        self.size = size
        self.fontSize = fontSize
        self.hideText = hideText
    }
}

private struct WerewolfAvatarOverrideKey: EnvironmentKey {
    static let defaultValue: WerewolfAvatarOverride? = nil
}

extension EnvironmentValues {
    public var werewolfAvatarOverride: WerewolfAvatarOverride? {
        get { self[WerewolfAvatarOverrideKey.self] }
        set { self[WerewolfAvatarOverrideKey.self] = newValue }
    }
}

public func werewolfClusterMoreText(_ rest: Int, showText: Bool, showPlus: Bool) -> String {
    guard showText, rest > 0 else { return "" }
    if showPlus { return rest > 9 ? "9+" : "+\(rest)" }
    return rest > 9 ? "+" : "\(rest)"
}

public struct WerewolfCluster<TileContent: View, MoreContent: View>: View {
    @Environment(\.werewolfTheme) private var theme
    private let count: Int
    private let rootSize: CGFloat
    private let ringWidth: CGFloat
    private let ringColor: Color
    private let showText: Bool
    private let tile: (Int) -> TileContent
    private let more: (Int) -> MoreContent

    public init(
        count: Int,
        rootSize: CGFloat,
        ringWidth: CGFloat,
        ringColor: Color,
        showText: Bool = true,
        @ViewBuilder tile: @escaping (Int) -> TileContent,
        @ViewBuilder more: @escaping (Int) -> MoreContent
    ) {
        self.count = count
        self.rootSize = rootSize
        self.ringWidth = ringWidth
        self.ringColor = ringColor
        self.showText = showText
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
                    .environment(\.werewolfAvatarOverride, WerewolfAvatarOverride(size: rootSize))
                    .frame(width: rootSize, height: rootSize)
                    .clipShape(Circle())
            } else if tileCount > 1 {
                let tileSize = rootSize * (tileCount == 2 ? 0.64 : 0.56)
                let far = rootSize - tileSize
                let tileOverride = WerewolfAvatarOverride(size: tileSize, fontSize: theme.fontSizeXs, hideText: !showText)
                ForEach(0..<shownCount, id: \.self) { index in
                    let origin = placement(index: index, tileCount: tileCount, far: far)
                    tile(index)
                        .environment(\.werewolfAvatarOverride, tileOverride)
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
    /// The fill of surface-seat with its light hairline, or of surface-picked, which has none. A Button in an attached
    /// group passes hairline: false, since the group draws one around all of them.
    public func werewolfSeatBackground<S: Shape>(_ shape: S, color: Color?, seated: Bool, theme: WerewolfTokens, hairline: Bool = true, picked: Bool = false) -> some View {
        background {
            if seated, let color {
                shape.fill(LinearGradient(colors: [color, picked ? theme.colorBackgroundPickedBottom : theme.colorBackgroundSeatBottom], startPoint: .top, endPoint: .bottom))
            } else {
                shape.fill(color ?? .clear)
            }
        }
        .werewolfSeatHairline(shape, active: seated && hairline && !picked, theme: theme)
    }

    /// The seat shadow's hairline layer (no blur, 1pt spread, light only). SwiftUI's shadow has no spread, so this is a
    /// stroke behind the opaque fill: only its outer half shows.
    public func werewolfSeatHairline<S: Shape>(_ shape: S, active: Bool, theme: WerewolfTokens) -> some View {
        background {
            if active, let ring = theme.shadowSeat.first(where: { !$0.inset && $0.blur == 0 && $0.spread > 0 }) {
                shape.stroke(ring.color, lineWidth: ring.spread * 2)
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
                    let reach = layer.blur * 3
                    Path { path in
                        path.addRect(box.insetBy(dx: -reach - 1, dy: -reach - 1))
                        path.addPath(shape.path(in: box.offsetBy(dx: layer.x, dy: layer.y)))
                    }
                    .fill(layer.color, style: FillStyle(eoFill: true))
                    .blur(radius: layer.blur / 2)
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
        let insets = layers.filter { $0.inset }
        return background {
            if !insets.isEmpty {
                WerewolfInsetRim(layers: insets, shape: shape, edge: edge)
            }
        }
    }
}

extension View {
    public func werewolfTrackBackground<S: Shape>(_ shape: S, color: Color, heat: Bool, theme: WerewolfTokens) -> some View {
        background {
            if heat {
                shape.fill(LinearGradient(colors: [color, theme.colorAccent], startPoint: .leading, endPoint: .trailing))
            } else {
                shape.fill(color)
            }
        }
    }
}

public enum WerewolfGroupButtonSize: Sendable {
    case sm
    case md
    case lg
    case xl
}

public enum WerewolfGroupButtonVariant: Sendable {
    case secondary
    case solid
    case soft
    case ghost
    case destructive
    case destructiveSoft
}

public struct WerewolfButtonGroupContext: Sendable {
    public let attached: Bool
    public let isVertical: Bool
    public let fillsWidth: Bool
    public let size: WerewolfGroupButtonSize
    public let variant: WerewolfGroupButtonVariant

    public init(
        attached: Bool = false,
        isVertical: Bool = false,
        fillsWidth: Bool = false,
        size: WerewolfGroupButtonSize = .lg,
        variant: WerewolfGroupButtonVariant = .secondary
    ) {
        self.attached = attached
        self.isVertical = isVertical
        self.fillsWidth = fillsWidth
        self.size = size
        self.variant = variant
    }
}

private struct WerewolfButtonGroupKey: EnvironmentKey {
    static let defaultValue: WerewolfButtonGroupContext? = nil
}

private struct WerewolfButtonGroupItemBoundsKey: PreferenceKey {
    static let defaultValue: [Anchor<CGRect>] = []
    static func reduce(value: inout [Anchor<CGRect>], nextValue: () -> [Anchor<CGRect>]) {
        value.append(contentsOf: nextValue())
    }
}

private struct WerewolfButtonGroupFocusKey: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil
    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) {
        value = value ?? nextValue()
    }
}

extension EnvironmentValues {
    public var werewolfButtonGroup: WerewolfButtonGroupContext? {
        get { self[WerewolfButtonGroupKey.self] }
        set { self[WerewolfButtonGroupKey.self] = newValue }
    }
}

private struct WerewolfButtonGroupSeamsModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    let active: Bool
    let isVertical: Bool

    func body(content: Content) -> some View {
        content.overlayPreferenceValue(WerewolfButtonGroupItemBoundsKey.self) { anchors in
            GeometryReader { proxy in
                if active, anchors.count > 1 {
                    let lineWidth = theme.borderWidth
                    let rects = anchors.map { proxy[$0] }.sorted {
                        isVertical ? ($0.minY < $1.minY) : ($0.minX < $1.minX)
                    }
                    ForEach(0..<(rects.count - 1), id: \.self) { index in
                        let rect = rects[index]
                        if isVertical {
                            Rectangle()
                                .fill(theme.colorBorder)
                                .frame(width: rect.width, height: lineWidth)
                                .offset(x: rect.minX, y: rect.maxY - lineWidth / 2)
                        } else {
                            Rectangle()
                                .fill(theme.colorBorder)
                                .frame(width: lineWidth, height: rect.height)
                                .offset(x: rect.maxX - lineWidth / 2, y: rect.minY)
                        }
                    }
                }
            }
            .environment(\.layoutDirection, .leftToRight)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }
}

// A rectangle whose four corners each take their own radius, in physical corners so a right-to-left layout keeps the
// group's rounded corners where the group draws them.
private struct WerewolfCornerRect: Shape {
    let topLeft: CGFloat
    let topRight: CGFloat
    let bottomRight: CGFloat
    let bottomLeft: CGFloat

    func path(in rect: CGRect) -> Path {
        let limit = min(rect.width, rect.height) / 2
        let tl = min(topLeft, limit), tr = min(topRight, limit), br = min(bottomRight, limit), bl = min(bottomLeft, limit)
        var path = Path()
        path.move(to: CGPoint(x: rect.minX + tl, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX - tr, y: rect.minY))
        path.addArc(tangent1End: CGPoint(x: rect.maxX, y: rect.minY), tangent2End: CGPoint(x: rect.maxX, y: rect.minY + tr), radius: tr)
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY - br))
        path.addArc(tangent1End: CGPoint(x: rect.maxX, y: rect.maxY), tangent2End: CGPoint(x: rect.maxX - br, y: rect.maxY), radius: br)
        path.addLine(to: CGPoint(x: rect.minX + bl, y: rect.maxY))
        path.addArc(tangent1End: CGPoint(x: rect.minX, y: rect.maxY), tangent2End: CGPoint(x: rect.minX, y: rect.maxY - bl), radius: bl)
        path.addLine(to: CGPoint(x: rect.minX, y: rect.minY + tl))
        path.addArc(tangent1End: CGPoint(x: rect.minX, y: rect.minY), tangent2End: CGPoint(x: rect.minX + tl, y: rect.minY), radius: tl)
        path.closeSubpath()
        return path
    }
}

// The group's clip would cut a focused button's ring, so the group draws the ring itself above the clip, as the web lifts
// the focused button. Edge corners follow the group radius; inner corners stay square.
private struct WerewolfButtonGroupFocusRingModifier: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    let active: Bool
    let cornerRadius: CGFloat

    func body(content: Content) -> some View {
        content.overlayPreferenceValue(WerewolfButtonGroupFocusKey.self) { anchor in
            GeometryReader { proxy in
                if active, let anchor {
                    let item = proxy[anchor]
                    let grow = theme.outlineOffsetFocusRing + theme.outlineWidthFocusRing / 2
                    let edge: CGFloat = 0.5
                    let left = item.minX <= edge
                    let right = item.maxX >= proxy.size.width - edge
                    let top = item.minY <= edge
                    let bottom = item.maxY >= proxy.size.height - edge
                    let radius = cornerRadius + grow
                    WerewolfCornerRect(
                        topLeft: top && left ? radius : 0,
                        topRight: top && right ? radius : 0,
                        bottomRight: bottom && right ? radius : 0,
                        bottomLeft: bottom && left ? radius : 0
                    )
                    .stroke(theme.colorFocusRing, lineWidth: theme.outlineWidthFocusRing)
                    .frame(width: item.width + 2 * grow, height: item.height + 2 * grow)
                    .offset(x: item.minX - grow, y: item.minY - grow)
                }
            }
            .environment(\.layoutDirection, .leftToRight)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }
}

extension View {
    public func werewolfButtonGroupFocusBounds(_ active: Bool) -> some View {
        anchorPreference(key: WerewolfButtonGroupFocusKey.self, value: .bounds) { active ? $0 : nil }
    }

    public func werewolfButtonGroupFocusRing(_ active: Bool, cornerRadius: CGFloat) -> some View {
        modifier(WerewolfButtonGroupFocusRingModifier(active: active, cornerRadius: cornerRadius))
    }

    public func werewolfButtonGroupItemBounds(_ active: Bool = true) -> some View {
        anchorPreference(key: WerewolfButtonGroupItemBoundsKey.self, value: .bounds) { active ? [$0] : [] }
    }

    public func werewolfButtonGroupSeams(_ active: Bool, isVertical: Bool) -> some View {
        modifier(WerewolfButtonGroupSeamsModifier(active: active, isVertical: isVertical))
    }
}
