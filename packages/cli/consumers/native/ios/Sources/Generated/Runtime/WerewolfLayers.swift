// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfOverlaySide {
    case top
    case right
    case bottom
    case left
}

public enum WerewolfOverlayAlign {
    case start
    case center
    case end
}

public enum WerewolfLayer {
    case popover
    case menu
    case sheet
    case dialog
}

public enum WerewolfLayerOrder {
    public static let popover = 0
    public static let menu = 0
    public static let sheet = 1
    public static let dialog = 2
    public static let toast = 3
    public static let tooltip = 4
}

extension WerewolfOverlaySide {
    func arrowEdge(layoutDirection: LayoutDirection) -> Edge {
        switch self {
        case .top: return .top
        case .bottom: return .bottom
        case .left: return layoutDirection == .rightToLeft ? .trailing : .leading
        case .right: return layoutDirection == .rightToLeft ? .leading : .trailing
        }
    }
}

public enum WerewolfDetent: CaseIterable {
    case sm, md, lg, full

    public var fraction: CGFloat {
        switch self {
        case .sm: return 1.0 / 3.0
        case .md: return 1.0 / 2.0
        case .lg: return 3.0 / 4.0
        case .full: return 1.0
        }
    }

    public func height(content: CGFloat, container: CGFloat) -> CGFloat {
        self == .full ? container : min(content, container * fraction)
    }
}

public enum WerewolfLayerMotion {
    public enum Surface {
        case scrim, sheet, dialog, toast, tooltip
    }

    static let dialogScale: CGFloat = 0.95

    public static func enterDuration(_ surface: Surface, theme: WerewolfTokens) -> TimeInterval {
        switch surface {
        case .scrim, .sheet, .dialog: return theme.durationSlow
        case .toast: return theme.durationMedium
        case .tooltip: return theme.durationFast
        }
    }

    public static func exitDuration(_ surface: Surface, theme: WerewolfTokens) -> TimeInterval {
        switch surface {
        case .scrim, .dialog, .tooltip: return theme.durationFast
        case .sheet, .toast: return theme.durationMedium
        }
    }

    static func hiddenScale(_ surface: Surface, reduced: Bool) -> CGFloat {
        if reduced { return 1 }
        return surface == .dialog ? dialogScale : 1
    }

    static func hiddenOffset(_ surface: Surface, reduced: Bool, height: CGFloat) -> CGFloat {
        if reduced { return 0 }
        return surface == .sheet || surface == .toast ? height : 0
    }

    public static func animation(_ surface: Surface, shown: Bool, theme: WerewolfTokens) -> Animation {
        let easing = shown ? theme.easeEnter : theme.easeExit
        let duration = shown ? enterDuration(surface, theme: theme) : exitDuration(surface, theme: theme)
        return .timingCurve(easing.x1, easing.y1, easing.x2, easing.y2, duration: duration)
    }
}

private struct WerewolfSizeKey: PreferenceKey {
    static let defaultValue: CGSize = .zero
    static func reduce(value: inout CGSize, nextValue: () -> CGSize) { value = nextValue() }
}

extension View {
    func werewolfMeasure(_ size: Binding<CGSize>) -> some View {
        background(
            GeometryReader { proxy in
                Color.clear.preference(key: WerewolfSizeKey.self, value: proxy.size)
            }
        )
        .onPreferenceChange(WerewolfSizeKey.self) { size.wrappedValue = $0 }
    }
}

struct WerewolfLayerAppearance: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    private let motion = WerewolfMotion()
    @State private var size: CGSize = .zero
    let surface: WerewolfLayerMotion.Surface
    let shown: Bool

    func body(content: Content) -> some View {
        let reduced = motion.reduced
        content
            .werewolfMeasure($size)
            .opacity(shown ? 1 : 0)
            .scaleEffect(shown ? 1 : WerewolfLayerMotion.hiddenScale(surface, reduced: reduced))
            .offset(y: shown ? 0 : WerewolfLayerMotion.hiddenOffset(surface, reduced: reduced, height: size.height))
            .animation(WerewolfLayerMotion.animation(surface, shown: shown, theme: theme), value: shown)
    }
}

private struct WerewolfBottomInsetEnvironmentKey: EnvironmentKey {
    static let defaultValue: CGFloat = 0
}

public struct WerewolfBottomInsetKey: PreferenceKey {
    public static let defaultValue: CGFloat = 0
    public static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

extension EnvironmentValues {
    public var werewolfBottomInset: CGFloat {
        get { self[WerewolfBottomInsetEnvironmentKey.self] }
        set { self[WerewolfBottomInsetEnvironmentKey.self] = newValue }
    }
}

extension View {
    public func werewolfBottomInset(_ inset: CGFloat) -> some View {
        environment(\.werewolfBottomInset, inset)
    }

    public func werewolfReportBottomInset(_ inset: CGFloat) -> some View {
        preference(key: WerewolfBottomInsetKey.self, value: inset)
    }
}

/// What a dialog shows and says, kept current while it is open. The presenting view hands in its newest content each
/// time its body runs; the host reads it from here, so the dialog follows the state it was opened from.
final class WerewolfLiveContent: ObservableObject {
    @Published private(set) var view: AnyView
    @Published private(set) var title: String
    private var pending: (view: AnyView, title: String)?

    init(view: AnyView, title: String) {
        self.view = view
        self.title = title
    }

    /// Called from a body, where publishing is not allowed, so the change lands on the next turn of the main queue.
    func feed(_ view: AnyView, title: String) {
        let scheduled = pending != nil
        pending = (view, title)
        guard !scheduled else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self, let next = self.pending else { return }
            self.pending = nil
            self.view = next.view
            self.title = next.title
        }
    }
}

final class WerewolfLayerCenter: ObservableObject {
    struct Entry: Identifiable {
        let id: UUID
        let layer: WerewolfLayer
        var title: String
        var dismissOnScrim: Bool
        var dismissLabel: String
        var closing: Bool
        let live: WerewolfLiveContent
        var dismiss: () -> Void
    }

    struct TooltipEntry: Identifiable {
        let id: UUID
        var side: WerewolfOverlaySide
        var align: WerewolfOverlayAlign
        var closing: Bool
        var content: () -> AnyView
    }

    @Published private(set) var entries: [Entry] = []
    @Published private(set) var tooltip: TooltipEntry?

    var hasModal: Bool { entries.contains { !$0.closing } }

    func present(
        layer: WerewolfLayer,
        title: String,
        dismissOnScrim: Bool,
        dismissLabel: String,
        live: WerewolfLiveContent,
        dismiss: @escaping () -> Void
    ) -> UUID {
        let id = UUID()
        entries.append(Entry(id: id, layer: layer, title: title, dismissOnScrim: dismissOnScrim, dismissLabel: dismissLabel, closing: false, live: live, dismiss: dismiss))
        return id
    }

    func close(_ id: UUID, after delay: TimeInterval) {
        guard let index = entries.firstIndex(where: { $0.id == id }) else { return }
        entries[index].closing = true
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            self?.entries.removeAll { $0.id == id }
        }
    }

    func showTooltip(
        id: UUID,
        side: WerewolfOverlaySide,
        align: WerewolfOverlayAlign,
        content: @escaping () -> AnyView
    ) {
        tooltip = TooltipEntry(id: id, side: side, align: align, closing: false, content: content)
    }

    func hideTooltip(id: UUID, after delay: TimeInterval) {
        guard tooltip?.id == id else { return }
        tooltip?.closing = true
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            if self?.tooltip?.id == id && self?.tooltip?.closing == true {
                self?.tooltip = nil
            }
        }
    }
}

private struct WerewolfLayerCenterKey: EnvironmentKey {
    static let defaultValue: WerewolfLayerCenter? = nil
}

extension EnvironmentValues {
    var werewolfLayerCenter: WerewolfLayerCenter? {
        get { self[WerewolfLayerCenterKey.self] }
        set { self[WerewolfLayerCenterKey.self] = newValue }
    }
}

private struct WerewolfDialogScrollBehavior: ViewModifier {
    @ViewBuilder
    func body(content: Content) -> some View {
        if #available(iOS 16.4, *) {
            content.scrollBounceBehavior(.basedOnSize)
        } else {
            content
        }
    }
}

private struct WerewolfInLayerKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    public var werewolfInLayer: Bool {
        get { self[WerewolfInLayerKey.self] }
        set { self[WerewolfInLayerKey.self] = newValue }
    }
}

private struct WerewolfDialogLayer: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var appeared = false
    @ObservedObject private var live: WerewolfLiveContent
    let entry: WerewolfLayerCenter.Entry

    init(entry: WerewolfLayerCenter.Entry) {
        self.entry = entry
        _live = ObservedObject(wrappedValue: entry.live)
    }

    private var shown: Bool { appeared && !entry.closing }

    var body: some View {
        ZStack {
            theme.colorOverlayScrim
                .ignoresSafeArea()
                .modifier(WerewolfLayerAppearance(surface: .scrim, shown: shown))
                .contentShape(Rectangle())
                .onTapGesture { if entry.dismissOnScrim { entry.dismiss() } }
                .accessibilityHidden(!entry.dismissOnScrim)
                .accessibilityLabel(entry.dismissLabel)
                .accessibilityAddTraits(.isButton)
            GeometryReader { proxy in
                ScrollView(.vertical) {
                    live.view
                        .environment(\.werewolfInLayer, true)
                        .background(
                            Color.clear
                                .contentShape(Rectangle())
                                .onTapGesture {}
                                .accessibilityHidden(true)
                        )
                        .frame(maxWidth: theme.sizePanelLg)
                        .padding(theme.spacingLg)
                        .frame(width: proxy.size.width)
                        .frame(minHeight: proxy.size.height, alignment: .center)
                        .background(
                            Color.clear
                                .contentShape(Rectangle())
                                .onTapGesture { if entry.dismissOnScrim { entry.dismiss() } }
                                .accessibilityHidden(true)
                        )
                }
                .modifier(WerewolfDialogScrollBehavior())
                .modifier(WerewolfLayerAppearance(surface: .dialog, shown: shown))
                .accessibilityElement(children: .contain)
                .accessibilityLabel(live.title)
                .accessibilityAddTraits(.isModal)
                .accessibilityAction(.escape) { entry.dismiss() }
            }
        }
        .onAppear { appeared = true }
    }
}

private enum WerewolfTooltipTiming {
    static let hoverDelay: TimeInterval = 0.2
}

enum WerewolfAnchorPlacement {
    static func origin(
        anchor: CGRect,
        surface: CGSize,
        container: CGSize,
        safeInsets: EdgeInsets,
        side: WerewolfOverlaySide,
        align: WerewolfOverlayAlign,
        sideOffset: CGFloat,
        edgePadding: CGFloat,
        isRtl: Bool
    ) -> CGPoint {
        let minX = safeInsets.leading + edgePadding
        let maxX = max(minX, container.width - safeInsets.trailing - edgePadding - surface.width)
        let minY = safeInsets.top + edgePadding
        let maxY = max(minY, container.height - safeInsets.bottom - edgePadding - surface.height)

        let resolvedSide = flippedSide(
            side: side,
            anchor: anchor,
            surface: surface,
            minX: minX,
            maxX: maxX + surface.width,
            minY: minY,
            maxY: maxY + surface.height,
            sideOffset: sideOffset
        )

        var x: CGFloat
        var y: CGFloat
        switch resolvedSide {
        case .top:
            y = anchor.minY - sideOffset - surface.height
            x = alignedX(anchor: anchor, surface: surface, align: align, isRtl: isRtl)
        case .bottom:
            y = anchor.maxY + sideOffset
            x = alignedX(anchor: anchor, surface: surface, align: align, isRtl: isRtl)
        case .left:
            x = anchor.minX - sideOffset - surface.width
            y = alignedY(anchor: anchor, surface: surface, align: align)
        case .right:
            x = anchor.maxX + sideOffset
            y = alignedY(anchor: anchor, surface: surface, align: align)
        }
        x = min(max(x, minX), maxX)
        y = min(max(y, minY), maxY)
        return CGPoint(x: x, y: y)
    }

    private static func flippedSide(
        side: WerewolfOverlaySide,
        anchor: CGRect,
        surface: CGSize,
        minX: CGFloat,
        maxX: CGFloat,
        minY: CGFloat,
        maxY: CGFloat,
        sideOffset: CGFloat
    ) -> WerewolfOverlaySide {
        switch side {
        case .top:
            let topSpace = anchor.minY - sideOffset - minY
            let bottomSpace = maxY - (anchor.maxY + sideOffset)
            return topSpace < surface.height && bottomSpace > topSpace ? .bottom : .top
        case .bottom:
            let bottomSpace = maxY - (anchor.maxY + sideOffset)
            let topSpace = anchor.minY - sideOffset - minY
            return bottomSpace < surface.height && topSpace > bottomSpace ? .top : .bottom
        case .left:
            let leftSpace = anchor.minX - sideOffset - minX
            let rightSpace = maxX - (anchor.maxX + sideOffset)
            return leftSpace < surface.width && rightSpace > leftSpace ? .right : .left
        case .right:
            let rightSpace = maxX - (anchor.maxX + sideOffset)
            let leftSpace = anchor.minX - sideOffset - minX
            return rightSpace < surface.width && leftSpace > rightSpace ? .left : .right
        }
    }

    private static func alignedX(anchor: CGRect, surface: CGSize, align: WerewolfOverlayAlign, isRtl: Bool) -> CGFloat {
        switch align {
        case .start: return isRtl ? anchor.maxX - surface.width : anchor.minX
        case .center: return anchor.midX - surface.width / 2
        case .end: return isRtl ? anchor.minX : anchor.maxX - surface.width
        }
    }

    private static func alignedY(anchor: CGRect, surface: CGSize, align: WerewolfOverlayAlign) -> CGFloat {
        switch align {
        case .start: return anchor.minY
        case .center: return anchor.midY - surface.height / 2
        case .end: return anchor.maxY - surface.height
        }
    }
}

private struct WerewolfTooltipLayout: Layout {
    let anchor: CGRect
    let side: WerewolfOverlaySide
    let align: WerewolfOverlayAlign
    let sideOffset: CGFloat
    let edgePadding: CGFloat
    let maxWidth: CGFloat
    let isRtl: Bool

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let subview = subviews.first else { return }
        let clampedMaxWidth = min(maxWidth, max(0, bounds.width - edgePadding * 2))
        let subProposal = ProposedViewSize(width: clampedMaxWidth, height: nil)
        let surfaceSize = subview.sizeThatFits(subProposal)
        // `anchor` comes from proxy[anchor], which is already relative to this layout's origin.
        let origin = WerewolfAnchorPlacement.origin(
            anchor: anchor,
            surface: surfaceSize,
            container: bounds.size,
            safeInsets: EdgeInsets(),
            side: side,
            align: align,
            sideOffset: sideOffset,
            edgePadding: edgePadding,
            isRtl: isRtl
        )
        subview.place(
            at: CGPoint(x: bounds.minX + origin.x, y: bounds.minY + origin.y),
            anchor: .topLeading,
            proposal: subProposal
        )
    }
}

private struct WerewolfTooltipOverlay: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.layoutDirection) private var layoutDirection
    @State private var appeared = false
    let entry: WerewolfLayerCenter.TooltipEntry
    let anchor: CGRect

    private var shown: Bool { appeared && !entry.closing }

    var body: some View {
        WerewolfTooltipLayout(
            anchor: anchor,
            side: entry.side,
            align: entry.align,
            sideOffset: theme.spacingXs,
            edgePadding: theme.spacingSm,
            maxWidth: theme.sizePanelSm,
            isRtl: layoutDirection == .rightToLeft
        ) {
            entry.content()
                .modifier(WerewolfLayerAppearance(surface: .tooltip, shown: shown))
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .onAppear { appeared = true }
    }
}

public struct WerewolfLayerHost<Content: View>: View {
    @Environment(\.werewolfBottomInset) private var explicitInset
    @StateObject private var center = WerewolfLayerCenter()
    @StateObject private var toaster = WerewolfToaster()
    @State private var reportedInset: CGFloat = 0
    private let content: Content

    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    public var body: some View {
        let resolvedBottomInset = explicitInset > 0 ? explicitInset : reportedInset
        ZStack {
            content
                .environment(\.werewolfBottomInset, resolvedBottomInset)
                .accessibilityHidden(center.hasModal)
                .onPreferenceChange(WerewolfBottomInsetKey.self) { reportedInset = $0 }
            ForEach(center.entries) { entry in
                WerewolfDialogLayer(entry: entry)
                    .zIndex(Double(WerewolfLayerOrder.dialog))
            }
            WerewolfToastStack(toaster: toaster, bottomInset: resolvedBottomInset)
                .zIndex(Double(WerewolfLayerOrder.toast))
        }
        .overlayPreferenceValue(WerewolfTooltipAnchorKey.self) { anchors in
            GeometryReader { proxy in
                if let tip = center.tooltip, let anchor = anchors[tip.id] {
                    WerewolfTooltipOverlay(entry: tip, anchor: proxy[anchor])
                        .id(tip.id)
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
            .zIndex(Double(WerewolfLayerOrder.tooltip))
        }
        .environment(\.werewolfLayerCenter, center)
        .environment(\.werewolfToaster, toaster)
    }
}

private struct WerewolfPresentModifier<Surface: View>: ViewModifier {
    @Environment(\.werewolfStrings) private var strings
    let isPresented: Binding<Bool>
    let layer: WerewolfLayer
    let title: String
    let detent: WerewolfDetent
    let dismissOnScrim: Bool
    let swipeToDismiss: Bool
    let dismissLabel: String?
    let onDismiss: (() -> Void)?
    let surface: () -> Surface

    @ViewBuilder
    func body(content: Content) -> some View {
        switch layer {
        case .popover:
            content.modifier(WerewolfSystemPopover(isPresented: isPresented, modal: false, side: .bottom, align: .center, surface: surface))
        case .menu:
            content
        case .sheet:
            content.modifier(WerewolfSystemSheet(isPresented: isPresented, title: title, detent: detent, swipeToDismiss: swipeToDismiss, onDismiss: onDismiss, surface: surface))
        case .dialog:
            content.modifier(WerewolfRuntimeDialog(isPresented: isPresented, title: title, dismissOnScrim: dismissOnScrim, dismissLabel: dismissLabel ?? strings.close, onDismiss: onDismiss, surface: surface))
        }
    }
}

public struct WerewolfSheetHeightKey: PreferenceKey {
    public static let defaultValue: CGFloat = 0
    public static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        let next = nextValue()
        if next > 0 { value = next }
    }
}

private struct WerewolfSheetPartHeightKey: PreferenceKey {
    static let defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}

extension View {
    public func werewolfSheetHeight(_ height: CGFloat) -> some View {
        preference(key: WerewolfSheetHeightKey.self, value: height)
    }

    public func werewolfSheetMeasuredHeight(
        header: CGFloat,
        body: CGFloat,
        footer: CGFloat,
        hasFooter: Bool,
        gap: CGFloat,
        padding: CGFloat
    ) -> some View {
        let total: CGFloat
        if header > 0 {
            let gaps: CGFloat = hasFooter ? 2 : 1
            total = header + body + footer + gap * gaps + padding * 2
        } else {
            total = 0
        }
        return preference(key: WerewolfSheetHeightKey.self, value: total)
    }

    public func werewolfMeasureHeight(_ onChange: @escaping (CGFloat) -> Void) -> some View {
        background(
            GeometryReader { proxy in
                Color.clear.preference(key: WerewolfSheetPartHeightKey.self, value: proxy.size.height)
            }
        )
        .onPreferenceChange(WerewolfSheetPartHeightKey.self, perform: onChange)
    }
}

public struct WerewolfSheetCloseButton: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.werewolfIcons) private var werewolfIcons
    @Environment(\.werewolfStrings) private var strings
    private let action: () -> Void

    public init(action: @escaping () -> Void) {
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            werewolfIcons.x
                .resizable()
                .scaledToFit()
                .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                .foregroundStyle(t.colorIconSecondary)
                .werewolfHitArea()
        }
        .buttonStyle(.plain)
        .accessibilityLabel(strings.close)
    }
}

/// Optional decoration of the presented root and its scroll viewport. Scope to the presenter.
public struct WerewolfSheetStyle {
    public var surface: (AnyView) -> AnyView
    public var viewport: (AnyView) -> AnyView

    public init(surface: @escaping (AnyView) -> AnyView = { $0 }, viewport: @escaping (AnyView) -> AnyView = { $0 }) {
        self.surface = surface
        self.viewport = viewport
    }
}

private struct WerewolfSheetStyleKey: EnvironmentKey {
    static let defaultValue: WerewolfSheetStyle? = nil
}

public extension EnvironmentValues {
    var werewolfSheetStyle: WerewolfSheetStyle? {
        get { self[WerewolfSheetStyleKey.self] }
        set { self[WerewolfSheetStyleKey.self] = newValue }
    }
}

struct WerewolfSheetDecoration: ViewModifier {
    @Environment(\.werewolfSheetStyle) private var style
    let viewport: Bool

    @ViewBuilder func body(content: Content) -> some View {
        if let style {
            if viewport { style.viewport(AnyView(content)) }
            else { style.surface(AnyView(content)) }
        } else { content }
    }
}

private struct WerewolfSystemSheet<Surface: View>: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    @State private var measuredHeight: CGFloat = 0
    let isPresented: Binding<Bool>
    let title: String
    let detent: WerewolfDetent
    let swipeToDismiss: Bool
    let onDismiss: (() -> Void)?
    let surface: () -> Surface

    func body(content: Content) -> some View {
        content
            .sheet(
                isPresented: isPresented,
                onDismiss: {
                    measuredHeight = 0
                    onDismiss?()
                }
            ) {
                WerewolfLayerHost {
                    surface()
                        .accessibilityElement(children: .contain)
                        .accessibilityLabel(title)
                        .environment(\.werewolfInLayer, true)
                }
                .onPreferenceChange(WerewolfSheetHeightKey.self) { height in
                    if height > 0 { measuredHeight = height }
                }
                .modifier(
                    WerewolfSheetPresentation(
                        detent: detent,
                        measuredHeight: measuredHeight,
                        swipeToDismiss: swipeToDismiss,
                        background: theme.colorBackgroundRaised,
                        cornerRadius: theme.radiusShell
                    )
                )
                .modifier(WerewolfSheetDecoration(viewport: false))
            }
    }
}

private struct WerewolfSheetPresentation: ViewModifier {
    let detent: WerewolfDetent
    let measuredHeight: CGFloat
    let swipeToDismiss: Bool
    let background: Color
    let cornerRadius: CGFloat

    private static func containerHeight() -> CGFloat {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        let window = scenes.flatMap(\.windows).first { $0.isKeyWindow } ?? scenes.flatMap(\.windows).first
        if let window, window.safeAreaLayoutGuide.layoutFrame.height > 1 {
            return window.safeAreaLayoutGuide.layoutFrame.height
        }
        return UIScreen.main.bounds.height
    }

    /// Hug content up to the size cap; add `.large` only when content exceeds that resting height.
    private var detents: Set<PresentationDetent> {
        if detent == .full { return [.large] }
        let container = Self.containerHeight()
        let cap = container * detent.fraction
        guard measuredHeight > 0, cap > 1 else {
            return [.fraction(detent.fraction)]
        }
        let resting = min(measuredHeight, cap)
        if measuredHeight > cap + 1 {
            return [.height(resting), .large]
        }
        return [.height(resting)]
    }

    @ViewBuilder
    func body(content: Content) -> some View {
        let availableDetents = detents
        let showIndicator = availableDetents.count > 1 || swipeToDismiss
        let base = content
            .presentationDetents(availableDetents)
            .presentationDragIndicator(showIndicator ? .visible : .hidden)
            .interactiveDismissDisabled(!swipeToDismiss)
        if #available(iOS 16.4, *) {
            base
                .presentationBackground(background)
                .presentationCornerRadius(detent == .full ? nil : cornerRadius)
                .presentationContentInteraction(.resizes)
        } else {
            // iOS 16.0 to 16.3 have no presentationBackground: the themed color fills the sheet behind
            // the content instead of the system's own white or black. The corner radius stays the system's.
            base
                .background(background.ignoresSafeArea())
        }
    }
}

private struct WerewolfRuntimeDialog<Surface: View>: ViewModifier {
    @Environment(\.werewolfLayerCenter) private var center
    @Environment(\.werewolfTheme) private var theme
    @State private var entryID: UUID?
    @State private var live: WerewolfLiveContent?
    let isPresented: Binding<Bool>
    let title: String
    let dismissOnScrim: Bool
    let dismissLabel: String
    let onDismiss: (() -> Void)?
    let surface: () -> Surface

    func body(content: Content) -> some View {
        // Each body run hands the open dialog the content built from the newest state, so it never shows a stale copy.
        live?.feed(AnyView(surface()), title: title)
        return content
            .onAppear { sync() }
            .onChange(of: isPresented.wrappedValue) { _ in sync() }
            // A presenting view that leaves while its dialog is open takes the dialog and its scrim with it.
            .onDisappear {
                guard let id = entryID else { return }
                center?.close(id, after: 0)
                entryID = nil
                live = nil
            }
    }

    private func sync() {
        guard let center else { return }
        if isPresented.wrappedValue, entryID == nil {
            let current = WerewolfLiveContent(view: AnyView(surface()), title: title)
            live = current
            entryID = center.present(
                layer: .dialog,
                title: title,
                dismissOnScrim: dismissOnScrim,
                dismissLabel: dismissLabel,
                live: current,
                dismiss: {
                    isPresented.wrappedValue = false
                    onDismiss?()
                }
            )
        } else if !isPresented.wrappedValue, let id = entryID {
            center.close(id, after: WerewolfLayerMotion.exitDuration(.dialog, theme: theme))
            entryID = nil
            live = nil
        }
    }
}

private struct WerewolfSystemPopover<Surface: View>: ViewModifier {
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.werewolfTheme) private var theme
    let isPresented: Binding<Bool>
    let modal: Bool
    let side: WerewolfOverlaySide
    let align: WerewolfOverlayAlign
    let surface: () -> Surface

    func body(content: Content) -> some View {
        let _ = (modal, align)
        content.popover(
            isPresented: isPresented,
            attachmentAnchor: .rect(.bounds),
            arrowEdge: side.arrowEdge(layoutDirection: layoutDirection)
        ) {
            if #available(iOS 16.4, *) {
                surface()
                    .frame(idealWidth: theme.sizePanelPopover)
                    .presentationCompactAdaptation(.popover)
                    .presentationBackground(theme.colorBackgroundRaised)
            } else {
                surface()
                    .frame(idealWidth: theme.sizePanelPopover)
            }
        }
    }
}

extension View {
    public func werewolfPopover<Surface: View>(
        _ isPresented: Binding<Bool>,
        modal: Bool = false,
        side: WerewolfOverlaySide = .bottom,
        align: WerewolfOverlayAlign = .center,
        @ViewBuilder content: @escaping () -> Surface
    ) -> some View {
        modifier(WerewolfSystemPopover(
            isPresented: isPresented,
            modal: modal,
            side: side,
            align: align,
            surface: content
        ))
    }

    public func werewolfPresent<Surface: View>(
        _ isPresented: Binding<Bool>,
        layer: WerewolfLayer,
        title: String,
        detent: WerewolfDetent = .md,
        dismissOnScrim: Bool = true,
        swipeToDismiss: Bool = true,
        dismissLabel: String? = nil,
        onDismiss: (() -> Void)? = nil,
        @ViewBuilder content: @escaping () -> Surface
    ) -> some View {
        modifier(WerewolfPresentModifier(
            isPresented: isPresented,
            layer: layer,
            title: title,
            detent: detent,
            dismissOnScrim: dismissOnScrim,
            swipeToDismiss: swipeToDismiss,
            dismissLabel: dismissLabel,
            onDismiss: onDismiss,
            surface: content
        ))
    }

    public func werewolfTip<Bubble: View>(
        _ content: String,
        side: WerewolfOverlaySide = .top,
        align: WerewolfOverlayAlign = .center,
        disabled: Bool = false,
        isPresented: Binding<Bool>? = nil,
        @ViewBuilder bubble: @escaping () -> Bubble
    ) -> some View {
        modifier(WerewolfTipModifier(
            content: content,
            side: side,
            align: align,
            disabled: disabled,
            isPresented: isPresented,
            bubble: bubble
        ))
    }
}

private struct WerewolfTooltipAnchorKey: PreferenceKey {
    static let defaultValue: [UUID: Anchor<CGRect>] = [:]
    static func reduce(value: inout [UUID: Anchor<CGRect>], nextValue: () -> [UUID: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, next in next }
    }
}

private struct WerewolfTipModifier<Bubble: View>: ViewModifier {
    @Environment(\.werewolfLayerCenter) private var center
    @Environment(\.werewolfTheme) private var theme
    @State private var tipID = UUID()
    @State private var entryID: UUID?
    @State private var hoverTask: DispatchWorkItem?
    @State private var hovered = false
    let content: String
    let side: WerewolfOverlaySide
    let align: WerewolfOverlayAlign
    let disabled: Bool
    let isPresented: Binding<Bool>?
    let bubble: () -> Bubble

    private var effectiveOpen: Bool {
        if disabled { return false }
        return isPresented?.wrappedValue ?? hovered
    }

    func body(content view: Content) -> some View {
        let id = tipID
        view
            .accessibilityHint(disabled ? "" : content)
            .anchorPreference(key: WerewolfTooltipAnchorKey.self, value: .bounds) { [id: $0] }
            .onHover { entering in
                hoverTask?.cancel()
                hoverTask = nil
                if disabled {
                    setOpen(false)
                    return
                }
                if entering {
                    let task = DispatchWorkItem { setOpen(true) }
                    hoverTask = task
                    DispatchQueue.main.asyncAfter(deadline: .now() + WerewolfTooltipTiming.hoverDelay, execute: task)
                } else {
                    setOpen(false)
                }
            }
            .onChange(of: effectiveOpen) { _ in sync() }
            .onChange(of: disabled) { value in
                if value {
                    hoverTask?.cancel()
                    hoverTask = nil
                    setOpen(false)
                }
            }
            .onAppear { sync() }
            .onDisappear {
                hoverTask?.cancel()
                hoverTask = nil
                hide()
            }
    }

    private func setOpen(_ open: Bool) {
        if let isPresented {
            isPresented.wrappedValue = open
        } else {
            hovered = open
        }
    }

    private func sync() {
        guard let center else { return }
        if effectiveOpen {
            entryID = tipID
            center.showTooltip(id: tipID, side: side, align: align) {
                AnyView(bubble())
            }
        } else {
            hide()
        }
    }

    private func hide() {
        guard let center, let id = entryID else { return }
        center.hideTooltip(id: id, after: WerewolfLayerMotion.exitDuration(.tooltip, theme: theme))
        entryID = nil
    }
}

public struct WerewolfTooltipLabel: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfFonts) private var fonts
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    private let text: String
    private let fontFamily: String
    private let fontSize: CGFloat

    public init(_ text: String, fontFamily: String, fontSize: CGFloat) {
        self.text = text
        self.fontFamily = fontFamily
        self.fontSize = fontSize
    }

    public var body: some View {
        let role: WerewolfFontRole = fontFamily == theme.fontFamilyMono ? .mono : .sans
        Text(text)
            .font(fonts.font(role, size: fontSize, weight: WerewolfFonts.weight(forToken: theme.fontWeightRegular), theme: theme, dynamicTypeSize: dynamicTypeSize))
    }
}

public struct WerewolfMenuItem: Identifiable {
    public let id: String
    public let label: String
    public let destructive: Bool
    public let disabled: Bool
    public let leadingIcon: AnyView?
    public let action: () -> Void

    public init(
        id: String,
        label: String,
        destructive: Bool = false,
        disabled: Bool = false,
        action: @escaping () -> Void
    ) {
        self.id = id
        self.label = label
        self.destructive = destructive
        self.disabled = disabled
        self.leadingIcon = nil
        self.action = action
    }

    public init<Icon: View>(
        id: String,
        label: String,
        destructive: Bool = false,
        disabled: Bool = false,
        @ViewBuilder leadingIcon: () -> Icon,
        action: @escaping () -> Void
    ) {
        self.id = id
        self.label = label
        self.destructive = destructive
        self.disabled = disabled
        self.leadingIcon = AnyView(leadingIcon())
        self.action = action
    }
}

public struct WerewolfMenuSection: Identifiable {
    public let id: String
    public let title: String?
    public let items: [WerewolfMenuItem]

    public init(title: String? = nil, items: [WerewolfMenuItem]) {
        self.id = title ?? items.map(\.id).joined(separator: "|")
        self.title = title
        self.items = items
    }
}

public struct WerewolfMenuTrigger<TriggerContent: View>: View {
    private let sections: [WerewolfMenuSection]
    private let isPresented: Binding<Bool>?
    private let side: WerewolfOverlaySide
    private let align: WerewolfOverlayAlign
    private let trigger: TriggerContent

    public init(
        sections: [WerewolfMenuSection],
        isPresented: Binding<Bool>? = nil,
        side: WerewolfOverlaySide = .bottom,
        align: WerewolfOverlayAlign = .start,
        @ViewBuilder trigger: () -> TriggerContent
    ) {
        self.sections = sections
        self.isPresented = isPresented
        self.side = side
        self.align = align
        self.trigger = trigger()
    }

    public var body: some View {
        Menu {
            WerewolfMenuItemsView(sections: sections)
        } label: {
            trigger
        }
    }
}

public struct WerewolfMenuItemsView: View {
    private let sections: [WerewolfMenuSection]

    public init(sections: [WerewolfMenuSection]) {
        self.sections = sections
    }

    public var body: some View {
        ForEach(Array(sections.enumerated()), id: \.offset) { _, section in
            if let title = section.title, !title.isEmpty {
                Section(title) {
                    menuItems(section.items)
                }
            } else {
                Section {
                    menuItems(section.items)
                }
            }
        }
    }

    @ViewBuilder
    private func menuItems(_ items: [WerewolfMenuItem]) -> some View {
        ForEach(items) { item in
            Button(role: item.destructive ? .destructive : nil, action: item.action) {
                if let icon = item.leadingIcon {
                    Label { Text(item.label) } icon: { icon }
                } else {
                    Text(item.label)
                }
            }
            .disabled(item.disabled)
        }
    }
}

private struct WerewolfMenuAccessibilityActions: ViewModifier {
    let sections: [WerewolfMenuSection]
    let disabled: Bool

    func body(content: Content) -> some View {
        if disabled {
            return AnyView(content)
        }
        let enabledItems = sections.flatMap(\.items).filter { !$0.disabled }
        return enabledItems.reduce(AnyView(content)) { view, item in
            AnyView(view.accessibilityAction(named: Text(item.label)) { item.action() })
        }
    }
}

private struct WerewolfContextMenuModifier: ViewModifier {
    let sections: [WerewolfMenuSection]
    let disabled: Bool
    let onOpenChange: ((Bool) -> Void)?

    @ViewBuilder
    func body(content: Content) -> some View {
        let accessible = content.modifier(WerewolfMenuAccessibilityActions(sections: sections, disabled: disabled))
        if disabled {
            accessible
        } else {
            accessible.contextMenu {
                // The system menu has no open callback; its items appear when it opens and go when it closes.
                WerewolfMenuItemsView(sections: sections)
                    .onAppear { onOpenChange?(true) }
                    .onDisappear { onOpenChange?(false) }
            }
        }
    }
}

extension View {
    public func werewolfContextMenu(sections: [WerewolfMenuSection], disabled: Bool = false, onOpenChange: ((Bool) -> Void)? = nil) -> some View {
        modifier(WerewolfContextMenuModifier(sections: sections, disabled: disabled, onOpenChange: onOpenChange))
    }
}
