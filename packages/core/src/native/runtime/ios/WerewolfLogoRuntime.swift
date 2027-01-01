// Werewolf native runtime. Hand-written, independent of the seed.
import SwiftUI

public enum WerewolfLogoBrand: String, CaseIterable, Hashable, Sendable {
    case werewolf = "werewolf"
    case anthropic = "anthropic"
    case claude = "claude"
    case gemini = "gemini"
    case copilot = "copilot"
    case mistral = "mistral"
    case perplexity = "perplexity"
    case deepseek = "deepseek"
    case ollama = "ollama"
    case huggingface = "huggingface"
    case cursor = "cursor"
    case openrouter = "openrouter"
    case meta = "meta"
    case nvidia = "nvidia"
    case windsurf = "windsurf"
    case cline = "cline"
    case google = "google"
    case googleDrive = "google-drive"
    case googleCloud = "google-cloud"
    case googleMeet = "google-meet"
    case chrome = "chrome"
    case firebase = "firebase"
    case facebook = "facebook"
    case instagram = "instagram"
    case x = "x"
    case youtube = "youtube"
    case tiktok = "tiktok"
    case whatsapp = "whatsapp"
    case telegram = "telegram"
    case reddit = "reddit"
    case discord = "discord"
    case threads = "threads"
    case bluesky = "bluesky"
    case mastodon = "mastodon"
    case pinterest = "pinterest"
    case snapchat = "snapchat"
    case twitch = "twitch"
    case wechat = "wechat"
    case line = "line"
    case signal = "signal"
    case zalo = "zalo"
    case kakaotalk = "kakaotalk"
    case medium = "medium"
    case substack = "substack"
    case github = "github"
    case gitlab = "gitlab"
    case figma = "figma"
    case notion = "notion"
    case linear = "linear"
    case vercel = "vercel"
    case stripe = "stripe"
    case supabase = "supabase"
    case docker = "docker"
    case react = "react"
    case nextjs = "nextjs"
    case tailwind = "tailwind"
    case npm = "npm"
    case git = "git"
    case jira = "jira"
    case atlassian = "atlassian"
    case trello = "trello"
    case zoom = "zoom"
    case spotify = "spotify"
    case dropbox = "dropbox"
    case shopify = "shopify"
    case paypal = "paypal"
    case postgresql = "postgresql"
    case mongodb = "mongodb"
    case redis = "redis"
    case cloudflare = "cloudflare"
    case netlify = "netlify"
    case stackoverflow = "stackoverflow"
    case replit = "replit"
    case bun = "bun"
    case nodejs = "nodejs"
    case typescript = "typescript"
    case python = "python"
    case rust = "rust"
    case go = "go"
    case vite = "vite"
    case firefox = "firefox"
    case swift = "swift"
    case jetpackcompose = "jetpackcompose"
    case vuedotjs = "vuedotjs"
    case svelte = "svelte"
    case angular = "angular"

    public init?(code: String) {
        self.init(rawValue: code.trimmingCharacters(in: .whitespacesAndNewlines).lowercased())
    }
}

public enum WerewolfLogoCountry: String, CaseIterable, Hashable, Sendable {
    case vn = "vn"
    case us = "us"
    case gb = "gb"
    case cn = "cn"
    case jp = "jp"
    case kr = "kr"
    case `in` = "in"
    case sg = "sg"
    case th = "th"
    case id = "id"
    case my = "my"
    case ph = "ph"
    case la = "la"
    case kh = "kh"
    case mm = "mm"
    case tw = "tw"
    case hk = "hk"
    case fr = "fr"
    case de = "de"
    case it = "it"
    case pt = "pt"
    case nl = "nl"
    case be = "be"
    case ch = "ch"
    case at = "at"
    case se = "se"
    case no = "no"
    case dk = "dk"
    case fi = "fi"
    case `is` = "is"
    case ie = "ie"
    case pl = "pl"
    case cz = "cz"
    case sk = "sk"
    case hu = "hu"
    case ro = "ro"
    case bg = "bg"
    case gr = "gr"
    case si = "si"
    case ua = "ua"
    case ru = "ru"
    case tr = "tr"
    case il = "il"
    case ae = "ae"
    case qa = "qa"
    case iq = "iq"
    case pk = "pk"
    case bd = "bd"
    case np = "np"
    case au = "au"
    case nz = "nz"
    case ca = "ca"
    case br = "br"
    case ar = "ar"
    case cl = "cl"
    case co = "co"
    case pe = "pe"
    case ve = "ve"
    case uy = "uy"
    case za = "za"
    case ng = "ng"
    case eg = "eg"
    case ke = "ke"
    case ma = "ma"
    case et = "et"
    case gh = "gh"
    case tz = "tz"
    case eu = "eu"

    public init?(code: String) {
        self.init(rawValue: code.trimmingCharacters(in: .whitespacesAndNewlines).lowercased())
    }
}

struct WerewolfLogoStyle {
    var width: CGFloat
    var iconColor: Color
    var borderColor: Color
    var borderWidth: CGFloat
    var flagCornerRadius: CGFloat
}

private enum WerewolfLogoVector {
    static func color(fromArgb argb: UInt32) -> Color {
        let a = Double((argb >> 24) & 0xFF) / 255.0
        let r = Double((argb >> 16) & 0xFF) / 255.0
        let g = Double((argb >> 8) & 0xFF) / 255.0
        let b = Double(argb & 0xFF) / 255.0
        return Color(.sRGB, red: r, green: g, blue: b, opacity: a)
    }

    static func path(from d: String) -> Path {
        var path = Path()
        let bytes = Array(d.utf8)
        let count = bytes.count
        var i = 0

        func skipSep() {
            while i < count && (bytes[i] == 32 || bytes[i] == 44 || bytes[i] == 9 || bytes[i] == 10 || bytes[i] == 13) {
                i += 1
            }
        }

        func readDouble() -> CGFloat {
            skipSep()
            var sign: Double = 1
            if i < count && (bytes[i] == 45 || bytes[i] == 43) {
                if bytes[i] == 45 { sign = -1 }
                i += 1
            }
            var value: Double = 0
            while i < count && bytes[i] >= 48 && bytes[i] <= 57 {
                value = value * 10 + Double(bytes[i] - 48)
                i += 1
            }
            if i < count && bytes[i] == 46 {
                i += 1
                var frac: Double = 0.1
                while i < count && bytes[i] >= 48 && bytes[i] <= 57 {
                    value += Double(bytes[i] - 48) * frac
                    frac *= 0.1
                    i += 1
                }
            }
            return CGFloat(sign * value)
        }

        while i < count {
            skipSep()
            guard i < count else { break }
            let cmd = bytes[i]
            i += 1
            switch cmd {
            case 77: // M
                let x = readDouble()
                let y = readDouble()
                path.move(to: CGPoint(x: x, y: y))
            case 76: // L
                let x = readDouble()
                let y = readDouble()
                path.addLine(to: CGPoint(x: x, y: y))
            case 67: // C
                let x1 = readDouble()
                let y1 = readDouble()
                let x2 = readDouble()
                let y2 = readDouble()
                let x = readDouble()
                let y = readDouble()
                path.addCurve(to: CGPoint(x: x, y: y), control1: CGPoint(x: x1, y: y1), control2: CGPoint(x: x2, y: y2))
            case 90: // Z
                path.closeSubpath()
            default:
                break
            }
        }
        return path
    }

    static func lineCap(_ code: Int) -> CGLineCap {
        switch code {
        case 1: return .round
        case 2: return .square
        default: return .butt
        }
    }

    static func lineJoin(_ code: Int) -> CGLineJoin {
        switch code {
        case 1: return .round
        case 2: return .bevel
        default: return .miter
        }
    }

    static func drawArtwork(_ artwork: WerewolfLogoArtwork, in context: inout GraphicsContext, size: CGSize) {
        guard artwork.width > 0, artwork.height > 0 else { return }
        let sx = size.width / CGFloat(artwork.width)
        let sy = size.height / CGFloat(artwork.height)
        context.scaleBy(x: sx, y: sy)

        for shape in artwork.shapes {
            let p = path(from: shape.d)
            let fillStyle = FillStyle(eoFill: shape.evenOdd)

            if let fill = shape.fill {
                switch fill {
                case .solid(let argb):
                    context.fill(p, with: .color(color(fromArgb: argb)), style: fillStyle)
                case .linear(let x1, let y1, let x2, let y2, let stops):
                    let gradient = Gradient(stops: stops.map { Gradient.Stop(color: color(fromArgb: $0.argb), location: CGFloat($0.offset)) })
                    context.fill(
                        p,
                        with: .linearGradient(gradient, startPoint: CGPoint(x: x1, y: y1), endPoint: CGPoint(x: x2, y: y2)),
                        style: fillStyle
                    )
                case .radial(let cx, let cy, let r, let m, let stops):
                    let gradient = Gradient(stops: stops.map { Gradient.Stop(color: color(fromArgb: $0.argb), location: CGFloat($0.offset)) })
                    context.drawLayer { layer in
                        layer.clip(to: p, style: fillStyle)
                        let transform = CGAffineTransform(
                            a: CGFloat(m[0]),
                            b: CGFloat(m[1]),
                            c: CGFloat(m[2]),
                            d: CGFloat(m[3]),
                            tx: CGFloat(m[4]),
                            ty: CGFloat(m[5])
                        )
                        layer.concatenate(transform)
                        let inv = transform.inverted()
                        let pad = CGFloat(max(artwork.width, artwork.height))
                        let fillRect = CGRect(x: 0, y: 0, width: artwork.width, height: artwork.height)
                            .applying(inv)
                            .insetBy(dx: -pad, dy: -pad)
                        layer.fill(
                            Path(fillRect),
                            with: .radialGradient(gradient, center: CGPoint(x: cx, y: cy), startRadius: 0, endRadius: CGFloat(r))
                        )
                    }
                }
            }

            if let strokeArgb = shape.stroke, shape.strokeWidth > 0 {
                context.stroke(
                    p,
                    with: .color(color(fromArgb: strokeArgb)),
                    style: StrokeStyle(
                        lineWidth: CGFloat(shape.strokeWidth),
                        lineCap: lineCap(shape.lineCap),
                        lineJoin: lineJoin(shape.lineJoin)
                    )
                )
            }
        }
    }
}

struct WerewolfLogoBrandView: View {
    let brand: WerewolfLogoBrand
    let colored: Bool
    let label: String?
    let style: WerewolfLogoStyle

    var body: some View {
        let spec = WerewolfLogoData.brand(brand.rawValue)
        let hasLabel = !(label ?? "").isEmpty

        Canvas { context, size in
            guard let spec else { return }
            if let artwork = spec.color, (colored || spec.path == nil) {
                WerewolfLogoVector.drawArtwork(artwork, in: &context, size: size)
            } else if let pathData = spec.path {
                let fill: Color = (colored && spec.hex != nil)
                    ? WerewolfLogoVector.color(fromArgb: spec.hex!)
                    : style.iconColor
                context.scaleBy(x: size.width / 24.0, y: size.height / 24.0)
                context.fill(WerewolfLogoVector.path(from: pathData), with: .color(fill))
            }
        }
        .environment(\.layoutDirection, .leftToRight)
        .frame(width: style.width, height: style.width)
        .accessibilityHidden(!hasLabel)
        .modifier(WerewolfLogoA11yModifier(label: label))
    }
}

struct WerewolfLogoFlagView: View {
    @Environment(\.werewolfTheme) private var theme

    let country: WerewolfLogoCountry
    let label: String?
    let style: WerewolfLogoStyle

    var body: some View {
        let artwork = WerewolfLogoData.flag(country.rawValue)
        let flagHeight = style.width * 3.0 / 4.0
        let shape = WerewolfRoundedRectangle(cornerRadius: style.flagCornerRadius, theme: theme)
        let hasLabel = !(label ?? "").isEmpty

        Canvas { context, size in
            guard let artwork else { return }
            WerewolfLogoVector.drawArtwork(artwork, in: &context, size: size)
        }
        .environment(\.layoutDirection, .leftToRight)
        .frame(width: style.width, height: flagHeight)
        .clipShape(shape)
        .overlay(shape.strokeBorder(style.borderColor, lineWidth: style.borderWidth))
        .accessibilityHidden(!hasLabel)
        .modifier(WerewolfLogoA11yModifier(label: label))
    }
}

private struct WerewolfLogoA11yModifier: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label, !label.isEmpty {
            content
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(label))
                .accessibilityAddTraits(.isImage)
        } else {
            content
        }
    }
}
