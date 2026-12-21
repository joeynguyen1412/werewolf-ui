// Generated file, must not be edited by hand. Source: components/metadata.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole

enum class WerewolfMetadataOrientation {
    Horizontal,
    Vertical,
}

@Composable
fun WerewolfMetadata(
    modifier: Modifier = Modifier,
    orientation: WerewolfMetadataOrientation = WerewolfMetadataOrientation.Horizontal,
    label: @Composable () -> Unit,
    leadingIcon: (@Composable () -> Unit)? = null,
    value: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.column-gap
    val rootColumnGap: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfMetadataOrientation.Horizontal -> t.spacingLg
        // werewolf:orientation=vertical
        WerewolfMetadataOrientation.Vertical -> null
    }
    // werewolf:property=root.gap
    val rootGap: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfMetadataOrientation.Horizontal -> null
        // werewolf:orientation=vertical
        WerewolfMetadataOrientation.Vertical -> t.spacingLg
    }
    // werewolf:property=label.color
    val labelColor = t.colorTextSecondary
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.gap
    val labelGap = t.spacingXs
    // werewolf:property=label.min-height
    val labelMinHeight: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfMetadataOrientation.Horizontal -> t.sizeElementSm
        // werewolf:orientation=vertical
        WerewolfMetadataOrientation.Vertical -> null
    }
    // werewolf:property=icon.color
    val iconColor = t.colorIconSecondary
    // werewolf:property=value.color
    val valueColor = t.colorTextPrimary
    // werewolf:property=value.font-family
    val valueFontFamily = t.fontFamilySans
    // werewolf:property=value.font-size
    val valueFontSize = t.fontSizeSm
    // werewolf:property=value.gap
    val valueGap = t.spacingSm
    // werewolf:property=value.min-height
    val valueMinHeight: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfMetadataOrientation.Horizontal -> t.sizeElementSm
        // werewolf:orientation=vertical
        WerewolfMetadataOrientation.Vertical -> null
    }
    // werewolf:property=item.gap
    val itemGap: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfMetadataOrientation.Horizontal -> null
        // werewolf:orientation=vertical
        WerewolfMetadataOrientation.Vertical -> t.spacingXs
    }
    CompositionLocalProvider(LocalWerewolfContentColor provides labelColor) {
        Row(
            modifier = modifier,
            horizontalArrangement = Arrangement.spacedBy((rootColumnGap ?: 0.dp), Alignment.Start),
            verticalAlignment = Alignment.Top,
        ) {
            if (orientation == WerewolfMetadataOrientation.Horizontal) {
                Row(
                    modifier = Modifier
                        .then(if (labelMinHeight != null) Modifier.heightIn(min = labelMinHeight) else Modifier),
                    horizontalArrangement = Arrangement.spacedBy(labelGap, Alignment.Start),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CompositionLocalProvider(LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize)) {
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
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize),
                            LocalWerewolfContentColor provides labelColor,
                        ) {
                            label()
                        }
                    }
                }
            }
            if (orientation == WerewolfMetadataOrientation.Horizontal) {
                Row(
                    modifier = Modifier
                        .then(if (valueMinHeight != null) Modifier.heightIn(min = valueMinHeight) else Modifier),
                    horizontalArrangement = Arrangement.spacedBy(valueGap, Alignment.Start),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfContentColor provides valueColor,
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (valueFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = valueFontSize),
                    ) {
                        value()
                    }
                }
            }
            if (orientation == WerewolfMetadataOrientation.Vertical) {
                Column(
                    verticalArrangement = Arrangement.spacedBy((itemGap ?: 0.dp), Alignment.Top),
                    horizontalAlignment = Alignment.Start,
                ) {
                    Row(
                        modifier = Modifier
                            .then(if (labelMinHeight != null) Modifier.heightIn(min = labelMinHeight) else Modifier),
                        horizontalArrangement = Arrangement.spacedBy(labelGap, Alignment.Start),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CompositionLocalProvider(LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize)) {
                            if (leadingIcon != null) {
                                Box(
                                ) {
                                    CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                        leadingIcon()
                                    }
                                }
                            }
                            CompositionLocalProvider(
                                LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize),
                                LocalWerewolfContentColor provides labelColor,
                            ) {
                                label()
                            }
                        }
                    }
                    Row(
                        modifier = Modifier
                            .then(if (valueMinHeight != null) Modifier.heightIn(min = valueMinHeight) else Modifier),
                        horizontalArrangement = Arrangement.spacedBy(valueGap, Alignment.Start),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CompositionLocalProvider(
                            LocalWerewolfContentColor provides valueColor,
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (valueFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = valueFontSize),
                        ) {
                            value()
                        }
                    }
                }
            }
        }
    }
}
