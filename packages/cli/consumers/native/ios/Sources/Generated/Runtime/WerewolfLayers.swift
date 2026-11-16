// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfLayer {
    case sheet
    case dialog
}

public enum WerewolfLayerOrder {
    public static let sheet = 0
    public static let dialog = 1
    public static let toast = 2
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
        case scrim, sheet, dialog, toast
    }

    static let dialogScale: CGFloat = 0.95

    public static func enterDuration(_ surface: Surface, theme: WerewolfTokens) -> TimeInterval {
        switch surface {
        case .scrim, .sheet, .dialog: return theme.durationSlow
        case .toast: return theme.durationMedium
        }
    }

    public static func exitDuration(_ surface: Surface, theme: WerewolfTokens) -> TimeInterval {
        switch surface {
        case .scrim, .dialog: return theme.durationFast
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

final class WerewolfLayerCenter: ObservableObject {
    struct Entry: Identifiable {
        let id: UUID
        let layer: WerewolfLayer
        var title: String
        var dismissOnScrim: Bool
        var dismissLabel: String
        var closing: Bool
        var content: () -> AnyView
        var dismiss: () -> Void
    }

    @Published private(set) var entries: [Entry] = []

    var hasModal: Bool { entries.contains { !$0.closing } }

    func present(
        layer: WerewolfLayer,
        title: String,
        dismissOnScrim: Bool,
        dismissLabel: String,
        content: @escaping () -> AnyView,
        dismiss: @escaping () -> Void
    ) -> UUID {
        let id = UUID()
        entries.append(Entry(id: id, layer: layer, title: title, dismissOnScrim: dismissOnScrim, dismissLabel: dismissLabel, closing: false, content: content, dismiss: dismiss))
        return id
    }

    func close(_ id: UUID, after delay: TimeInterval) {
        guard let index = entries.firstIndex(where: { $0.id == id }) else { return }
        entries[index].closing = true
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            self?.entries.removeAll { $0.id == id }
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

private struct WerewolfDialogLayer: View {
    @Environment(\.werewolfTheme) private var theme
    @State private var appeared = false
    let entry: WerewolfLayerCenter.Entry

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
            entry.content()
                .frame(maxWidth: theme.sizePanelLg)
                .padding(.horizontal, theme.spacingLg)
                .modifier(WerewolfLayerAppearance(surface: .dialog, shown: shown))
                .accessibilityElement(children: .contain)
                .accessibilityLabel(entry.title)
                .accessibilityAddTraits(.isModal)
                .accessibilityAction(.escape) { entry.dismiss() }
        }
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
        ZStack {
            content
                .accessibilityHidden(center.hasModal)
                .onPreferenceChange(WerewolfBottomInsetKey.self) { reportedInset = $0 }
            ForEach(center.entries) { entry in
                WerewolfDialogLayer(entry: entry)
                    .zIndex(Double(WerewolfLayerOrder.dialog))
            }
            WerewolfToastStack(toaster: toaster, bottomInset: explicitInset > 0 ? explicitInset : reportedInset)
                .zIndex(Double(WerewolfLayerOrder.toast))
        }
        .environment(\.werewolfLayerCenter, center)
        .environment(\.werewolfToaster, toaster)
    }
}

private struct WerewolfPresentModifier<Surface: View>: ViewModifier {
    let isPresented: Binding<Bool>
    let layer: WerewolfLayer
    let title: String
    let detent: WerewolfDetent
    let dismissOnScrim: Bool
    let swipeToDismiss: Bool
    let dismissLabel: String
    let onDismiss: (() -> Void)?
    let surface: () -> Surface

    @ViewBuilder
    func body(content: Content) -> some View {
        switch layer {
        case .sheet:
            content.modifier(WerewolfSystemSheet(isPresented: isPresented, title: title, detent: detent, swipeToDismiss: swipeToDismiss, onDismiss: onDismiss, surface: surface))
        case .dialog:
            content.modifier(WerewolfRuntimeDialog(isPresented: isPresented, title: title, dismissOnScrim: dismissOnScrim, dismissLabel: dismissLabel, onDismiss: onDismiss, surface: surface))
        }
    }
}

private struct WerewolfSystemSheet<Surface: View>: ViewModifier {
    @Environment(\.werewolfTheme) private var theme
    @State private var container: CGSize = .zero
    @State private var contentSize: CGSize = .zero
    let isPresented: Binding<Bool>
    let title: String
    let detent: WerewolfDetent
    let swipeToDismiss: Bool
    let onDismiss: (() -> Void)?
    let surface: () -> Surface

    func body(content: Content) -> some View {
        content
            .werewolfMeasure($container)
            .sheet(isPresented: isPresented, onDismiss: onDismiss) {
                let height = detent.height(content: contentSize.height, container: container.height)
                WerewolfLayerHost {
                    ScrollView(.vertical) {
                        surface().werewolfMeasure($contentSize)
                    }
                    .accessibilityLabel(title)
                }
                .modifier(WerewolfSheetPresentation(detent: detent, height: height, swipeToDismiss: swipeToDismiss, background: theme.colorBackgroundRaised, cornerRadius: theme.radiusPage))
            }
    }
}

private struct WerewolfSheetPresentation: ViewModifier {
    let detent: WerewolfDetent
    let height: CGFloat
    let swipeToDismiss: Bool
    let background: Color
    let cornerRadius: CGFloat

    private var detents: Set<PresentationDetent> {
        if detent == .full { return [.large] }
        return height > 0 ? [.height(height)] : [.medium]
    }

    @ViewBuilder
    func body(content: Content) -> some View {
        let base = content
            .presentationDetents(detents)
            .presentationDragIndicator(.hidden)
            .interactiveDismissDisabled(!swipeToDismiss)
        if #available(iOS 16.4, *) {
            base
                .presentationBackground(background)
                .presentationCornerRadius(detent == .full ? 0 : cornerRadius)
        } else {
            base
        }
    }
}

private struct WerewolfRuntimeDialog<Surface: View>: ViewModifier {
    @Environment(\.werewolfLayerCenter) private var center
    @Environment(\.werewolfTheme) private var theme
    @State private var entryID: UUID?
    let isPresented: Binding<Bool>
    let title: String
    let dismissOnScrim: Bool
    let dismissLabel: String
    let onDismiss: (() -> Void)?
    let surface: () -> Surface

    func body(content: Content) -> some View {
        content
            .onAppear { sync() }
            .onChange(of: isPresented.wrappedValue) { _ in sync() }
    }

    private func sync() {
        guard let center else { return }
        if isPresented.wrappedValue, entryID == nil {
            entryID = center.present(
                layer: .dialog,
                title: title,
                dismissOnScrim: dismissOnScrim,
                dismissLabel: dismissLabel,
                content: { AnyView(surface()) },
                dismiss: {
                    isPresented.wrappedValue = false
                    onDismiss?()
                }
            )
        } else if !isPresented.wrappedValue, let id = entryID {
            center.close(id, after: WerewolfLayerMotion.exitDuration(.dialog, theme: theme))
            entryID = nil
        }
    }
}

extension View {
    public func werewolfPresent<Surface: View>(
        _ isPresented: Binding<Bool>,
        layer: WerewolfLayer,
        title: String,
        detent: WerewolfDetent = .md,
        dismissOnScrim: Bool = true,
        swipeToDismiss: Bool = true,
        dismissLabel: String = "Close",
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
}
