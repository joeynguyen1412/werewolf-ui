// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

public enum WerewolfListActionTone {
    case `default`
    case danger
}

public struct WerewolfListAction {
    public let label: String
    public let tone: WerewolfListActionTone
    public let action: () -> Void
    public let icon: AnyView?

    public init<Icon: View>(
        label: String,
        tone: WerewolfListActionTone = .default,
        action: @escaping () -> Void,
        @ViewBuilder icon: () -> Icon
    ) {
        self.label = label
        self.tone = tone
        self.action = action
        self.icon = AnyView(icon())
    }

    public init(
        label: String,
        tone: WerewolfListActionTone = .default,
        action: @escaping () -> Void
    ) {
        self.label = label
        self.tone = tone
        self.action = action
        self.icon = nil
    }
}

public enum WerewolfSwipe {
    public static let minimumDistance: CGFloat = 16
    public static let edgeGuard: CGFloat = 20
    public static let settleFraction: CGFloat = 0.5
    public static let settleSpeed: CGFloat = 500
    public static let resistance: CGFloat = 1.0 / 3.0
    public static let longPressSeconds: Double = 0.5
    public static let releaseSeconds: Double = 0.3

    /// Where a row rests after a release: `leading`, 0 or `-trailing`. Positive positions reveal the leading tiles.
    public static func settle(position: CGFloat, velocity: CGFloat, leading: CGFloat, trailing: CGFloat) -> CGFloat {
        let towardLeading = velocity >= WerewolfSwipe.settleSpeed
        let towardTrailing = velocity <= -WerewolfSwipe.settleSpeed
        if position > 0 {
            let passed = position >= leading * WerewolfSwipe.settleFraction && !towardTrailing
            return leading > 0 && (passed || towardLeading) ? leading : 0
        }
        if position < 0 {
            let passed = -position >= trailing * WerewolfSwipe.settleFraction && !towardLeading
            return trailing > 0 && (passed || towardTrailing) ? -trailing : 0
        }
        return 0
    }

    /// The row follows the finger one to one inside the tiles and at a third beyond them.
    public static func follow(_ raw: CGFloat, leading: CGFloat, trailing: CGFloat) -> CGFloat {
        if raw > leading { return leading + (raw - leading) * WerewolfSwipe.resistance }
        if raw < -trailing { return -trailing + (raw + trailing) * WerewolfSwipe.resistance }
        return raw
    }
}

public struct WerewolfListContext {
    public let cards: Bool
    public let selectionMode: Bool

    public init(cards: Bool = false, selectionMode: Bool = false) {
        self.cards = cards
        self.selectionMode = selectionMode
    }
}

public final class WerewolfListRegistry: ObservableObject {
    @Published public private(set) var openRow: UUID?
    private var suppressedRow: UUID?
    private var suppressedUntil = Date.distantPast

    public init() {}

    public func open(_ id: UUID, suppressNextPress: Bool = false) {
        if openRow != id { openRow = id }
        if suppressNextPress { swallowPress(id) }
    }

    /// The row's button still fires when a finger that swiped or long pressed it lifts. That press is swallowed, however
    /// long the finger stays down.
    public func swallowPress(_ id: UUID) {
        suppressedRow = id
        suppressedUntil = .distantFuture
    }

    /// The finger is up. A button action follows at once if there is one, so the swallow must not wait for a later press.
    public func release(_ id: UUID) {
        if suppressedRow == id { suppressedUntil = Date().addingTimeInterval(WerewolfSwipe.releaseSeconds) }
    }

    public func close(_ id: UUID) {
        if openRow == id { openRow = nil }
    }

    // A swallow stays: the list closes its rows when a finger starts to scroll, and that finger has yet to lift.
    public func closeAll() {
        if openRow != nil { openRow = nil }
    }

    /// A press that ends a swipe or a long press is swallowed; a press while any row is open closes it and does not run the action.
    public func press(_ id: UUID, perform: () -> Void) {
        if suppressedRow == id && Date() < suppressedUntil {
            suppressedRow = nil
            return
        }
        if openRow != nil {
            closeAll()
            return
        }
        perform()
    }
}

public struct WerewolfRowPress {
    private let handler: (() -> Void) -> Void

    public init(handler: @escaping (() -> Void) -> Void) {
        self.handler = handler
    }

    public func callAsFunction(_ perform: () -> Void) {
        handler(perform)
    }
}

private struct WerewolfListContextKey: EnvironmentKey {
    static let defaultValue = WerewolfListContext()
}

private struct WerewolfListRegistryKey: EnvironmentKey {
    static let defaultValue = WerewolfListRegistry()
}

private struct WerewolfRowClippedKey: EnvironmentKey {
    static let defaultValue = false
}

private struct WerewolfRowPressKey: EnvironmentKey {
    static let defaultValue = WerewolfRowPress(handler: { perform in perform() })
}

extension EnvironmentValues {
    public var werewolfList: WerewolfListContext {
        get { self[WerewolfListContextKey.self] }
        set { self[WerewolfListContextKey.self] = newValue }
    }

    public var werewolfListRegistry: WerewolfListRegistry {
        get { self[WerewolfListRegistryKey.self] }
        set { self[WerewolfListRegistryKey.self] = newValue }
    }

    public var werewolfRowClipped: Bool {
        get { self[WerewolfRowClippedKey.self] }
        set { self[WerewolfRowClippedKey.self] = newValue }
    }

    public var werewolfRowPress: WerewolfRowPress {
        get { self[WerewolfRowPressKey.self] }
        set { self[WerewolfRowPressKey.self] = newValue }
    }

    public var werewolfLargeText: Bool {
        dynamicTypeSize.isAccessibilitySize
    }
}

private struct WerewolfListScopeModifier: ViewModifier {
    @StateObject private var registry = WerewolfListRegistry()
    let cards: Bool
    let selectionMode: Bool

    func body(content: Content) -> some View {
        content
            .environment(\.werewolfList, WerewolfListContext(cards: cards, selectionMode: selectionMode))
            .environment(\.werewolfListRegistry, registry)
            .simultaneousGesture(
                DragGesture(minimumDistance: WerewolfSwipe.minimumDistance)
                    .onChanged { value in
                        if abs(value.translation.height) > abs(value.translation.width) { registry.closeAll() }
                    }
            )
    }
}

public struct WerewolfListRowStyle: ButtonStyle {
    private let onPressedChange: (Bool) -> Void

    public init(onPressedChange: @escaping (Bool) -> Void) {
        self.onPressedChange = onPressedChange
    }

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .onChange(of: configuration.isPressed) { pressed in
                onPressedChange(pressed)
            }
    }
}

private struct WerewolfSwipeWidths: Equatable {
    var leading: CGFloat = 0
    var trailing: CGFloat = 0
}

private struct WerewolfSwipeWidthsKey: PreferenceKey {
    static let defaultValue = WerewolfSwipeWidths()

    static func reduce(value: inout WerewolfSwipeWidths, nextValue: () -> WerewolfSwipeWidths) {
        let next = nextValue()
        value.leading = max(value.leading, next.leading)
        value.trailing = max(value.trailing, next.trailing)
    }
}

private struct WerewolfSwipeTile: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var pressed = false
    let action: WerewolfListAction
    let close: () -> Void

    private var danger: Bool { action.tone == .danger }

    var body: some View {
        Button {
            close()
            action.action()
        } label: {
            VStack(spacing: theme.spacing2xs) {
                if let icon = action.icon {
                    icon
                        .frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
                        .foregroundStyle(danger ? theme.colorIconOnDanger : theme.colorIconOnAccent)
                }
                Text(action.label)
                    .werewolfFont(.sans, size: theme.fontSizeXs, weight: .medium)
                    .foregroundStyle(danger ? theme.colorTextOnDanger : theme.colorTextOnAccent)
                    .lineLimit(1)
            }
            .padding(.horizontal, theme.spacingMd)
            .frame(minWidth: theme.sizeTargetMin)
            .frame(maxHeight: .infinity)
            .background(danger ? theme.colorDanger : theme.colorAccent)
            .werewolfOverlay(danger ? theme.colorOverlayPressedOnDanger : theme.colorOverlayPressedOnAccent, in: Rectangle(), active: pressed)
        }
        .buttonStyle(WerewolfListRowStyle(onPressedChange: { pressed = $0 }))
        .accessibilityLabel(action.label)
    }
}

// The position is in start-to-end terms. SwiftUI already mirrors offset(x:) right to left, so it is passed as it is.
struct WerewolfSwipeSlide: ViewModifier {
    let position: CGFloat

    func body(content: Content) -> some View {
        content.offset(x: position)
    }
}

// A covered tile bleeds through the edges of its row, so a side is painted only while the row has slid off it. The width
// is animatable, so a closing row keeps its tiles until it has arrived.
private struct WerewolfSwipeUncovered: ViewModifier, Animatable {
    var width: CGFloat

    var animatableData: CGFloat {
        get { width }
        set { width = newValue }
    }

    func body(content: Content) -> some View {
        content.opacity(width > 0 ? 1 : 0)
    }
}

private struct WerewolfSwipeRow<Content: View>: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.werewolfList) private var list
    @ObservedObject var registry: WerewolfListRegistry
    private let motion = WerewolfMotion()
    @State private var rowID = UUID()
    @State private var widths = WerewolfSwipeWidths()
    @State private var side: Int = 0
    @State private var live: CGFloat?
    @State private var engaged = false
    @State private var ignoring = false
    @State private var lastTime: Date?
    @State private var lastX: CGFloat = 0
    @State private var velocity: CGFloat = 0
    @GestureState private var dragActive = false

    let leading: [WerewolfListAction]
    let trailing: [WerewolfListAction]
    let content: Content

    private var direction: CGFloat { layoutDirection == .rightToLeft ? -1 : 1 }
    private var isOpen: Bool { registry.openRow == rowID }

    private var resting: CGFloat {
        if !isOpen { return 0 }
        return side >= 0 ? widths.leading : -widths.trailing
    }

    private var settleAnimation: Animation? {
        motion.reduced ? nil : motion.animation(theme.easeStandard, duration: theme.durationMedium)
    }

    private var clipShape: WerewolfRoundedRectangle {
        WerewolfRoundedRectangle(cornerRadius: list.cards ? theme.radiusContainer : 0, theme: theme)
    }

    var body: some View {
        content
            .environment(\.werewolfRowClipped, true)
            .background(clipShape.fill(theme.colorBackgroundSurface))
            .modifier(WerewolfSwipeSlide(position: live ?? resting))
            .transaction { transaction in
                if live != nil { transaction.animation = nil }
            }
            .background(alignment: .center) { tiles }
            .clipShape(clipShape)
            .werewolfOuterShadows(list.cards ? theme.shadowPanel : [])
            .onPreferenceChange(WerewolfSwipeWidthsKey.self) { widths = $0 }
            .environment(\.werewolfRowPress, WerewolfRowPress(handler: { perform in registry.press(rowID, perform: perform) }))
            .simultaneousGesture(drag)
            .onChange(of: dragActive) { active in
                if !active { settleCancelledDrag() }
            }
            .simultaneousGesture(
                LongPressGesture(minimumDuration: WerewolfSwipe.longPressSeconds, maximumDistance: WerewolfSwipe.minimumDistance)
                    .onEnded { _ in openWithLongPress() }
            )
            .modifier(WerewolfSwipeCustomActions(actions: leading + trailing))
    }

    private var tiles: some View {
        HStack(spacing: 0) {
            HStack(spacing: 0) {
                ForEach(Array(leading.enumerated()), id: \.offset) { _, action in
                    WerewolfSwipeTile(action: action, close: closeRow)
                }
            }
            .background(GeometryReader { proxy in
                Color.clear.preference(key: WerewolfSwipeWidthsKey.self, value: WerewolfSwipeWidths(leading: proxy.size.width, trailing: 0))
            })
            .modifier(WerewolfSwipeUncovered(width: max(live ?? resting, 0)))
            Spacer(minLength: 0)
            HStack(spacing: 0) {
                ForEach(Array(trailing.enumerated()), id: \.offset) { _, action in
                    WerewolfSwipeTile(action: action, close: closeRow)
                }
            }
            .background(GeometryReader { proxy in
                Color.clear.preference(key: WerewolfSwipeWidthsKey.self, value: WerewolfSwipeWidths(leading: 0, trailing: proxy.size.width))
            })
            .modifier(WerewolfSwipeUncovered(width: max(-(live ?? resting), 0)))
        }
        .accessibilityHidden(!isOpen)
    }

    private var drag: some Gesture {
        DragGesture(minimumDistance: WerewolfSwipe.minimumDistance, coordinateSpace: .global)
            .updating($dragActive) { _, active, _ in active = true }
            .onChanged { value in
                if !engaged && !ignoring {
                    if abs(value.translation.height) > abs(value.translation.width) || startsAtEdge(value.startLocation.x) {
                        ignoring = true
                        return
                    }
                    engaged = true
                    if registry.openRow != rowID { registry.closeAll() }
                    registry.swallowPress(rowID)
                    lastTime = value.time
                    lastX = value.translation.width * direction
                }
                guard engaged else { return }
                let logical = value.translation.width * direction
                if let previous = lastTime {
                    let elapsed = value.time.timeIntervalSince(previous)
                    if elapsed > 0 { velocity = (logical - lastX) / CGFloat(elapsed) }
                }
                lastTime = value.time
                lastX = logical
                live = WerewolfSwipe.follow(resting + logical, leading: widths.leading, trailing: widths.trailing)
            }
            .onEnded { _ in
                defer {
                    registry.release(rowID)
                    engaged = false
                    ignoring = false
                    lastTime = nil
                    velocity = 0
                }
                guard engaged, let position = live else { return }
                let target = WerewolfSwipe.settle(position: position, velocity: velocity, leading: widths.leading, trailing: widths.trailing)
                withAnimation(settleAnimation) {
                    if target == 0 {
                        registry.close(rowID)
                    } else {
                        side = target > 0 ? 1 : -1
                        registry.open(rowID)
                    }
                    live = nil
                }
            }
    }

    // A drag that the system cancels (a scroll view takes the touch, a call comes in) never reaches
    // onEnded. Its gesture state still resets, so on the next run loop, after any onEnded has run,
    // a drag that is still engaged goes back to where it rested.
    private func settleCancelledDrag() {
        DispatchQueue.main.async {
            guard engaged || ignoring || live != nil else { return }
            registry.release(rowID)
            engaged = false
            ignoring = false
            lastTime = nil
            velocity = 0
            withAnimation(settleAnimation) { live = nil }
        }
    }

    private func startsAtEdge(_ x: CGFloat) -> Bool {
        #if canImport(UIKit)
        let width = UIScreen.main.bounds.width
        let fromLeadingEdge = layoutDirection == .rightToLeft ? width - x : x
        return fromLeadingEdge < WerewolfSwipe.edgeGuard
        #else
        return false
        #endif
    }

    private func openWithLongPress() {
        guard !leading.isEmpty || !trailing.isEmpty else { return }
        side = trailing.isEmpty ? 1 : -1
        withAnimation(settleAnimation) {
            registry.open(rowID, suppressNextPress: true)
        }
    }

    private func closeRow() {
        withAnimation(settleAnimation) {
            registry.closeAll()
        }
        registry.release(rowID)
    }
}

private struct WerewolfSwipeCustomActions: ViewModifier {
    let actions: [WerewolfListAction]

    func body(content: Content) -> some View {
        actions.reduce(AnyView(content)) { view, action in
            AnyView(view.accessibilityAction(named: Text(action.label)) { action.action() })
        }
    }
}

private struct WerewolfSwipeModifier: ViewModifier {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.werewolfListRegistry) private var registry
    let leading: [WerewolfListAction]
    let trailing: [WerewolfListAction]

    @ViewBuilder
    func body(content: Content) -> some View {
        if !isEnabled || (leading.isEmpty && trailing.isEmpty) {
            content
        } else {
            WerewolfSwipeRow(registry: registry, leading: leading, trailing: trailing, content: content)
        }
    }
}

extension View {
    public func werewolfListScope(cards: Bool, selectionMode: Bool) -> some View {
        modifier(WerewolfListScopeModifier(cards: cards, selectionMode: selectionMode))
    }

    public func werewolfSwipeActions(leading: [WerewolfListAction], trailing: [WerewolfListAction]) -> some View {
        modifier(WerewolfSwipeModifier(leading: leading, trailing: trailing))
    }
}
