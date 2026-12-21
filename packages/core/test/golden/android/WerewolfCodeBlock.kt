// Generated file, must not be edited by hand. Source: components/code-block.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfCodeBlockSize {
    Sm,
    Md,
    Lg,
}

enum class WerewolfCodeBlockVariant {
    Default,
    Surface,
    Plain,
}

@Composable
fun WerewolfCodeBlock(
    code: String,
    modifier: Modifier = Modifier,
    language: String = "",
    filename: String = "",
    size: WerewolfCodeBlockSize = WerewolfCodeBlockSize.Md,
    variant: WerewolfCodeBlockVariant = WerewolfCodeBlockVariant.Default,
    showLineNumbers: Boolean = false,
    startLine: Int = 1,
    showCopyButton: Boolean = true,
    copyLabel: String = LocalWerewolfStrings.current.copyCode,
    onCopy: () -> Unit = {},
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfCodeBlockVariant.Default -> t.colorBackgroundSunken
        // werewolf:variant=surface
        WerewolfCodeBlockVariant.Surface -> t.colorBackgroundSurface
        // werewolf:variant=plain
        WerewolfCodeBlockVariant.Plain -> null
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfCodeBlockVariant.Default -> t.colorBorder
        // werewolf:variant=surface
        WerewolfCodeBlockVariant.Surface -> t.colorBorder
        // werewolf:variant=plain
        WerewolfCodeBlockVariant.Plain -> null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius: Dp? = when (variant) {
        // werewolf:variant=default
        WerewolfCodeBlockVariant.Default -> t.radiusContainer
        // werewolf:variant=surface
        WerewolfCodeBlockVariant.Surface -> t.radiusContainer
        // werewolf:variant=plain
        WerewolfCodeBlockVariant.Plain -> null
    }
    // werewolf:property=root.border-width
    val rootBorderWidth: Dp? = when (variant) {
        // werewolf:variant=default
        WerewolfCodeBlockVariant.Default -> t.borderWidth
        // werewolf:variant=surface
        WerewolfCodeBlockVariant.Surface -> t.borderWidth
        // werewolf:variant=plain
        WerewolfCodeBlockVariant.Plain -> null
    }
    // werewolf:property=root.color
    val rootColor = t.colorTextPrimary
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilyMono
    // werewolf:property=root.font-size
    val rootFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfCodeBlockSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfCodeBlockSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfCodeBlockSize.Lg -> t.fontSizeMd
    }
    // werewolf:property=root.line-height
    val rootLineHeight: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfCodeBlockSize.Sm -> t.lineHeightXs
        // werewolf:size=md
        WerewolfCodeBlockSize.Md -> t.lineHeightSm
        // werewolf:size=lg
        WerewolfCodeBlockSize.Lg -> t.lineHeightMd
    }
    // werewolf:property=header.border-bottom-width
    val headerBorderBottomWidth = t.borderWidth
    // werewolf:property=header.border-color
    val headerBorderColor = t.colorBorder
    // werewolf:property=header.font-family
    val headerFontFamily = t.fontFamilySans
    // werewolf:property=header.gap
    val headerGap = t.spacingSm
    // werewolf:property=header.padding-block
    val headerPaddingBlock: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCodeBlockSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfCodeBlockSize.Md -> t.spacingXs
        // werewolf:size=lg
        WerewolfCodeBlockSize.Lg -> t.spacingSm
    }
    // werewolf:property=name.color
    val nameColor = t.colorTextPrimary
    // werewolf:property=name.font-family
    val nameFontFamily = t.fontFamilyMono
    // werewolf:property=name.font-size
    val nameFontSize = t.fontSizeXs
    // werewolf:property=name.font-weight
    val nameFontWeight = t.fontWeightMedium
    // werewolf:property=label.color
    val labelColor = t.colorTextSecondary
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeXs
    // werewolf:property=actions.gap
    val actionsGap = t.spacing2xs
    // werewolf:property=copyIcon.color
    val copyIconColor = t.colorIconSecondary
    // werewolf:property=copyIcon.height
    val copyIconHeight = t.sizeIconMd
    // werewolf:property=copyIcon.width
    val copyIconWidth = t.sizeIconMd
    // werewolf:property=content.border-radius
    val contentBorderRadius = t.radiusInner
    // werewolf:property=content.padding-block
    val contentPaddingBlock: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCodeBlockSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfCodeBlockSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfCodeBlockSize.Lg -> t.spacingLg
    }
    // werewolf:property=line.gap
    val lineGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCodeBlockSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfCodeBlockSize.Md -> t.spacingLg
        // werewolf:size=lg
        WerewolfCodeBlockSize.Lg -> t.spacingLg
    }
    // werewolf:property=line.padding-inline
    val linePaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCodeBlockSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfCodeBlockSize.Md -> t.spacingLg
        // werewolf:size=lg
        WerewolfCodeBlockSize.Lg -> t.spacingXl
    }
    // werewolf:property=lineNumber.color
    val lineNumberColor = t.colorTextSecondary
    val rootShape = werewolfCornerShape(rootBorderRadius ?: 0.dp)
    val headerShape = RectangleShape
    val fonts = LocalWerewolfFonts.current
    val trimmed = if (code.endsWith("\n")) code.dropLast(1) else code
    val lines = trimmed.split("\n")
    val hasHeader = filename.isNotEmpty() || language.isNotEmpty()
    val lastNumber = startLine + (lines.size - 1).coerceAtLeast(0)
    val numberTemplate = "0".repeat(lastNumber.toString().length)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(rootBackgroundColor ?: Color.Transparent, rootShape)
            .clip(rootShape)
            .then(if (rootBorderWidth != null) Modifier.border(rootBorderWidth, rootBorderColor ?: Color.Transparent, rootShape) else Modifier),
    ) {
        if (hasHeader) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(
                        start = linePaddingInline,
                        end = if (showCopyButton) (if (size == WerewolfCodeBlockSize.Lg) t.spacingSm else t.spacingXs) else linePaddingInline,
                        top = headerPaddingBlock,
                        bottom = headerPaddingBlock,
                    ),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(headerGap),
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(headerGap),
                ) {
                    if (filename.isNotEmpty()) {
                        BasicText(
                            text = filename,
                            modifier = Modifier.weight(1f, fill = false),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            style = TextStyle(
                                color = nameColor,
                                fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                fontSize = nameFontSize,
                                fontWeight = werewolfFontWeight(nameFontWeight),
                            ),
                        )
                    }
                    if (language.isNotEmpty()) {
                        BasicText(
                            text = language,
                            maxLines = 1,
                            style = TextStyle(
                                color = labelColor,
                                fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                                fontSize = labelFontSize,
                            ),
                        )
                    }
                }
                if (showCopyButton) {
                    Box(
                        modifier = Modifier
                            .semantics { contentDescription = copyLabel }
                            .clickable(role = Role.Button, onClick = onCopy)
                            .werewolfHitArea(),
                        contentAlignment = Alignment.Center,
                    ) {
                        Image(
                            imageVector = LocalWerewolfIcons.current.copy,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(copyIconColor),
                            modifier = Modifier.size(width = copyIconWidth, height = copyIconHeight),
                        )
                    }
                }
            }
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(headerBorderBottomWidth)
                    .background(headerBorderColor),
            )
        }
        Box(modifier = Modifier.fillMaxWidth()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
            ) {
                Column(
                    modifier = Modifier
                        .padding(vertical = contentPaddingBlock)
                        .padding(end = if (!hasHeader && showCopyButton) t.sizeIconMd + t.spacingLg + t.spacingLg else 0.dp),
                ) {
                    lines.forEachIndexed { index, lineText ->
                        Row(
                            modifier = Modifier.padding(horizontal = linePaddingInline),
                            horizontalArrangement = Arrangement.spacedBy(lineGap),
                        ) {
                            if (showLineNumbers) {
                                Box(
                                    modifier = Modifier.clearAndSetSemantics {},
                                    contentAlignment = Alignment.CenterEnd,
                                ) {
                                    BasicText(
                                        text = numberTemplate,
                                        modifier = Modifier.alpha(0f),
                                        style = TextStyle(
                                            fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                            fontSize = rootFontSize,
                                            lineHeight = rootLineHeight,
                                            fontFeatureSettings = "tnum",
                                        ),
                                    )
                                    BasicText(
                                        text = "${startLine + index}",
                                        style = TextStyle(
                                            color = lineNumberColor,
                                            fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                            fontSize = rootFontSize,
                                            lineHeight = rootLineHeight,
                                            fontFeatureSettings = "tnum",
                                        ),
                                    )
                                }
                            }
                            BasicText(
                                text = lineText.ifEmpty { " " },
                                softWrap = false,
                                style = TextStyle(
                                    color = rootColor,
                                    fontFamily = fonts.resolve(WerewolfFontRole.Mono),
                                    fontSize = rootFontSize,
                                    lineHeight = rootLineHeight,
                                ),
                            )
                        }
                    }
                }
            }
            if (!hasHeader && showCopyButton) {
                Box(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(t.spacingXs),
                ) {
                    Box(
                        modifier = Modifier
                            .semantics { contentDescription = copyLabel }
                            .clickable(role = Role.Button, onClick = onCopy)
                            .werewolfHitArea(),
                        contentAlignment = Alignment.Center,
                    ) {
                        Image(
                            imageVector = LocalWerewolfIcons.current.copy,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(copyIconColor),
                            modifier = Modifier.size(width = copyIconWidth, height = copyIconHeight),
                        )
                    }
                }
            }
        }
    }
}
