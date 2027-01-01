// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.tokens.WerewolfEasing

@Immutable
data class WerewolfToolCallLabels(
    val input: String = WerewolfStrings().toolCallInput,
    val output: String = WerewolfStrings().toolCallOutput,
    val running: String = WerewolfStrings().toolCallRunning,
    val success: String = WerewolfStrings().toolCallSuccess,
    val error: String = WerewolfStrings().toolCallError,
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfToolCallLabels = WerewolfToolCallLabels(
            input = strings.toolCallInput,
            output = strings.toolCallOutput,
            running = strings.toolCallRunning,
            success = strings.toolCallSuccess,
            error = strings.toolCallError,
        )
    }
}

internal enum class WerewolfToolCallKind {
    Running,
    Success,
    Error,
}

internal class WerewolfToolCallStyle(
    val rootBackgroundColor: Color,
    val rootBorderColor: Color,
    val rootBorderWidth: Dp,
    val rootRadius: Dp,
    val rootTextColor: Color,
    val headerMinHeight: Dp,
    val headerPaddingInline: Dp,
    val headerPaddingBlock: Dp,
    val headerGap: Dp,
    val headerRadius: Dp,
    val headerHoverOverlay: Color,
    val headerPressedOverlay: Color,
    val headerTransitionDurationMs: Int,
    val headerTransitionEasing: WerewolfEasing,
    val statusColor: Color,
    val titleFontSize: TextUnit,
    val titleFontWeight: Float,
    val titleColor: Color,
    val toolFontSize: TextUnit,
    val toolColor: Color,
    val durationFontSize: TextUnit,
    val durationColor: Color,
    val chevronColor: Color,
    val chevronTransitionDurationMs: Int,
    val chevronTransitionEasing: WerewolfEasing,
    val contentFontSize: TextUnit,
    val contentColor: Color,
    val contentTransitionDurationMs: Int,
    val contentTransitionEasing: WerewolfEasing,
    val bodyPadding: Dp,
    val bodyGap: Dp,
    val bodyBorderTopWidth: Dp,
    val bodyBorderColor: Color,
    val labelFontSize: TextUnit,
    val labelFontWeight: Float,
    val labelColor: Color,
    val payloadRadius: Dp,
    val payloadBorderWidth: Dp,
    val payloadBorderColor: Color,
    val payloadBackgroundColor: Color,
    val payloadPaddingInline: Dp,
    val payloadPaddingBlock: Dp,
    val payloadFontSize: TextUnit,
    val payloadTextColor: Color,
    val outputPayloadBorderColor: Color,
    val outputPayloadBackgroundColor: Color,
    val outputPayloadTextColor: Color,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
)

@Composable
internal fun WerewolfToolCallHost(
    title: String,
    tool: String?,
    kind: WerewolfToolCallKind,
    duration: String?,
    input: String?,
    output: String?,
    open: Boolean?,
    defaultOpen: Boolean,
    onOpenChange: ((Boolean) -> Unit)?,
    labels: WerewolfToolCallLabels,
    style: WerewolfToolCallStyle,
    modifier: Modifier = Modifier,
    content: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val reduced = rememberReduceMotion()
    val isRtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val stackedHeader = LocalDensity.current.fontScale >= 1.5f

    val expandable = input != null || output != null || content != null
    var storedOpen by remember { mutableStateOf(defaultOpen) }
    val isOpen = expandable && (open ?: storedOpen)

    val statusWord = when (kind) {
        WerewolfToolCallKind.Running -> labels.running
        WerewolfToolCallKind.Success -> labels.success
        WerewolfToolCallKind.Error -> labels.error
    }
    val headerA11yLabel = remember(statusWord, title, tool, duration) {
        buildList {
            add(statusWord)
            add(title)
            if (!tool.isNullOrEmpty()) add(tool)
            if (!duration.isNullOrEmpty()) add(duration)
        }.joinToString(", ")
    }
    val stateDesc = if (isOpen) strings.expanded else strings.collapsed

    val rootShape = werewolfCornerShape(style.rootRadius)
    val headerShape = werewolfCornerShape(style.headerRadius)
    val payloadShape = werewolfCornerShape(style.payloadRadius)

    val chevronAngle by animateFloatAsState(
        targetValue = if (isOpen) (if (isRtl) -90f else 90f) else 0f,
        animationSpec = if (reduced) {
            snap()
        } else {
            tween(
                durationMillis = style.chevronTransitionDurationMs,
                easing = style.chevronTransitionEasing.toCubicBezierEasing(),
            )
        },
        label = "werewolfToolCallChevron",
    )

    val contentAlphaSpec = if (reduced) {
        snap()
    } else {
        tween<Float>(
            durationMillis = style.contentTransitionDurationMs,
            easing = style.contentTransitionEasing.toCubicBezierEasing(),
        )
    }
    val contentSizeSpec = if (reduced) {
        snap()
    } else {
        tween<IntSize>(
            durationMillis = style.contentTransitionDurationMs,
            easing = style.contentTransitionEasing.toCubicBezierEasing(),
        )
    }
    val contentExitAlphaSpec = rememberWerewolfExitSpec<Float>(reduced, style.contentTransitionDurationMs)
    val contentExitSizeSpec = rememberWerewolfExitSpec<IntSize>(reduced, style.contentTransitionDurationMs)

    val titleStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.titleFontSize,
        fontWeight = werewolfFontWeight(style.titleFontWeight),
        color = style.titleColor,
    )
    val toolStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Mono),
        fontSize = style.toolFontSize,
        color = style.toolColor,
    )
    val durationStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Mono),
        fontSize = style.durationFontSize,
        color = style.durationColor,
        fontFeatureSettings = "tnum",
    )
    val labelStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.labelFontSize,
        fontWeight = werewolfFontWeight(style.labelFontWeight),
        color = style.labelColor,
    )
    val contentTextStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.contentFontSize,
        color = style.contentColor,
    )

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(rootShape)
            .background(style.rootBackgroundColor, rootShape)
            .border(style.rootBorderWidth, style.rootBorderColor, rootShape),
    ) {
        val headerContent: @Composable () -> Unit = {
            Box(
                modifier = Modifier
                    .size(t.sizeIconMd)
                    .clearAndSetSemantics {},
                contentAlignment = Alignment.Center,
            ) {
                when (kind) {
                    WerewolfToolCallKind.Running -> {
                        CompositionLocalProvider(LocalWerewolfContentColor provides style.statusColor) {
                            WerewolfSpinnerArc(size = t.sizeIconMd)
                        }
                    }
                    WerewolfToolCallKind.Success -> {
                        Image(
                            imageVector = icons.circleCheck,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(style.statusColor),
                            modifier = Modifier.size(t.sizeIconMd),
                        )
                    }
                    WerewolfToolCallKind.Error -> {
                        Image(
                            imageVector = icons.alertTriangle,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(style.statusColor),
                            modifier = Modifier.size(t.sizeIconMd),
                        )
                    }
                }
            }

            if (stackedHeader) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clearAndSetSemantics {},
                    verticalArrangement = Arrangement.spacedBy(t.spacing2xs),
                ) {
                    BasicText(
                        text = title,
                        style = titleStyle,
                    )
                    if (!tool.isNullOrEmpty()) {
                        BasicText(
                            text = tool,
                            style = toolStyle,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            } else {
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .clearAndSetSemantics {},
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(style.headerGap),
                ) {
                    BasicText(
                        text = title,
                        style = titleStyle,
                    )
                    if (!tool.isNullOrEmpty()) {
                        BasicText(
                            text = tool,
                            style = toolStyle,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f, fill = false),
                        )
                    }
                }
            }

            if (!duration.isNullOrEmpty() || expandable) {
                Row(
                    modifier = Modifier.clearAndSetSemantics {},
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(style.headerGap),
                ) {
                    if (!duration.isNullOrEmpty()) {
                        BasicText(text = duration, style = durationStyle)
                    }
                    if (expandable) {
                        Image(
                            imageVector = icons.chevronEnd,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(style.chevronColor),
                            modifier = Modifier
                                .size(t.sizeIconMd)
                                .graphicsLayer { rotationZ = chevronAngle },
                        )
                    }
                }
            }
        }

        if (expandable) {
            val interactions = remember { MutableInteractionSource() }
            val hovered by interactions.collectIsHoveredAsState()
            val pressed by interactions.collectIsPressedAsState()
            val focused by interactions.collectIsFocusedAsState()
            val overlayColor = when {
                pressed -> style.headerPressedOverlay
                hovered -> style.headerHoverOverlay
                else -> Color.Transparent
            }
            val overlayActive = pressed || hovered

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .werewolfHitArea()
                    .werewolfOverlay(overlayColor, headerShape, active = overlayActive)
                    .werewolfFocusRing(visible = focused, shape = headerShape, inside = true)
                    .hoverable(interactionSource = interactions)
                    .clickable(
                        role = Role.Button,
                        interactionSource = interactions,
                        indication = null,
                    ) {
                        val next = !isOpen
                        if (open == null) storedOpen = next
                        onOpenChange?.invoke(next)
                    }
                    .semantics(mergeDescendants = true) {
                        contentDescription = headerA11yLabel
                        stateDescription = stateDesc
                    }
                    .heightIn(min = style.headerMinHeight)
                    .padding(horizontal = style.headerPaddingInline, vertical = style.headerPaddingBlock),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(style.headerGap),
            ) {
                headerContent()
            }
        } else {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics(mergeDescendants = true) {
                        contentDescription = headerA11yLabel
                    }
                    .heightIn(min = style.headerMinHeight)
                    .padding(horizontal = style.headerPaddingInline, vertical = style.headerPaddingBlock),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(style.headerGap),
            ) {
                headerContent()
            }
        }

        AnimatedVisibility(
            visible = isOpen,
            enter = if (reduced) {
                fadeIn(animationSpec = contentAlphaSpec)
            } else {
                fadeIn(animationSpec = contentAlphaSpec) + expandVertically(animationSpec = contentSizeSpec)
            },
            exit = if (reduced) {
                fadeOut(animationSpec = contentExitAlphaSpec)
            } else {
                fadeOut(animationSpec = contentExitAlphaSpec) + shrinkVertically(animationSpec = contentExitSizeSpec)
            },
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(style.bodyBorderTopWidth)
                        .background(style.bodyBorderColor),
                )
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(style.bodyPadding),
                    verticalArrangement = Arrangement.spacedBy(style.bodyGap),
                ) {
                    if (input != null) {
                        WerewolfToolCallPayloadSection(
                            label = labels.input,
                            text = input,
                            labelStyle = labelStyle,
                            payloadStyle = TextStyle(
                                fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                fontSize = style.payloadFontSize,
                                color = style.payloadTextColor,
                            ),
                            backgroundColor = style.payloadBackgroundColor,
                            borderColor = style.payloadBorderColor,
                            borderWidth = style.payloadBorderWidth,
                            paddingInline = style.payloadPaddingInline,
                            paddingBlock = style.payloadPaddingBlock,
                            shape = payloadShape,
                            sectionGap = t.spacingXs,
                        )
                    }
                    if (output != null) {
                        WerewolfToolCallPayloadSection(
                            label = labels.output,
                            text = output,
                            labelStyle = labelStyle,
                            payloadStyle = TextStyle(
                                fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                fontSize = style.payloadFontSize,
                                color = style.outputPayloadTextColor,
                            ),
                            backgroundColor = style.outputPayloadBackgroundColor,
                            borderColor = style.outputPayloadBorderColor,
                            borderWidth = style.payloadBorderWidth,
                            paddingInline = style.payloadPaddingInline,
                            paddingBlock = style.payloadPaddingBlock,
                            shape = payloadShape,
                            sectionGap = t.spacingXs,
                        )
                    }
                    if (content != null) {
                        CompositionLocalProvider(
                            LocalWerewolfContentColor provides style.contentColor,
                            LocalWerewolfTextStyle provides contentTextStyle,
                        ) {
                            content()
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun WerewolfToolCallPayloadSection(
    label: String,
    text: String,
    labelStyle: TextStyle,
    payloadStyle: TextStyle,
    backgroundColor: Color,
    borderColor: Color,
    borderWidth: Dp,
    paddingInline: Dp,
    paddingBlock: Dp,
    shape: Shape,
    sectionGap: Dp,
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(sectionGap),
    ) {
        BasicText(text = label, style = labelStyle)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(backgroundColor, shape)
                .border(borderWidth, borderColor, shape)
                .padding(horizontal = paddingInline, vertical = paddingBlock),
        ) {
            BasicText(text = text, style = payloadStyle)
        }
    }
}
