// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI
import UIKit

public enum WerewolfToastKind {
    case neutral, success, danger, warning, info
}

public struct WerewolfToastItem: Identifiable {
    public let id: String
    public var title: String
    public var description: String?
    public var variant: WerewolfToastKind
    public var actionLabel: String?
    public var action: (() -> Void)?
    public var dismissible: Bool
    public var duration: TimeInterval
    var closing = false

    public init(
        id: String,
        title: String,
        description: String? = nil,
        variant: WerewolfToastKind = .neutral,
        actionLabel: String? = nil,
        action: (() -> Void)? = nil,
        dismissible: Bool = true,
        duration: TimeInterval
    ) {
        self.id = id
        self.title = title
        self.description = description
        self.variant = variant
        self.actionLabel = actionLabel
        self.action = action
        self.dismissible = dismissible
        self.duration = duration
    }
}

public final class WerewolfToaster: ObservableObject {
    public static let stackScale: CGFloat = 0.05
    static let actionDurationFactor: Double = 2

    @Published public private(set) var items: [WerewolfToastItem] = []
    public var maxVisible: Int
    public let defaultDuration: TimeInterval
    public var surface: ((WerewolfToastItem, @escaping () -> Void) -> AnyView)?
    var exitDelay: TimeInterval = 0

    private var waiting: [WerewolfToastItem] = []
    private var timers: [String: DispatchWorkItem] = [:]
    private var remaining: [String: TimeInterval] = [:]
    private var startedAt: [String: Date] = [:]
    private var paused = false

    public init(maxVisible: Int = 3, defaultDuration: TimeInterval = 4) {
        self.maxVisible = maxVisible
        self.defaultDuration = defaultDuration
    }

    @discardableResult
    public func show(
        id: String = UUID().uuidString,
        title: String,
        description: String? = nil,
        variant: WerewolfToastKind = .neutral,
        actionLabel: String? = nil,
        action: (() -> Void)? = nil,
        dismissible: Bool = true,
        duration: TimeInterval? = nil
    ) -> String {
        let base = duration ?? (actionLabel == nil ? defaultDuration : defaultDuration * WerewolfToaster.actionDurationFactor)
        let item = WerewolfToastItem(id: id, title: title, description: description, variant: variant, actionLabel: actionLabel, action: action, dismissible: dismissible, duration: base)
        if let index = items.firstIndex(where: { $0.id == id }) {
            items[index] = item
            schedule(item)
        } else if let index = waiting.firstIndex(where: { $0.id == id }) {
            waiting[index] = item
        } else {
            waiting.append(item)
            fill()
        }
        announce(item)
        return id
    }

    public func dismiss(_ id: String) {
        waiting.removeAll { $0.id == id }
        cancel(id)
        guard let index = items.firstIndex(where: { $0.id == id }) else { return }
        items[index].closing = true
        DispatchQueue.main.asyncAfter(deadline: .now() + exitDelay) { [weak self] in
            self?.items.removeAll { $0.id == id }
            self?.fill()
        }
    }

    func pause() {
        paused = true
        for (id, began) in startedAt {
            remaining[id] = max(0, (remaining[id] ?? 0) - Date().timeIntervalSince(began))
            timers[id]?.cancel()
        }
        timers.removeAll()
        startedAt.removeAll()
    }

    func resume() {
        paused = false
        for item in items where !item.closing && item.duration > 0 {
            start(item.id, after: remaining[item.id] ?? item.duration)
        }
    }

    private func fill() {
        while items.filter({ !$0.closing }).count < maxVisible, !waiting.isEmpty {
            let item = waiting.removeFirst()
            items.append(item)
            schedule(item)
        }
    }

    private func schedule(_ item: WerewolfToastItem) {
        cancel(item.id)
        remaining[item.id] = item.duration
        guard item.duration > 0, !paused else { return }
        start(item.id, after: item.duration)
    }

    private func start(_ id: String, after seconds: TimeInterval) {
        let work = DispatchWorkItem { [weak self] in self?.dismiss(id) }
        timers[id] = work
        startedAt[id] = Date()
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: work)
    }

    private func cancel(_ id: String) {
        timers[id]?.cancel()
        timers[id] = nil
        startedAt[id] = nil
        remaining[id] = nil
    }

    private func announce(_ item: WerewolfToastItem) {
        let text = [item.title, item.description].compactMap { $0 }.joined(separator: ". ")
        UIAccessibility.post(notification: .announcement, argument: text)
    }
}

private struct WerewolfToasterKey: EnvironmentKey {
    static let defaultValue = WerewolfToaster()
}

extension EnvironmentValues {
    public var werewolfToaster: WerewolfToaster {
        get { self[WerewolfToasterKey.self] }
        set { self[WerewolfToasterKey.self] = newValue }
    }
}

struct WerewolfToastStack: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.scenePhase) private var scenePhase
    private let motion = WerewolfMotion()
    @ObservedObject var toaster: WerewolfToaster
    let bottomInset: CGFloat
    @State private var touching = false

    var body: some View {
        let count = toaster.items.count
        ZStack(alignment: .bottom) {
            ForEach(Array(toaster.items.enumerated()), id: \.element.id) { index, item in
                WerewolfToastCard(item: item, surface: toaster.surface, depth: count - 1 - index, touching: $touching) { toaster.dismiss(item.id) }
                    .zIndex(Double(index))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
        .padding(.bottom, theme.spacingLg + bottomInset)
        .animation(motion.animation(theme.easeStandard, duration: theme.durationMedium), value: bottomInset)
        .onAppear { toaster.exitDelay = WerewolfLayerMotion.exitDuration(.toast, theme: theme) }
        .onChange(of: scenePhase) { phase in
            if phase == .active && !touching { toaster.resume() } else { toaster.pause() }
        }
        .onChange(of: touching) { isTouching in
            if isTouching { toaster.pause() } else if scenePhase == .active { toaster.resume() }
        }
    }
}

private struct WerewolfToastCard: View {
    @Environment(\.werewolfTheme) private var theme
    @Environment(\.werewolfIcons) private var icons
    @Environment(\.werewolfStrings) private var strings
    @State private var appeared = false
    @State private var drag: CGFloat = 0
    @GestureState private var isDragging = false
    let item: WerewolfToastItem
    let surface: ((WerewolfToastItem, @escaping () -> Void) -> AnyView)?
    let depth: Int
    @Binding var touching: Bool
    let dismiss: () -> Void

    private var shown: Bool { appeared && !item.closing }

    @ViewBuilder private var card: some View {
        if let surface {
            surface(item, dismiss)
        } else {
            builtIn
        }
    }

    private var statusIcon: (image: Image, color: Color)? {
        switch item.variant {
        case .neutral: return nil
        case .success: return (icons.circleCheck, theme.colorTextSuccess)
        case .danger: return (icons.alertCircle, theme.colorTextDanger)
        case .warning: return (icons.alertTriangle, theme.colorTextWarning)
        case .info: return (icons.infoCircle, theme.colorTextInfo)
        }
    }

    private var builtIn: some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: theme.radiusContainer, theme: theme)
        let rowAlignment: VerticalAlignment = item.description == nil ? .center : .top
        return HStack(alignment: rowAlignment, spacing: theme.spacingMd) {
            if let statusIcon {
                statusIcon.image
                    .resizable()
                    .scaledToFit()
                    .frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
                    .foregroundStyle(statusIcon.color)
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: theme.spacingXs) {
                Text(item.title)
                    .werewolfFont(.sans, size: theme.fontSizeSm, weight: .medium)
                    .foregroundStyle(theme.colorTextPrimary)
                if let description = item.description {
                    Text(description)
                        .werewolfFont(.sans, size: theme.fontSizeSm, weight: .regular)
                        .foregroundStyle(theme.colorTextSecondary)
                }
                if let label = item.actionLabel, let action = item.action {
                    let actionShape = WerewolfRoundedRectangle(cornerRadius: theme.radiusElement, theme: theme)
                    Button {
                        action()
                        dismiss()
                    } label: {
                        Text(label)
                            .werewolfFont(.sans, size: theme.fontSizeSm, weight: .medium)
                            .foregroundStyle(theme.colorTextPrimary)
                            .padding(.horizontal, theme.spacingMd)
                            .padding(.vertical, theme.spacing2xs)
                            .frame(minHeight: theme.sizeElementSm)
                            .werewolfInsetShadow(theme.shadowSeat, in: actionShape, edge: theme.borderWidth)
                            .werewolfSeatBackground(actionShape, color: theme.colorBackgroundSeatTop, seated: true, theme: theme)
                            .modifier(WerewolfToastOuterShadow(layers: theme.shadowSeat))
                    }
                    .buttonStyle(.plain)
                    .werewolfHitArea()
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if item.dismissible {
                Button(action: dismiss) {
                    icons.x
                        .resizable()
                        .scaledToFit()
                        .frame(width: theme.sizeIconMd, height: theme.sizeIconMd)
                        .foregroundStyle(theme.colorIconSecondary)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(strings.dismiss)
                .werewolfHitArea()
                .padding(.vertical, -max(0, theme.sizeTargetMin - theme.sizeIconMd) / 2)
                .padding(.horizontal, -max(0, theme.sizeTargetMin - theme.sizeIconMd) / 2)
            }
        }
        .padding(.horizontal, theme.spacingLg)
        .padding(.vertical, theme.spacingMd)
        .frame(maxWidth: .infinity, alignment: .leading)
        .werewolfInsetShadow(theme.shadowMed, in: shape, edge: theme.borderWidth)
        .background(shape.fill(theme.colorBackgroundRaised))
        .overlay(shape.strokeBorder(theme.colorBorder, lineWidth: theme.borderWidth))
        .modifier(WerewolfToastOuterShadow(layers: theme.shadowMed))
    }

    var body: some View {
        card
        .frame(maxWidth: theme.sizePanelMd)
        .padding(.horizontal, theme.spacingLg)
        .scaleEffect(1 - CGFloat(depth) * WerewolfToaster.stackScale)
        .offset(y: drag - CGFloat(depth) * theme.spacingSm)
        .modifier(WerewolfLayerAppearance(surface: .toast, shown: shown))
        .gesture(
            DragGesture()
                .updating($isDragging) { _, state, _ in state = true }
                .onChanged { value in
                    drag = max(0, value.translation.height)
                }
                .onEnded { value in
                    if value.translation.height > theme.sizeTargetMin { dismiss() } else { drag = 0 }
                }
        )
        .onChange(of: isDragging) { active in
            touching = active
            if !active && !item.closing { drag = 0 }
        }
        .accessibilityElement(children: .contain)
        .accessibilityAction(.escape) { dismiss() }
        .onAppear { appeared = true }
    }
}

private struct WerewolfToastOuterShadow: ViewModifier {
    let layers: [WerewolfShadowLayer]

    func body(content: Content) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(content) }
        return outer.reduce(AnyView(content.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}
