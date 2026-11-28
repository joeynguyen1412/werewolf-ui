// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

internal data class WerewolfHsv(val h: Float, val s: Float, val v: Float)

internal object WerewolfColorMath {
    fun normalizeHex(input: String?): String? {
        val trimmed = (input ?: "").trim()
        val raw = if (trimmed.startsWith("#")) trimmed.substring(1) else trimmed
        if (raw.length != 3 && raw.length != 6) return null
        if (!raw.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) return null
        val expanded = if (raw.length == 3) raw.map { "$it$it" }.joinToString("") else raw
        return "#${expanded.lowercase()}"
    }

    fun hexToHsv(hex: String, fallbackHue: Float = 0f): WerewolfHsv {
        val normalized = normalizeHex(hex) ?: return WerewolfHsv(fallbackHue, 0f, 0f)
        val n = normalized.substring(1).toIntOrNull(16) ?: return WerewolfHsv(fallbackHue, 0f, 0f)
        val r = ((n shr 16) and 255) / 255f
        val g = ((n shr 8) and 255) / 255f
        val b = (n and 255) / 255f
        val maxC = max(r, max(g, b))
        val minC = min(r, min(g, b))
        val d = maxC - minC
        var h = 0f
        if (d != 0f) {
            h = when (maxC) {
                r -> ((g - b) / d) % 6f
                g -> (b - r) / d + 2f
                else -> (r - g) / d + 4f
            }
            h = (h * 60f + 360f) % 360f
        }
        val s = if (maxC == 0f) 0f else (d / maxC) * 100f
        val v = maxC * 100f
        return WerewolfHsv(if (s == 0f || v == 0f) fallbackHue else h, s, v)
    }

    fun hsvToHex(hsv: WerewolfHsv): String {
        val s = hsv.s.coerceIn(0f, 100f) / 100f
        val v = hsv.v.coerceIn(0f, 100f) / 100f
        val h = hsv.h.coerceIn(0f, 359f)
        fun f(n: Float): Int {
            val k = (n + h / 60f) % 6f
            val channel = v - v * s * max(0f, min(k, min(4f - k, 1f)))
            return (channel * 255f).roundToInt().coerceIn(0, 255)
        }
        fun hex2(c: Int): String = c.toString(16).padStart(2, '0')
        return "#${hex2(f(5f))}${hex2(f(3f))}${hex2(f(1f))}"
    }

    fun colorFromHex(hex: String): Color {
        val normalized = normalizeHex(hex) ?: return Color.Transparent
        val n = normalized.substring(1).toIntOrNull(16) ?: return Color.Transparent
        return Color(
            red = ((n shr 16) and 255) / 255f,
            green = ((n shr 8) and 255) / 255f,
            blue = (n and 255) / 255f,
        )
    }
}

internal enum class WerewolfColorPickerMode {
    Input,
    Swatch,
    Inline,
}

internal enum class WerewolfColorPickerSizeStep {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
internal fun WerewolfColorPickerControl(
    label: String,
    value: String?,
    defaultValue: String,
    onValueChange: ((String) -> Unit)?,
    onValueCommit: ((String) -> Unit)?,
    open: Boolean?,
    defaultOpen: Boolean,
    onOpenChange: ((Boolean) -> Unit)?,
    mode: WerewolfColorPickerMode,
    size: WerewolfColorPickerSizeStep,
    triggerLabel: String?,
    swatches: List<String>,
    showHexField: Boolean,
    areaLabel: String,
    hueLabel: String,
    hexLabel: String,
    hexPlaceholder: String?,
    hexError: String?,
    title: String?,
    enabled: Boolean,
    invalid: Boolean,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val initial = remember(defaultValue) { WerewolfColorMath.normalizeHex(defaultValue) ?: WerewolfColorMath.hsvToHex(WerewolfHsv(0f, 0f, 7f)) }
    var internalHex by remember { mutableStateOf(initial) }
    var internalOpen by remember { mutableStateOf(defaultOpen) }
    val currentHex = WerewolfColorMath.normalizeHex(value) ?: internalHex
    var hsv by remember { mutableStateOf(WerewolfColorMath.hexToHsv(currentHex)) }
    var hexDraft by remember { mutableStateOf(currentHex) }
    var hexInvalid by remember { mutableStateOf(false) }

    LaunchedEffect(value) {
        val normalized = WerewolfColorMath.normalizeHex(value) ?: return@LaunchedEffect
        if (normalized != WerewolfColorMath.hsvToHex(hsv)) {
            hsv = WerewolfColorMath.hexToHsv(normalized, hsv.h)
        }
        hexDraft = normalized
        hexInvalid = false
    }

    fun applyHsv(next: WerewolfHsv) {
        hsv = next
        val hex = WerewolfColorMath.hsvToHex(next)
        hexDraft = hex
        hexInvalid = false
        if (value == null) internalHex = hex
        onValueChange?.invoke(hex)
    }

    fun commitCurrent() {
        onValueCommit?.invoke(WerewolfColorMath.hsvToHex(hsv))
    }

    val isOpen = open ?: internalOpen
    fun setOpen(next: Boolean) {
        if (open == null) internalOpen = next
        onOpenChange?.invoke(next)
    }

    val triggerHeight = when (size) {
        WerewolfColorPickerSizeStep.Sm -> t.sizeElementSm
        WerewolfColorPickerSizeStep.Md -> t.sizeElementMd
        WerewolfColorPickerSizeStep.Lg -> t.sizeElementLg
        WerewolfColorPickerSizeStep.Xl -> t.sizeElementXl
    }
    val swatchSize = if (size == WerewolfColorPickerSizeStep.Xl) t.sizeIconLg else t.sizeIconMd

    if (mode == WerewolfColorPickerMode.Inline) {
        WerewolfColorPickerPanel(
            currentHex = currentHex,
            hsv = hsv,
            hexDraft = hexDraft,
            hexInvalid = hexInvalid,
            swatches = swatches,
            showHexField = showHexField,
            areaLabel = areaLabel,
            hueLabel = hueLabel,
            hexLabel = hexLabel,
            hexPlaceholder = hexPlaceholder,
            hexError = hexError,
            enabled = enabled,
            onHsvChange = ::applyHsv,
            onCommit = ::commitCurrent,
            onHexDraftChange = { hexDraft = it },
            onHexSubmit = {
                val normalized = WerewolfColorMath.normalizeHex(hexDraft)
                if (normalized != null) {
                    applyHsv(WerewolfColorMath.hexToHsv(normalized, hsv.h))
                    commitCurrent()
                    hexDraft = normalized
                    hexInvalid = false
                } else {
                    hexInvalid = true
                }
            },
            modifier = modifier.alpha(if (enabled) 1f else t.opacityDisabled),
        )
        return
    }

    val triggerShape = werewolfCornerShape(t.radiusElement)
    val swatchShape = werewolfCornerShape(t.radiusInner)
    Row(
        modifier = modifier
            .werewolfHitArea()
            .defaultMinSize(
                minWidth = if (mode == WerewolfColorPickerMode.Swatch) triggerHeight else 0.dp,
                minHeight = triggerHeight,
            )
            .werewolfShadow(if (enabled) t.shadowLow else emptyList(), triggerShape)
            .background(if (enabled) t.colorBackgroundRaised else t.colorBackgroundDisabled, triggerShape)
            .border(t.borderWidth, if (invalid) t.colorBorderDanger else t.colorBorderStrong, triggerShape)
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                enabled = enabled,
                role = Role.Button,
            ) { setOpen(!isOpen) }
            .padding(horizontal = if (mode == WerewolfColorPickerMode.Swatch) t.spacingSm else t.spacingMd)
            .semantics { contentDescription = if (label.isEmpty()) currentHex else "$label, $currentHex" },
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
    ) {
        Box(
            modifier = Modifier
                .size(swatchSize)
                .alpha(if (enabled) 1f else t.opacityDisabled)
                .background(WerewolfColorMath.colorFromHex(currentHex), swatchShape)
                .border(t.borderWidth, if (enabled) t.colorBorderStrong else t.colorBorder, swatchShape),
        )
        if (mode == WerewolfColorPickerMode.Input) {
            BasicText(
                text = triggerLabel ?: currentHex,
                style = TextStyle(
                    color = if (enabled) t.colorTextPrimary else t.colorTextDisabled,
                    fontFamily = fonts.resolve(if (triggerLabel != null) WerewolfFontRole.Sans else WerewolfFontRole.Mono),
                    fontSize = t.fontSizeInput,
                ),
            )
        }
    }

    if (isOpen) {
        WerewolfColorPickerPanel(
            currentHex = currentHex,
            hsv = hsv,
            hexDraft = hexDraft,
            hexInvalid = hexInvalid,
            swatches = swatches,
            showHexField = showHexField,
            areaLabel = areaLabel,
            hueLabel = hueLabel,
            hexLabel = hexLabel,
            hexPlaceholder = hexPlaceholder,
            hexError = hexError,
            enabled = enabled,
            title = title,
            onHsvChange = ::applyHsv,
            onCommit = ::commitCurrent,
            onHexDraftChange = { hexDraft = it },
            onHexSubmit = {
                val normalized = WerewolfColorMath.normalizeHex(hexDraft)
                if (normalized != null) {
                    applyHsv(WerewolfColorMath.hexToHsv(normalized, hsv.h))
                    commitCurrent()
                    hexDraft = normalized
                    hexInvalid = false
                } else {
                    hexInvalid = true
                }
            },
            modifier = Modifier
                .padding(top = t.spacingSm)
                .alpha(if (enabled) 1f else t.opacityDisabled),
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun WerewolfColorPickerPanel(
    currentHex: String,
    hsv: WerewolfHsv,
    hexDraft: String,
    hexInvalid: Boolean,
    swatches: List<String>,
    showHexField: Boolean,
    areaLabel: String,
    hueLabel: String,
    hexLabel: String,
    hexPlaceholder: String?,
    hexError: String?,
    enabled: Boolean,
    title: String? = null,
    onHsvChange: (WerewolfHsv) -> Unit,
    onCommit: () -> Unit,
    onHexDraftChange: (String) -> Unit,
    onHexSubmit: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val density = LocalDensity.current
    var draggingArea by remember { mutableStateOf(false) }
    var draggingHue by remember { mutableStateOf(false) }

    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(t.spacingMd),
    ) {
        if (!title.isNullOrEmpty()) {
            BasicText(
                text = title,
                style = TextStyle(
                    color = t.colorTextPrimary,
                    fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                    fontSize = t.fontSizeMd,
                    fontWeight = werewolfFontWeight(t.fontWeightSemibold),
                ),
            )
        }
        val areaShape = werewolfCornerShape(t.radiusInner)
        val pureHue = WerewolfColorMath.colorFromHex(WerewolfColorMath.hsvToHex(WerewolfHsv(hsv.h, 100f, 100f)))
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(8f / 5f)
                .clip(areaShape)
                .semantics { contentDescription = "$areaLabel, $currentHex" },
        ) {
            val wPx = constraints.maxWidth.toFloat().coerceAtLeast(1f)
            val hPx = constraints.maxHeight.toFloat().coerceAtLeast(1f)
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Brush.horizontalGradient(listOf(Color.White, pureHue)))
                    .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black)))
                    .pointerInput(enabled, hsv) {
                        if (!enabled) return@pointerInput
                        detectTapGestures { offset ->
                            val s = (offset.x / wPx).coerceIn(0f, 1f) * 100f
                            val v = (1f - (offset.y / hPx).coerceIn(0f, 1f)) * 100f
                            onHsvChange(WerewolfHsv(hsv.h, s, v))
                            onCommit()
                        }
                    }
                    .pointerInput(enabled, hsv.h) {
                        if (!enabled) return@pointerInput
                        detectDragGestures(
                            onDragStart = { draggingArea = true },
                            onDragEnd = {
                                draggingArea = false
                                onCommit()
                            },
                            onDragCancel = { draggingArea = false },
                            onDrag = { change, _ ->
                                change.consume()
                                val s = (change.position.x / wPx).coerceIn(0f, 1f) * 100f
                                val v = (1f - (change.position.y / hPx).coerceIn(0f, 1f)) * 100f
                                onHsvChange(WerewolfHsv(hsv.h, s, v))
                            },
                        )
                    },
            )
            val xDp = maxWidth * (hsv.s / 100f)
            val yDp = maxHeight * (1f - hsv.v / 100f)
            Box(
                modifier = Modifier
                    .offset(x = xDp - t.spacingLg / 2, y = yDp - t.spacingLg / 2)
                    .werewolfPressScale(draggingArea)
                    .size(t.spacingLg)
                    .werewolfShadow(t.shadowLow, CircleShape)
                    .background(t.colorBackgroundRaised, CircleShape)
                    .border(t.borderWidth, t.colorBorderStrong, CircleShape),
            )
        }

        val hueColors = remember {
            listOf(0, 60, 120, 180, 240, 300, 360).map {
                WerewolfColorMath.colorFromHex(WerewolfColorMath.hsvToHex(WerewolfHsv((it % 360).toFloat(), 100f, 100f)))
            }
        }
        val thumbWidth = t.spacingLg
        val thumbHeight = t.spacingXl
        val rowHeight = if (thumbHeight > t.sizeTargetMin) thumbHeight else t.sizeTargetMin
        val thumbShape = werewolfCornerShape(t.radiusInner)
        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .height(rowHeight)
                .semantics { contentDescription = "$hueLabel, ${hsv.h.roundToInt()}°" },
        ) {
            val widthPx = constraints.maxWidth.toFloat()
            val thumbPx = with(density) { thumbWidth.toPx() }
            val travelPx = (widthPx - thumbPx).coerceAtLeast(0f)
            val travelDp = (maxWidth - thumbWidth).coerceAtLeast(0.dp)
            val centerDp = thumbWidth / 2 + travelDp * (hsv.h / 359f)
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .pointerInput(enabled, widthPx) {
                        if (!enabled) return@pointerInput
                        detectTapGestures { offset ->
                            val f = if (travelPx > 0f) ((offset.x - thumbPx / 2f) / travelPx).coerceIn(0f, 1f) else 0f
                            onHsvChange(WerewolfHsv(f * 359f, hsv.s, hsv.v))
                            onCommit()
                        }
                    }
                    .pointerInput(enabled, widthPx) {
                        if (!enabled) return@pointerInput
                        detectHorizontalDragGestures(
                            onDragStart = { draggingHue = true },
                            onDragEnd = {
                                draggingHue = false
                                onCommit()
                            },
                            onDragCancel = { draggingHue = false },
                            onHorizontalDrag = { change, _ ->
                                change.consume()
                                val f = if (travelPx > 0f) ((change.position.x - thumbPx / 2f) / travelPx).coerceIn(0f, 1f) else 0f
                                onHsvChange(WerewolfHsv(f * 359f, hsv.s, hsv.v))
                            },
                        )
                    },
            ) {
                Box(
                    modifier = Modifier
                        .align(Alignment.CenterStart)
                        .fillMaxWidth()
                        .height(t.spacingMd)
                        .background(Brush.horizontalGradient(hueColors), CircleShape),
                )
                Box(
                    modifier = Modifier
                        .align(Alignment.CenterStart)
                        .offset(x = centerDp - thumbWidth / 2)
                        .werewolfPressScale(draggingHue)
                        .size(thumbWidth, thumbHeight)
                        .werewolfShadow(t.shadowLow, thumbShape)
                        .background(t.colorBackgroundRaised, thumbShape)
                        .border(t.borderWidth, t.colorBorder, thumbShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        modifier = Modifier
                            .size(t.spacing2xs, t.spacingMd)
                            .background(if (draggingHue) t.colorIconAccent else t.colorTextTertiary, CircleShape),
                    )
                }
            }
        }

        if (showHexField) {
            val fieldShape = werewolfCornerShape(t.radiusElement)
            Column(verticalArrangement = Arrangement.spacedBy(t.spacingXs)) {
                BasicText(
                    text = hexLabel,
                    style = TextStyle(
                        color = t.colorTextPrimary,
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontSize = t.fontSizeSm,
                        fontWeight = werewolfFontWeight(t.fontWeightMedium),
                    ),
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(t.sizeElementMd)
                        .background(t.colorBackgroundRaised, fieldShape)
                        .border(t.borderWidth, if (hexInvalid) t.colorBorderDanger else t.colorBorderStrong, fieldShape)
                        .padding(horizontal = t.spacingMd),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
                ) {
                    Box(
                        modifier = Modifier
                            .size(t.sizeIconMd)
                            .background(WerewolfColorMath.colorFromHex(currentHex), areaShape)
                            .border(t.borderWidth, t.colorBorderStrong, areaShape),
                    )
                    BasicTextField(
                        value = hexDraft,
                        onValueChange = onHexDraftChange,
                        enabled = enabled,
                        singleLine = true,
                        textStyle = TextStyle(
                            color = t.colorTextPrimary,
                            fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                            fontSize = t.fontSizeInput,
                        ),
                        cursorBrush = SolidColor(t.colorAccent),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = { onHexSubmit() }),
                        modifier = Modifier.fillMaxWidth(),
                        decorationBox = { inner ->
                            if (hexDraft.isEmpty() && !hexPlaceholder.isNullOrEmpty()) {
                                BasicText(
                                    text = hexPlaceholder,
                                    style = TextStyle(
                                        color = t.colorTextTertiary,
                                        fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                        fontSize = t.fontSizeInput,
                                    ),
                                )
                            }
                            inner()
                        },
                    )
                }
                if (hexInvalid && !hexError.isNullOrEmpty()) {
                    BasicText(
                        text = hexError,
                        style = TextStyle(
                            color = t.colorTextDanger,
                            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                            fontSize = t.fontSizeSm,
                        ),
                    )
                }
            }
        }

        if (swatches.isNotEmpty()) {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
                verticalArrangement = Arrangement.spacedBy(t.spacingXs),
            ) {
                swatches.forEach { raw ->
                    val normalized = WerewolfColorMath.normalizeHex(raw) ?: raw
                    val isSelected = normalized == currentHex
                    val shape = werewolfCornerShape(t.radiusInner)
                    Box(
                        modifier = Modifier
                            .werewolfHitArea()
                            .size(t.spacingXl)
                            .werewolfFocusRing(if (isSelected) t.colorFocusRing else null, shape)
                            .background(WerewolfColorMath.colorFromHex(normalized), shape)
                            .border(t.borderWidth, t.colorBorderStrong, shape)
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                enabled = enabled,
                                role = Role.Button,
                            ) {
                                val valid = WerewolfColorMath.normalizeHex(raw) ?: return@clickable
                                onHsvChange(WerewolfColorMath.hexToHsv(valid, hsv.h))
                                onCommit()
                            }
                            .semantics {
                                contentDescription = normalized
                                selected = isSelected
                            },
                    )
                }
            }
        }
    }
}
