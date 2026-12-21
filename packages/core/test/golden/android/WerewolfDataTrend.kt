// Generated file, must not be edited by hand. Source: components/data-trend.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFontWeight

enum class WerewolfDataTrendSize {
    Sm,
    Md,
    Lg,
}

enum class WerewolfDataTrendTrend {
    Up,
    Down,
    Flat,
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WerewolfDataTrend(
    change: String,
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    comparison: String = "",
    downLabel: String = LocalWerewolfStrings.current.trendDown,
    flatLabel: String = LocalWerewolfStrings.current.trendFlat,
    size: WerewolfDataTrendSize = WerewolfDataTrendSize.Md,
    trend: WerewolfDataTrendTrend = WerewolfDataTrendTrend.Up,
    upLabel: String = LocalWerewolfStrings.current.trendUp,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap = t.spacingXs
    // werewolf:property=label.color
    val labelColor = t.colorTextSecondary
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.gap
    val labelGap = t.spacingSm
    // werewolf:property=icon.color
    val iconColor = t.colorIconSecondary
    // werewolf:property=value.color
    val valueColor = t.colorTextPrimary
    // werewolf:property=value.font-size
    val valueFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfDataTrendSize.Sm -> t.heading2Size
        // werewolf:size=md
        WerewolfDataTrendSize.Md -> t.heading1Size
        // werewolf:size=lg
        WerewolfDataTrendSize.Lg -> t.displaySize
    }
    // werewolf:property=value.font-weight
    val valueFontWeight: Float = when (size) {
        // werewolf:size=sm
        WerewolfDataTrendSize.Sm -> t.fontWeightLight
        // werewolf:size=md
        WerewolfDataTrendSize.Md -> t.heading1Weight
        // werewolf:size=lg
        WerewolfDataTrendSize.Lg -> t.displayWeight
    }
    // werewolf:property=value.line-height
    val valueLineHeight: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfDataTrendSize.Sm -> t.heading2Leading
        // werewolf:size=md
        WerewolfDataTrendSize.Md -> t.heading1Leading
        // werewolf:size=lg
        WerewolfDataTrendSize.Lg -> t.displayLeading
    }
    // werewolf:property=content.background-color
    val contentBackgroundColor: Color = when (trend) {
        // werewolf:trend=up
        WerewolfDataTrendTrend.Up -> t.colorBackgroundSuccess
        // werewolf:trend=down
        WerewolfDataTrendTrend.Down -> t.colorBackgroundDanger
        // werewolf:trend=flat
        WerewolfDataTrendTrend.Flat -> t.colorBackgroundSunken
    }
    // werewolf:property=content.border-radius
    val contentBorderRadius = t.radiusFull
    // werewolf:property=content.color
    val contentColor: Color = when (trend) {
        // werewolf:trend=up
        WerewolfDataTrendTrend.Up -> t.colorTextSuccess
        // werewolf:trend=down
        WerewolfDataTrendTrend.Down -> t.colorTextDanger
        // werewolf:trend=flat
        WerewolfDataTrendTrend.Flat -> t.colorTextSecondary
    }
    // werewolf:property=content.font-family
    val contentFontFamily = t.fontFamilyMono
    // werewolf:property=content.font-size
    val contentFontSize = t.fontSizeSm
    // werewolf:property=content.gap
    val contentGap = t.spacingXs
    // werewolf:property=content.padding-inline
    val contentPaddingInline = t.spacingSm
    // werewolf:property=glyph.color
    val glyphColor: Color = when (trend) {
        // werewolf:trend=up
        WerewolfDataTrendTrend.Up -> t.colorTextSuccess
        // werewolf:trend=down
        WerewolfDataTrendTrend.Down -> t.colorTextDanger
        // werewolf:trend=flat
        WerewolfDataTrendTrend.Flat -> t.colorIconSecondary
    }
    // werewolf:property=glyph.height
    val glyphHeight = t.sizeIconMd
    // werewolf:property=glyph.width
    val glyphWidth = t.sizeIconMd
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    val contentShape = CircleShape
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides labelColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Column(
            modifier = modifier,
            verticalArrangement = Arrangement.spacedBy(rootGap, Alignment.Top),
            horizontalAlignment = Alignment.Start,
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(labelGap, Alignment.Start),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CompositionLocalProvider(LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontSize = labelFontSize)) {
                    if (leadingIcon != null) {
                        Box(
                            modifier = Modifier
                                .clearAndSetSemantics {},
                        ) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                leadingIcon()
                            }
                        }
                    }
                    BasicText(
                        text = label,
                        style = LocalWerewolfTextStyle.current.copy(
                            color = LocalWerewolfContentColor.current,
                            fontSize = labelFontSize,
                        ),
                    )
                }
            }
            BasicText(
                text = value,
                style = LocalWerewolfTextStyle.current.copy(
                    fontFeatureSettings = "tnum",
                    color = valueColor,
                    fontSize = valueFontSize,
                    fontWeight = werewolfFontWeight(valueFontWeight),
                    lineHeight = valueLineHeight,
                ),
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
                verticalArrangement = Arrangement.spacedBy(t.spacingXs),
                itemVerticalAlignment = Alignment.Top,
            ) {
                if (trend == WerewolfDataTrendTrend.Up) {
                    Row(
                        modifier = Modifier
                            .background(contentBackgroundColor, contentShape)
                            .padding(start = contentPaddingInline, end = contentPaddingInline)
                            .clearAndSetSemantics { contentDescription = listOf(upLabel, change).joinToString(" ") },
                        horizontalArrangement = Arrangement.spacedBy(contentGap, Alignment.Start),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CompositionLocalProvider(
                            LocalWerewolfContentColor provides contentColor,
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (contentFontFamily) { t.fontFamilyMono -> WerewolfFontRole.Mono; else -> WerewolfFontRole.Sans }), fontSize = contentFontSize),
                        ) {
                            Image(
                                imageVector = LocalWerewolfIcons.current.arrowUp,
                                contentDescription = null,
                                colorFilter = ColorFilter.tint(glyphColor),
                                modifier = Modifier.size(width = glyphWidth, height = glyphHeight),
                            )
                            BasicText(
                                text = change,
                                style = LocalWerewolfTextStyle.current.copy(
                                    fontFeatureSettings = "tnum",
                                    color = LocalWerewolfContentColor.current,
                                ),
                            )
                        }
                    }
                }
                if (trend == WerewolfDataTrendTrend.Down) {
                    Row(
                        modifier = Modifier
                            .background(contentBackgroundColor, contentShape)
                            .padding(start = contentPaddingInline, end = contentPaddingInline)
                            .clearAndSetSemantics { contentDescription = listOf(downLabel, change).joinToString(" ") },
                        horizontalArrangement = Arrangement.spacedBy(contentGap, Alignment.Start),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CompositionLocalProvider(
                            LocalWerewolfContentColor provides contentColor,
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (contentFontFamily) { t.fontFamilyMono -> WerewolfFontRole.Mono; else -> WerewolfFontRole.Sans }), fontSize = contentFontSize),
                        ) {
                            Image(
                                imageVector = LocalWerewolfIcons.current.arrowDown,
                                contentDescription = null,
                                colorFilter = ColorFilter.tint(glyphColor),
                                modifier = Modifier.size(width = glyphWidth, height = glyphHeight),
                            )
                            BasicText(
                                text = change,
                                style = LocalWerewolfTextStyle.current.copy(
                                    fontFeatureSettings = "tnum",
                                    color = LocalWerewolfContentColor.current,
                                ),
                            )
                        }
                    }
                }
                if (trend == WerewolfDataTrendTrend.Flat) {
                    Row(
                        modifier = Modifier
                            .background(contentBackgroundColor, contentShape)
                            .padding(start = contentPaddingInline, end = contentPaddingInline)
                            .clearAndSetSemantics { contentDescription = listOf(flatLabel, change).joinToString(" ") },
                        horizontalArrangement = Arrangement.spacedBy(contentGap, Alignment.Start),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CompositionLocalProvider(
                            LocalWerewolfContentColor provides contentColor,
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (contentFontFamily) { t.fontFamilyMono -> WerewolfFontRole.Mono; else -> WerewolfFontRole.Sans }), fontSize = contentFontSize),
                        ) {
                            Image(
                                imageVector = LocalWerewolfIcons.current.minus,
                                contentDescription = null,
                                colorFilter = ColorFilter.tint(glyphColor),
                                modifier = Modifier.size(width = glyphWidth, height = glyphHeight),
                            )
                            BasicText(
                                text = change,
                                style = LocalWerewolfTextStyle.current.copy(
                                    fontFeatureSettings = "tnum",
                                    color = LocalWerewolfContentColor.current,
                                ),
                            )
                        }
                    }
                }
                if (comparison.isNotEmpty()) {
                    BasicText(
                        text = comparison,
                        style = LocalWerewolfTextStyle.current.copy(
                            color = descriptionColor,
                            fontSize = descriptionFontSize,
                        ),
                    )
                }
            }
        }
    }
}
