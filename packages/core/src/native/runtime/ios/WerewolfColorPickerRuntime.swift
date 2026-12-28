// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

struct WerewolfHsv: Equatable {
    var h: Double
    var s: Double
    var v: Double
}

enum WerewolfColorMath {
    static func normalizeHex(_ input: String?) -> String? {
        let trimmed = (input ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        let raw = trimmed.hasPrefix("#") ? String(trimmed.dropFirst()) : trimmed
        guard raw.count == 3 || raw.count == 6 else { return nil }
        for scalar in raw.unicodeScalars {
            let valid = (scalar.value >= 48 && scalar.value <= 57)
                || (scalar.value >= 65 && scalar.value <= 70)
                || (scalar.value >= 97 && scalar.value <= 102)
            if !valid { return nil }
        }
        let expanded = raw.count == 3 ? raw.map { "\($0)\($0)" }.joined() : raw
        return "#\(expanded.lowercased())"
    }

    private static func parseHex(_ hex: String) -> Int? {
        var result = 0
        for scalar in hex.unicodeScalars {
            let digit: Int
            if scalar.value >= 48 && scalar.value <= 57 { digit = Int(scalar.value - 48) }
            else if scalar.value >= 65 && scalar.value <= 70 { digit = Int(scalar.value - 55) }
            else if scalar.value >= 97 && scalar.value <= 102 { digit = Int(scalar.value - 87) }
            else { return nil }
            result = (result << 4) | digit
        }
        return result
    }

    static func hexToHsv(_ hex: String, fallbackHue: Double = 0) -> WerewolfHsv {
        guard let normalized = normalizeHex(hex),
              let n = parseHex(String(normalized.dropFirst())) else {
            return WerewolfHsv(h: fallbackHue, s: 0, v: 0)
        }
        let r = Double((n >> 16) & 255) / 255.0
        let g = Double((n >> 8) & 255) / 255.0
        let b = Double(n & 255) / 255.0
        let maxC = max(r, max(g, b))
        let minC = min(r, min(g, b))
        let d = maxC - minC
        var h: Double = 0
        if d != 0 {
            if maxC == r { h = ((g - b) / d).truncatingRemainder(dividingBy: 6) }
            else if maxC == g { h = (b - r) / d + 2 }
            else { h = (r - g) / d + 4 }
            h = (h * 60 + 360).truncatingRemainder(dividingBy: 360)
        }
        let s = maxC == 0 ? 0 : (d / maxC) * 100
        let v = maxC * 100
        return WerewolfHsv(h: (s == 0 || v == 0) ? fallbackHue : h, s: s, v: v)
    }

    static func hsvToHex(_ hsv: WerewolfHsv) -> String {
        let s = min(max(hsv.s, 0), 100) / 100.0
        let v = min(max(hsv.v, 0), 100) / 100.0
        let h = min(max(hsv.h, 0), 359)
        func f(_ n: Double) -> Int {
            let k = (n + h / 60.0).truncatingRemainder(dividingBy: 6)
            let channel = v - v * s * max(0, min(k, min(4 - k, 1)))
            return Int((min(max(channel * 255.0, 0), 255)).rounded())
        }
        return String(format: "#%02x%02x%02x", f(5), f(3), f(1))
    }

    static func color(fromHex hex: String) -> Color {
        guard let normalized = normalizeHex(hex),
              let n = parseHex(String(normalized.dropFirst())) else {
            return .clear
        }
        return Color(
            red: Double((n >> 16) & 255) / 255.0,
            green: Double((n >> 8) & 255) / 255.0,
            blue: Double(n & 255) / 255.0
        )
    }
}

private extension View {
    func werewolfColorShadow(_ layers: [WerewolfShadowLayer]) -> some View {
        let outer = layers.filter { !$0.inset }
        guard !outer.isEmpty else { return AnyView(self) }
        return outer.reduce(AnyView(self.compositingGroup())) { view, layer in
            AnyView(view.shadow(color: layer.color, radius: layer.blur / 2, x: layer.x, y: layer.y))
        }
    }
}

enum WerewolfColorPickerMode {
    case input
    case swatch
    case inline
}

enum WerewolfColorPickerSizeStep {
    case sm
    case md
    case lg
    case xl
}

struct WerewolfColorPickerControl: View {
    @Environment(\.werewolfTheme) private var t
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var direction

    let label: String
    let value: String?
    let defaultValue: String
    let onValueChange: ((String) -> Void)?
    let onValueCommit: ((String) -> Void)?
    let open: Bool?
    let defaultOpen: Bool
    let onOpenChange: ((Bool) -> Void)?
    let mode: WerewolfColorPickerMode
    let size: WerewolfColorPickerSizeStep
    let triggerLabel: String?
    let swatches: [String]
    let showHexField: Bool
    let areaLabel: String
    let hueLabel: String
    let hexLabel: String
    let hexPlaceholder: String?
    let hexError: String?
    let title: String?
    let disabled: Bool
    let invalid: Bool

    @State private var internalHex: String
    @State private var internalOpen: Bool
    @State private var hsv: WerewolfHsv
    @State private var hexDraft: String
    @State private var hexInvalid = false
    @State private var draggingArea = false
    @State private var draggingHue = false
    @State private var triggerHovered = false
    @FocusState private var triggerFocused: Bool

    init(
        label: String,
        value: String?,
        defaultValue: String,
        onValueChange: ((String) -> Void)?,
        onValueCommit: ((String) -> Void)?,
        open: Bool?,
        defaultOpen: Bool,
        onOpenChange: ((Bool) -> Void)?,
        mode: WerewolfColorPickerMode,
        size: WerewolfColorPickerSizeStep,
        triggerLabel: String?,
        swatches: [String],
        showHexField: Bool,
        areaLabel: String,
        hueLabel: String,
        hexLabel: String,
        hexPlaceholder: String?,
        hexError: String?,
        title: String?,
        disabled: Bool,
        invalid: Bool
    ) {
        self.label = label
        self.value = value
        self.defaultValue = defaultValue
        self.onValueChange = onValueChange
        self.onValueCommit = onValueCommit
        self.open = open
        self.defaultOpen = defaultOpen
        self.onOpenChange = onOpenChange
        self.mode = mode
        self.size = size
        self.triggerLabel = triggerLabel
        self.swatches = swatches
        self.showHexField = showHexField
        self.areaLabel = areaLabel
        self.hueLabel = hueLabel
        self.hexLabel = hexLabel
        self.hexPlaceholder = hexPlaceholder
        self.hexError = hexError
        self.title = title
        self.disabled = disabled
        self.invalid = invalid
        let initial = WerewolfColorMath.normalizeHex(value) ?? WerewolfColorMath.normalizeHex(defaultValue) ?? WerewolfColorMath.hsvToHex(WerewolfHsv(h: 0, s: 0, v: 7))
        _internalHex = State(initialValue: initial)
        _internalOpen = State(initialValue: defaultOpen)
        _hsv = State(initialValue: WerewolfColorMath.hexToHsv(initial))
        _hexDraft = State(initialValue: initial)
    }

    private var effectiveDisabled: Bool { disabled || !isEnabled }
    private var currentHex: String { WerewolfColorMath.normalizeHex(value) ?? internalHex }
    private var isOpen: Bool { open ?? internalOpen }

    private var triggerHeight: CGFloat {
        switch size {
        case .sm: return t.sizeElementSm
        case .md: return t.sizeElementMd
        case .lg: return t.sizeElementLg
        case .xl: return t.sizeElementXl
        }
    }

    private var swatchSize: CGFloat {
        size == .xl ? t.sizeIconLg : t.sizeIconMd
    }

    var body: some View {
        Group {
            if mode == .inline {
                panel
                    .opacity(effectiveDisabled ? t.opacityDisabled : 1)
                    .allowsHitTesting(!effectiveDisabled)
            } else {
                trigger
                    .sheet(isPresented: Binding(
                        get: { isOpen },
                        set: { next in
                            if open == nil { internalOpen = next }
                            onOpenChange?(next)
                        }
                    )) {
                        VStack(alignment: .leading, spacing: t.spacingMd) {
                            if let title, !title.isEmpty {
                                Text(title)
                                    .werewolfFont(.sans, size: t.fontSizeMd, weight: WerewolfFonts.weight(forToken: t.fontWeightSemibold))
                                    .foregroundStyle(t.colorTextPrimary)
                            }
                            panel
                        }
                        .padding(t.spacingLg)
                        .opacity(effectiveDisabled ? t.opacityDisabled : 1)
                        .allowsHitTesting(!effectiveDisabled)
                    }
            }
        }
        .onChange(of: value) { next in
            guard let normalized = WerewolfColorMath.normalizeHex(next) else { return }
            if normalized != WerewolfColorMath.hsvToHex(hsv) {
                hsv = WerewolfColorMath.hexToHsv(normalized, fallbackHue: hsv.h)
            }
            hexDraft = normalized
            hexInvalid = false
        }
    }

    private var trigger: some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusElement, theme: t)
        return Button {
            guard !effectiveDisabled else { return }
            let next = !isOpen
            if open == nil { internalOpen = next }
            onOpenChange?(next)
        } label: {
            HStack(spacing: t.spacingSm) {
                WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t)
                    .fill(WerewolfColorMath.color(fromHex: currentHex))
                    .overlay(
                        WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t)
                            .strokeBorder(effectiveDisabled ? t.colorBorder : t.colorBorderStrong, lineWidth: t.borderWidth)
                    )
                    .frame(width: swatchSize, height: swatchSize)
                    .opacity(effectiveDisabled ? t.opacityDisabled : 1)
                if mode == .input {
                    Text(triggerLabel ?? currentHex)
                        .werewolfFont(triggerLabel != nil ? .sans : .mono, size: t.fontSizeInput, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                        .foregroundStyle(effectiveDisabled ? t.colorTextDisabled : t.colorTextPrimary)
                }
            }
            .padding(.horizontal, mode == .swatch ? t.spacingSm : t.spacingMd)
            .frame(minWidth: mode == .swatch ? triggerHeight : nil, minHeight: triggerHeight)
            .werewolfInsetShadow(triggerGlow ?? [], in: shape, edge: t.borderWidth)
            .background(shape.fill(triggerBackground))
            .werewolfBorder(triggerBorder, width: t.borderWidth, dashed: effectiveDisabled, in: shape)
            .werewolfOuterShadows(triggerGlow)
            .werewolfRing(triggerRingVisible ? t.colorBorder : nil, width: t.outlineOffsetFocusRing + t.outlineWidthFocusRing, in: shape)
            .onHover { triggerHovered = $0 }
            .werewolfHitArea()
        }
        .buttonStyle(.plain)
        .focused($triggerFocused)
        .disabled(effectiveDisabled)
        .accessibilityLabel(label.isEmpty ? currentHex : "\(label), \(currentHex)")
    }

    private var triggerFocusVisible: Bool { triggerFocused && !effectiveDisabled }

    private var triggerRingVisible: Bool { !effectiveDisabled && (triggerFocused || isOpen) }

    private var triggerGlow: [WerewolfShadowLayer]? { triggerFocusVisible ? t.shadowGlowAccent : nil }

    private var triggerBackground: Color {
        if effectiveDisabled { return .clear }
        return triggerFocusVisible ? t.colorBackgroundRaised : t.colorBackgroundWell
    }

    private var triggerBorder: Color {
        if effectiveDisabled { return t.colorBorderStrong }
        if invalid { return t.colorBorderDanger }
        if triggerFocusVisible { return t.colorFocusRing }
        if triggerHovered { return t.colorBorderControl }
        return t.colorBorderStrong
    }

    private var panel: some View {
        VStack(alignment: .leading, spacing: t.spacingMd) {
            areaView
            hueView
            if showHexField {
                hexFieldView
            }
            if !swatches.isEmpty {
                swatchesView
            }
        }
    }

    private func leading(_ x: CGFloat, width: CGFloat) -> CGFloat {
        direction == .rightToLeft ? width - x : x
    }

    private var areaView: some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t)
        let pure = WerewolfColorMath.color(fromHex: WerewolfColorMath.hsvToHex(WerewolfHsv(h: hsv.h, s: 100, v: 100)))
        return Color.clear
            .aspectRatio(8.0 / 5.0, contentMode: .fit)
            .overlay {
                GeometryReader { proxy in
                    let w = max(proxy.size.width, 1)
                    let h = max(proxy.size.height, 1)
                    ZStack(alignment: .topLeading) {
                        LinearGradient(colors: [.white, pure], startPoint: .leading, endPoint: .trailing)
                        LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom)
                        Color.clear
                            .werewolfInsetShadow(t.shadowMed, in: Circle(), edge: t.borderWidth)
                            .background(Circle().fill(t.colorBackgroundKnob))
                            .overlay(Circle().strokeBorder(t.colorBorderControl, lineWidth: t.borderWidth))
                            .frame(width: t.spacingLg, height: t.spacingLg)
                            .werewolfColorShadow(t.shadowMed)
                            .werewolfPressScale(draggingArea)
                            .position(x: CGFloat(hsv.s / 100.0) * w, y: CGFloat((100.0 - hsv.v) / 100.0) * h)
                    }
                    .clipShape(shape)
                    .contentShape(Rectangle())
                    .gesture(
                        DragGesture(minimumDistance: 0, coordinateSpace: .local)
                            .onChanged { gesture in
                                draggingArea = true
                                let nx = min(max(leading(gesture.location.x, width: w) / w, 0), 1)
                                let ny = min(max(gesture.location.y / h, 0), 1)
                                let next = WerewolfHsv(h: hsv.h, s: Double(nx) * 100.0, v: (1.0 - Double(ny)) * 100.0)
                                apply(next)
                            }
                            .onEnded { _ in
                                draggingArea = false
                                commitCurrent()
                            }
                    )
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(areaLabel)
            .accessibilityValue(currentHex)
    }

    private var hueView: some View {
        let hueColors: [Color] = [0, 60, 120, 180, 240, 300, 360].map {
            WerewolfColorMath.color(fromHex: WerewolfColorMath.hsvToHex(WerewolfHsv(h: Double($0 % 360), s: 100, v: 100)))
        }
        let thumbSize = t.spacingLg + t.spacingXs
        let pipSize = t.spacingXs + t.spacing2xs
        return GeometryReader { proxy in
            let w = max(proxy.size.width, 1)
            let travel = max(w - thumbSize, 0)
            let thumbCenter = thumbSize / 2 + CGFloat(hsv.h / 359.0) * travel
            ZStack(alignment: .leading) {
                Capsule()
                    .fill(LinearGradient(colors: hueColors, startPoint: .leading, endPoint: .trailing))
                    .frame(height: t.spacingMd)
                Color.clear
                    .werewolfInsetShadow(t.shadowMed, in: Circle(), edge: t.borderWidth)
                    .background(Circle().fill(t.colorBackgroundKnob))
                    .overlay(Circle().strokeBorder(t.colorBorderControl, lineWidth: t.borderWidth))
                    .overlay(
                        Circle()
                            .fill(draggingHue ? t.colorAccentHot : t.colorTextTertiary)
                            .frame(width: pipSize, height: pipSize)
                    )
                    .frame(width: thumbSize, height: thumbSize)
                    .werewolfColorShadow(t.shadowMed)
                    .werewolfPressScale(draggingHue)
                    .padding(.leading, thumbCenter - thumbSize / 2)
            }
            .frame(width: w, height: max(thumbSize, t.sizeTargetMin), alignment: .leading)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0, coordinateSpace: .local)
                    .onChanged { gesture in
                        draggingHue = true
                        let f = travel > 0 ? min(max((leading(gesture.location.x, width: w) - thumbSize / 2) / travel, 0), 1) : 0
                        apply(WerewolfHsv(h: Double(f) * 359.0, s: hsv.s, v: hsv.v))
                    }
                    .onEnded { _ in
                        draggingHue = false
                        commitCurrent()
                    }
            )
        }
        .frame(height: max(t.spacingXl, t.sizeTargetMin))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(hueLabel)
        .accessibilityValue("\(Int(hsv.h.rounded()))°")
        .accessibilityAdjustableAction { direction in
            // VoiceOver swipes up or down to move the hue, since a drag is out of reach.
            guard !effectiveDisabled else { return }
            let step = 10.0
            switch direction {
            case .increment: apply(WerewolfHsv(h: min(hsv.h + step, 359), s: hsv.s, v: hsv.v))
            case .decrement: apply(WerewolfHsv(h: max(hsv.h - step, 0), s: hsv.s, v: hsv.v))
            @unknown default: return
            }
            commitCurrent()
        }
    }

    private var hexFieldView: some View {
        let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusElement, theme: t)
        return VStack(alignment: .leading, spacing: t.spacingXs) {
            Text(hexLabel)
                .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightMedium))
                .foregroundStyle(t.colorTextPrimary)
            HStack(spacing: t.spacingSm) {
                WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t)
                    .fill(WerewolfColorMath.color(fromHex: currentHex))
                    .overlay(
                        WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t)
                            .strokeBorder(t.colorBorderStrong, lineWidth: t.borderWidth)
                    )
                    .frame(width: t.sizeIconMd, height: t.sizeIconMd)
                TextField(hexPlaceholder ?? "", text: $hexDraft)
                    .werewolfFont(.mono, size: t.fontSizeInput, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                    .foregroundStyle(t.colorTextPrimary)
                    .onSubmit {
                        if let normalized = WerewolfColorMath.normalizeHex(hexDraft) {
                            let next = WerewolfColorMath.hexToHsv(normalized, fallbackHue: hsv.h)
                            apply(next)
                            commitCurrent()
                            hexDraft = normalized
                            hexInvalid = false
                        } else {
                            hexInvalid = true
                        }
                    }
            }
            .padding(.horizontal, t.spacingMd)
            .padding(.vertical, t.spacing2xs)
            .frame(minHeight: t.sizeElementMd)
            .background(shape.fill(t.colorBackgroundWell))
            .overlay(shape.strokeBorder(hexInvalid ? t.colorBorderDanger : t.colorBorderStrong, lineWidth: t.borderWidth))
            if hexInvalid, let hexError, !hexError.isEmpty {
                Text(hexError)
                    .werewolfFont(.sans, size: t.fontSizeSm, weight: WerewolfFonts.weight(forToken: t.fontWeightRegular))
                    .foregroundStyle(t.colorTextDanger)
            }
        }
    }

    private var swatchesView: some View {
        HStack(spacing: t.spacingXs) {
            ForEach(swatches, id: \.self) { raw in
                let normalized = WerewolfColorMath.normalizeHex(raw) ?? raw
                let selected = normalized == currentHex
                let shape = WerewolfRoundedRectangle(cornerRadius: t.radiusInner, theme: t)
                Button {
                    guard let valid = WerewolfColorMath.normalizeHex(raw) else { return }
                    let next = WerewolfColorMath.hexToHsv(valid, fallbackHue: hsv.h)
                    apply(next)
                    commitCurrent()
                } label: {
                    shape
                        .fill(WerewolfColorMath.color(fromHex: normalized))
                        .overlay(shape.strokeBorder(t.colorBorderStrong, lineWidth: t.borderWidth))
                        .frame(width: t.spacingXl, height: t.spacingXl)
                        .werewolfFocusRing(selected ? t.colorFocusRing : nil, in: shape)
                        .werewolfHitArea()
                }
                .buttonStyle(.plain)
                .accessibilityLabel(normalized)
                .accessibilityAddTraits(selected ? [.isSelected] : [])
            }
        }
    }

    private func apply(_ next: WerewolfHsv) {
        hsv = next
        let hex = WerewolfColorMath.hsvToHex(next)
        hexDraft = hex
        hexInvalid = false
        if value == nil { internalHex = hex }
        onValueChange?(hex)
    }

    private func commitCurrent() {
        onValueCommit?(WerewolfColorMath.hsvToHex(hsv))
    }
}
