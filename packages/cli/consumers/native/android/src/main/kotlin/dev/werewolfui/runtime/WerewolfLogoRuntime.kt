// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.graphics.Matrix
import android.graphics.RadialGradient
import android.graphics.Shader
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.unit.Dp

enum class WerewolfLogoBrand(val code: String) {
    Werewolf("werewolf"),
    Anthropic("anthropic"),
    Claude("claude"),
    Gemini("gemini"),
    Copilot("copilot"),
    Mistral("mistral"),
    Perplexity("perplexity"),
    Deepseek("deepseek"),
    Ollama("ollama"),
    Huggingface("huggingface"),
    Cursor("cursor"),
    Openrouter("openrouter"),
    Meta("meta"),
    Nvidia("nvidia"),
    Windsurf("windsurf"),
    Cline("cline"),
    Google("google"),
    GoogleDrive("google-drive"),
    GoogleCloud("google-cloud"),
    GoogleMeet("google-meet"),
    Chrome("chrome"),
    Firebase("firebase"),
    Facebook("facebook"),
    Instagram("instagram"),
    X("x"),
    Youtube("youtube"),
    Tiktok("tiktok"),
    Whatsapp("whatsapp"),
    Telegram("telegram"),
    Reddit("reddit"),
    Discord("discord"),
    Threads("threads"),
    Bluesky("bluesky"),
    Mastodon("mastodon"),
    Pinterest("pinterest"),
    Snapchat("snapchat"),
    Twitch("twitch"),
    Wechat("wechat"),
    Line("line"),
    Signal("signal"),
    Zalo("zalo"),
    Kakaotalk("kakaotalk"),
    Medium("medium"),
    Substack("substack"),
    Github("github"),
    Gitlab("gitlab"),
    Figma("figma"),
    Notion("notion"),
    Linear("linear"),
    Vercel("vercel"),
    Stripe("stripe"),
    Supabase("supabase"),
    Docker("docker"),
    React("react"),
    Nextjs("nextjs"),
    Tailwind("tailwind"),
    Npm("npm"),
    Git("git"),
    Jira("jira"),
    Atlassian("atlassian"),
    Trello("trello"),
    Zoom("zoom"),
    Spotify("spotify"),
    Dropbox("dropbox"),
    Shopify("shopify"),
    Paypal("paypal"),
    Postgresql("postgresql"),
    Mongodb("mongodb"),
    Redis("redis"),
    Cloudflare("cloudflare"),
    Netlify("netlify"),
    Stackoverflow("stackoverflow"),
    Replit("replit"),
    Bun("bun"),
    Nodejs("nodejs"),
    Typescript("typescript"),
    Python("python"),
    Rust("rust"),
    Go("go"),
    Vite("vite"),
    Firefox("firefox"),
    Swift("swift"),
    Jetpackcompose("jetpackcompose"),
    Vuedotjs("vuedotjs"),
    Svelte("svelte"),
    Angular("angular"),
    ;

    companion object {
        fun fromCode(code: String): WerewolfLogoBrand? {
            val normalized = code.trim().lowercase()
            return entries.firstOrNull { it.code == normalized }
        }
    }
}

enum class WerewolfLogoCountry(val code: String) {
    Vn("vn"),
    Us("us"),
    Gb("gb"),
    Cn("cn"),
    Jp("jp"),
    Kr("kr"),
    In("in"),
    Sg("sg"),
    Th("th"),
    Id("id"),
    My("my"),
    Ph("ph"),
    La("la"),
    Kh("kh"),
    Mm("mm"),
    Tw("tw"),
    Hk("hk"),
    Fr("fr"),
    De("de"),
    It("it"),
    Pt("pt"),
    Nl("nl"),
    Be("be"),
    Ch("ch"),
    At("at"),
    Se("se"),
    No("no"),
    Dk("dk"),
    Fi("fi"),
    Is("is"),
    Ie("ie"),
    Pl("pl"),
    Cz("cz"),
    Sk("sk"),
    Hu("hu"),
    Ro("ro"),
    Bg("bg"),
    Gr("gr"),
    Si("si"),
    Ua("ua"),
    Ru("ru"),
    Tr("tr"),
    Il("il"),
    Ae("ae"),
    Qa("qa"),
    Iq("iq"),
    Pk("pk"),
    Bd("bd"),
    Np("np"),
    Au("au"),
    Nz("nz"),
    Ca("ca"),
    Br("br"),
    Ar("ar"),
    Cl("cl"),
    Co("co"),
    Pe("pe"),
    Ve("ve"),
    Uy("uy"),
    Za("za"),
    Ng("ng"),
    Eg("eg"),
    Ke("ke"),
    Ma("ma"),
    Et("et"),
    Gh("gh"),
    Tz("tz"),
    Eu("eu"),
    ;

    companion object {
        fun fromCode(code: String): WerewolfLogoCountry? {
            val normalized = code.trim().lowercase()
            return entries.firstOrNull { it.code == normalized }
        }
    }
}

@Immutable
internal data class WerewolfLogoStyle(
    val width: Dp,
    val iconColor: Color,
    val borderColor: Color,
    val borderWidth: Dp,
    val flagCornerRadius: Dp,
)

private fun decodeLogoArgb(argb: Long): Color = Color(
    red = ((argb shr 16) and 0xFFL).toInt(),
    green = ((argb shr 8) and 0xFFL).toInt(),
    blue = (argb and 0xFFL).toInt(),
    alpha = ((argb shr 24) and 0xFFL).toInt(),
)

private fun parseLogoPath(d: String, evenOdd: Boolean = false): Path {
    val path = Path().apply {
        fillType = if (evenOdd) PathFillType.EvenOdd else PathFillType.NonZero
    }
    val len = d.length
    var i = 0

    fun skipSep() {
        while (i < len && (d[i] == ' ' || d[i] == ',' || d[i] == '\t' || d[i] == '\n' || d[i] == '\r')) {
            i++
        }
    }

    fun readFloat(): Float {
        skipSep()
        var sign = 1f
        if (i < len && (d[i] == '-' || d[i] == '+')) {
            if (d[i] == '-') sign = -1f
            i++
        }
        var value = 0.0
        while (i < len && d[i] in '0'..'9') {
            value = value * 10.0 + (d[i] - '0')
            i++
        }
        if (i < len && d[i] == '.') {
            i++
            var frac = 0.1
            while (i < len && d[i] in '0'..'9') {
                value += (d[i] - '0') * frac
                frac *= 0.1
                i++
            }
        }
        return (sign * value).toFloat()
    }

    while (i < len) {
        skipSep()
        if (i >= len) break
        val cmd = d[i++]
        when (cmd) {
            'M' -> {
                val x = readFloat()
                val y = readFloat()
                path.moveTo(x, y)
            }
            'L' -> {
                val x = readFloat()
                val y = readFloat()
                path.lineTo(x, y)
            }
            'C' -> {
                val x1 = readFloat()
                val y1 = readFloat()
                val x2 = readFloat()
                val y2 = readFloat()
                val x = readFloat()
                val y = readFloat()
                path.cubicTo(x1, y1, x2, y2, x, y)
            }
            'Z' -> path.close()
        }
    }
    return path
}

private fun logoStrokeCap(code: Int): StrokeCap = when (code) {
    1 -> StrokeCap.Round
    2 -> StrokeCap.Square
    else -> StrokeCap.Butt
}

private fun logoStrokeJoin(code: Int): StrokeJoin = when (code) {
    1 -> StrokeJoin.Round
    2 -> StrokeJoin.Bevel
    else -> StrokeJoin.Miter
}

private fun DrawScope.drawLogoArtwork(artwork: WerewolfLogoArtwork, paths: List<Path>) {
    if (artwork.width <= 0f || artwork.height <= 0f) return
    val sx = size.width / artwork.width
    val sy = size.height / artwork.height
    scale(scaleX = sx, scaleY = sy, pivot = Offset.Zero) {
        for (index in artwork.shapes.indices) {
            val shape = artwork.shapes[index]
            val path = paths[index]
            when (val fill = shape.fill) {
                is WerewolfLogoFill.Solid -> drawPath(path = path, color = decodeLogoArgb(fill.argb))
                is WerewolfLogoFill.Linear -> {
                    val stops = fill.stops.map { it.offset to decodeLogoArgb(it.argb) }.toTypedArray()
                    drawPath(
                        path = path,
                        brush = Brush.linearGradient(
                            colorStops = stops,
                            start = Offset(fill.x1, fill.y1),
                            end = Offset(fill.x2, fill.y2),
                        ),
                    )
                }
                is WerewolfLogoFill.Radial -> {
                    val colors = fill.stops.map { it.argb.toInt() }.toIntArray()
                    val positions = fill.stops.map { it.offset }.toFloatArray()
                    val shader = RadialGradient(
                        fill.cx,
                        fill.cy,
                        fill.r.coerceAtLeast(0.001f),
                        colors,
                        positions,
                        Shader.TileMode.CLAMP,
                    )
                    val m = fill.matrix
                    val mat = Matrix().apply {
                        setValues(
                            floatArrayOf(
                                m[0], m[2], m[4],
                                m[1], m[3], m[5],
                                0f, 0f, 1f,
                            ),
                        )
                    }
                    shader.setLocalMatrix(mat)
                    drawPath(path = path, brush = ShaderBrush(shader))
                }
                null -> Unit
            }
            val strokeArgb = shape.stroke
            if (strokeArgb != null && shape.strokeWidth > 0f) {
                drawPath(
                    path = path,
                    color = decodeLogoArgb(strokeArgb),
                    style = Stroke(
                        width = shape.strokeWidth,
                        cap = logoStrokeCap(shape.lineCap),
                        join = logoStrokeJoin(shape.lineJoin),
                    ),
                )
            }
        }
    }
}

private fun Modifier.logoSemantics(label: String?): Modifier =
    if (!label.isNullOrEmpty()) {
        clearAndSetSemantics {
            contentDescription = label
            role = Role.Image
        }
    } else {
        clearAndSetSemantics {
            hideFromAccessibility()
        }
    }

@Composable
internal fun WerewolfLogoBrandView(
    brand: WerewolfLogoBrand,
    colored: Boolean,
    label: String?,
    style: WerewolfLogoStyle,
    modifier: Modifier = Modifier,
) {
    val spec = remember(brand) { WerewolfLogoData.brand(brand.code) }
    val artwork = if (spec != null && (colored || spec.path == null)) spec.color else null
    val artworkPaths = remember(artwork) { artwork?.shapes?.map { parseLogoPath(it.d, it.evenOdd) } }
    val monoPath = remember(spec, artwork) {
        if (artwork == null && spec?.path != null) parseLogoPath(spec.path) else null
    }

    Canvas(
        modifier = modifier
            .size(style.width)
            .logoSemantics(label),
    ) {
        if (artwork != null && artworkPaths != null) {
            drawLogoArtwork(artwork, artworkPaths)
        } else if (monoPath != null && spec != null) {
            val fill = if (colored && spec.hex != null) decodeLogoArgb(spec.hex) else style.iconColor
            scale(scaleX = size.width / 24f, scaleY = size.height / 24f, pivot = Offset.Zero) {
                drawPath(path = monoPath, color = fill)
            }
        }
    }
}

@Composable
internal fun WerewolfLogoFlagView(
    country: WerewolfLogoCountry,
    label: String?,
    style: WerewolfLogoStyle,
    modifier: Modifier = Modifier,
) {
    val artwork = remember(country) { WerewolfLogoData.flag(country.code) }
    val artworkPaths = remember(artwork) { artwork?.shapes?.map { parseLogoPath(it.d, it.evenOdd) } }
    val shape = werewolfCornerShape(style.flagCornerRadius)
    val flagHeight = style.width * 0.75f

    Canvas(
        modifier = modifier
            .size(width = style.width, height = flagHeight)
            .clip(shape)
            .border(style.borderWidth, style.borderColor, shape)
            .logoSemantics(label),
    ) {
        if (artwork != null && artworkPaths != null) {
            drawLogoArtwork(artwork, artworkPaths)
        }
    }
}
