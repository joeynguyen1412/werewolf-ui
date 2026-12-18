// Generated file, must not be edited by hand. Source: components/data-trend.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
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
        WerewolfDataTrendSize.Sm -> t.heading2Weight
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
    // werewolf:property=content.color
    val contentColor: Color = when (trend) {
        // werewolf:trend=up
        WerewolfDataTrendTrend.Up -> t.colorTextSuccess
        // werewolf:trend=down
        WerewolfDataTrendTrend.Down -> t.colorTextDanger
        // werewolf:trend=flat
        WerewolfDataTrendTrend.Flat -> t.colorTextSecondary
    }
    // werewolf:property=content.font-size
    val contentFontSize = t.fontSizeSm
    // werewolf:property=content.gap
    val contentGap = t.spacingXs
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
    val glyphHeight = t.sizeIconSm
    // werewolf:property=glyph.width
    val glyphWidth = t.sizeIconSm
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides labelColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Column(
            modifier = modifier,
            verticalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterVertically),
            horizontalAlignment = Alignment.Start,
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(labelGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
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
                    style = TextStyle(
                        color = LocalWerewolfContentColor.current,
                        fontSize = labelFontSize,
                    ),
                )
            }
            BasicText(
                text = value,
                style = TextStyle(
                    fontFeatureSettings = "tnum",
                    color = valueColor,
                    fontSize = valueFontSize,
                    fontWeight = werewolfFontWeight(valueFontWeight),
                    lineHeight = valueLineHeight,
                ),
            )
            if (trend == WerewolfDataTrendTrend.Up) {
                Row(
                    modifier = Modifier
                        .clearAndSetSemantics { contentDescription = listOf(upLabel, change).joinToString(" ") },
                    horizontalArrangement = Arrangement.spacedBy(contentGap, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides contentColor) {
                        Image(
                            imageVector = LocalWerewolfIcons.current.arrowUp,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(glyphColor),
                            modifier = Modifier.size(width = glyphWidth, height = glyphHeight),
                        )
                        BasicText(
                            text = change,
                            style = TextStyle(
                                color = LocalWerewolfContentColor.current,
                            ),
                        )
                    }
                }
            }
            if (trend == WerewolfDataTrendTrend.Down) {
                Row(
                    modifier = Modifier
                        .clearAndSetSemantics { contentDescription = listOf(downLabel, change).joinToString(" ") },
                    horizontalArrangement = Arrangement.spacedBy(contentGap, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides contentColor) {
                        Image(
                            imageVector = LocalWerewolfIcons.current.arrowDown,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(glyphColor),
                            modifier = Modifier.size(width = glyphWidth, height = glyphHeight),
                        )
                        BasicText(
                            text = change,
                            style = TextStyle(
                                color = LocalWerewolfContentColor.current,
                            ),
                        )
                    }
                }
            }
            if (trend == WerewolfDataTrendTrend.Flat) {
                Row(
                    modifier = Modifier
                        .clearAndSetSemantics { contentDescription = listOf(flatLabel, change).joinToString(" ") },
                    horizontalArrangement = Arrangement.spacedBy(contentGap, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides contentColor) {
                        Image(
                            imageVector = LocalWerewolfIcons.current.minus,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(glyphColor),
                            modifier = Modifier.size(width = glyphWidth, height = glyphHeight),
                        )
                        BasicText(
                            text = change,
                            style = TextStyle(
                                color = LocalWerewolfContentColor.current,
                            ),
                        )
                    }
                }
            }
            if (comparison.isNotEmpty()) {
                BasicText(
                    text = comparison,
                    style = TextStyle(
                        color = descriptionColor,
                        fontSize = descriptionFontSize,
                    ),
                )
            }
        }
    }
}
