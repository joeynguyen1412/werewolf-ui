// Generated file, must not be edited by hand. Source: components/progress.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.progressSemantics
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfMeter
import dev.werewolfui.runtime.WerewolfMeterForm
import dev.werewolfui.runtime.WerewolfMeterText
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfProgressSize {
    Sm,
    Md,
}

enum class WerewolfProgressVariant {
    Bar,
    Circle,
    Semicircle,
}

@Composable
fun WerewolfProgress(
    modifier: Modifier = Modifier,
    max: Float = 100f,
    showValue: Boolean = false,
    size: WerewolfProgressSize = WerewolfProgressSize.Md,
    value: Float? = null,
    variant: WerewolfProgressVariant = WerewolfProgressVariant.Bar,
    label: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val progressFraction: Float? = value?.let { if (max > 0f) (it / max).coerceIn(0f, 1f) else 0f }
    // werewolf:property=wrapper.gap
    val wrapperGap = t.spacingXs
    // werewolf:property=header.gap
    val headerGap = t.spacingSm
    // werewolf:property=label.color
    val labelColor = t.colorTextPrimary
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.font-weight
    val labelFontWeight = t.fontWeightMedium
    // werewolf:property=value.color
    val valueColor = t.colorTextSecondary
    // werewolf:property=value.font-family
    val valueFontFamily = t.fontFamilySans
    // werewolf:property=value.font-size
    val valueFontSize = t.fontSizeSm
    // werewolf:property=track.background-color
    val trackBackgroundColor: Color? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.colorBackgroundTrack
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=track.border-radius
    val trackBorderRadius: Dp? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.radiusFull
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=track.border-width
    val trackBorderWidth: Dp? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.borderWidth
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=track.gap
    val trackGap = t.spacingXs
    // werewolf:property=track.height
    val trackHeight = t.spacingMd
    // werewolf:property=track.inset-shadow
    val trackInsetShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.shadowInset
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=track.padding
    val trackPadding: Dp? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.spacing2xs
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=track.stroke
    val trackStroke: Color? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> null
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> t.colorBorder
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> t.colorBorder
    }
    // werewolf:property=track.width
    val trackWidth: Dp? = when (size) {
        // werewolf:size=sm
        WerewolfProgressSize.Sm -> when (variant) {
            // werewolf:variant=bar
            WerewolfProgressVariant.Bar -> null
            // werewolf:variant=circle
            WerewolfProgressVariant.Circle -> t.spacing4xl + t.spacingLg
            // werewolf:variant=semicircle
            WerewolfProgressVariant.Semicircle -> t.spacing4xl + t.spacingLg
        }
        // werewolf:size=md
        WerewolfProgressSize.Md -> when (variant) {
            // werewolf:variant=bar
            WerewolfProgressVariant.Bar -> null
            // werewolf:variant=circle
            WerewolfProgressVariant.Circle -> t.spacing5xl + t.spacingLg
            // werewolf:variant=semicircle
            WerewolfProgressVariant.Semicircle -> t.spacing5xl + t.spacingLg
        }
    }
    // werewolf:property=indicator.background-color
    val indicatorBackgroundColor: Color? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.colorAccentDeep
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=indicator.border-radius
    val indicatorBorderRadius: Dp? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.radiusFull
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=indicator.box-shadow
    val indicatorBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.shadowGlowAccent
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> null
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> null
    }
    // werewolf:property=indicator.stroke
    val indicatorStroke: Color? = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> null
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> t.colorAccent
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> t.colorAccent
    }
    // werewolf:property=indicator.transition-duration
    val indicatorTransitionDuration: Int = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.durationSeatMs
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> t.durationMediumMs
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> t.durationMediumMs
    }
    // werewolf:property=indicator.transition-timing-function
    val indicatorTransitionTimingFunction: WerewolfEasing = when (variant) {
        // werewolf:variant=bar
        WerewolfProgressVariant.Bar -> t.easeSeat
        // werewolf:variant=circle
        WerewolfProgressVariant.Circle -> t.easeStandard
        // werewolf:variant=semicircle
        WerewolfProgressVariant.Semicircle -> t.easeStandard
    }
    val trackShape = CircleShape
    val indicatorShape = CircleShape
    Column(
        modifier = modifier
            .semantics(mergeDescendants = true) {}
            .then(if (progressFraction != null) Modifier.progressSemantics(progressFraction) else Modifier.progressSemantics()),
        verticalArrangement = Arrangement.spacedBy(wrapperGap, Alignment.CenterVertically),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (label != null || (variant == WerewolfProgressVariant.Bar && showValue && progressFraction != null)) {
            Row(
                modifier = Modifier
                    .fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(headerGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize, fontWeight = werewolfFontWeight(labelFontWeight)),
                    LocalWerewolfContentColor provides labelColor,
                ) {
                    label?.invoke()
                }
                Spacer(Modifier.weight(1f))
                if (variant == WerewolfProgressVariant.Bar) {
                    Row(
                        horizontalArrangement = Arrangement.Start,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        if (showValue) {
                            if (progressFraction != null) {
                                BasicText(
                                    text = WerewolfMeterText.percent(progressFraction),
                                    modifier = Modifier.semantics { hideFromAccessibility() },
                                    style = LocalWerewolfTextStyle.current.copy(
                                        fontFeatureSettings = "tnum",
                                        color = valueColor,
                                        fontFamily = LocalWerewolfFonts.current.resolve(
                                            when (valueFontFamily) {
                                                t.fontFamilySans -> WerewolfFontRole.Sans
                                                else -> WerewolfFontRole.Mono
                                            },
                                        ),
                                        fontSize = valueFontSize,
                                    ),
                                )
                            }
                        }
                    }
                }
            }
        }
        if (variant == WerewolfProgressVariant.Bar) {
            WerewolfMeter(
                form = WerewolfMeterForm.Bar,
                fraction = progressFraction,
                trackColor = trackStroke ?: trackBackgroundColor ?: Color.Transparent,
                indicatorColor = indicatorStroke ?: indicatorBackgroundColor ?: Color.Transparent,
                thickness = trackHeight,
                gap = trackGap,
                diameter = (trackWidth ?: 0.dp),
                durationMs = indicatorTransitionDuration,
                easing = indicatorTransitionTimingFunction,
                trackShadow = trackInsetShadow,
                glow = indicatorBoxShadow,
                inset = (trackBorderWidth ?: 0.dp) + (trackPadding ?: 0.dp),
                pulseMs = t.durationLoopMs,
            )
        }
        if (variant == WerewolfProgressVariant.Circle) {
            Box(
                contentAlignment = Alignment.Center,
            ) {
                WerewolfMeter(
                    form = WerewolfMeterForm.Ring,
                    fraction = progressFraction,
                    trackColor = trackStroke ?: trackBackgroundColor ?: Color.Transparent,
                    indicatorColor = indicatorStroke ?: indicatorBackgroundColor ?: Color.Transparent,
                    thickness = trackHeight,
                    gap = trackGap,
                    diameter = (trackWidth ?: 0.dp),
                    durationMs = indicatorTransitionDuration,
                    easing = indicatorTransitionTimingFunction,
                    pulseMs = t.durationLoopMs,
                )
                if (showValue) {
                    if (progressFraction != null) {
                        BasicText(
                            text = WerewolfMeterText.percent(progressFraction),
                            modifier = Modifier.semantics { hideFromAccessibility() },
                            style = LocalWerewolfTextStyle.current.copy(
                                fontFeatureSettings = "tnum",
                                color = valueColor,
                                fontFamily = LocalWerewolfFonts.current.resolve(
                                    when (valueFontFamily) {
                                        t.fontFamilySans -> WerewolfFontRole.Sans
                                        else -> WerewolfFontRole.Mono
                                    },
                                ),
                                fontSize = valueFontSize,
                            ),
                        )
                    }
                }
            }
        }
        if (variant == WerewolfProgressVariant.Semicircle) {
            Box(
                contentAlignment = Alignment.BottomCenter,
            ) {
                WerewolfMeter(
                    form = WerewolfMeterForm.HalfRing,
                    fraction = progressFraction,
                    trackColor = trackStroke ?: trackBackgroundColor ?: Color.Transparent,
                    indicatorColor = indicatorStroke ?: indicatorBackgroundColor ?: Color.Transparent,
                    thickness = trackHeight,
                    gap = trackGap,
                    diameter = (trackWidth ?: 0.dp),
                    durationMs = indicatorTransitionDuration,
                    easing = indicatorTransitionTimingFunction,
                    pulseMs = t.durationLoopMs,
                )
                if (showValue) {
                    if (progressFraction != null) {
                        BasicText(
                            text = WerewolfMeterText.percent(progressFraction),
                            modifier = Modifier.semantics { hideFromAccessibility() },
                            style = LocalWerewolfTextStyle.current.copy(
                                fontFeatureSettings = "tnum",
                                color = valueColor,
                                fontFamily = LocalWerewolfFonts.current.resolve(
                                    when (valueFontFamily) {
                                        t.fontFamilySans -> WerewolfFontRole.Sans
                                        else -> WerewolfFontRole.Mono
                                    },
                                ),
                                fontSize = valueFontSize,
                            ),
                        )
                    }
                }
            }
        }
    }
}
