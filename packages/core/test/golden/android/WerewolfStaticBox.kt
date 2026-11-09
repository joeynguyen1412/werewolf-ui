// Generated file, must not be edited by hand. Source: components/static-box.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFontWeight

enum class WerewolfStaticBoxVariant {
    Neutral,
    Accent,
}

private data class WerewolfStaticBoxStyle(
    val rootShape: Shape,
    val rootHeight: Dp,
    val rootMinWidth: Dp,
    val rootBackgroundColor: Color,
    val rootPaddingInline: Dp,
    val labelColor: Color,
    val labelFontFamily: String,
    val labelFontSize: TextUnit,
    val labelFontWeight: Float,
)

@Composable
fun WerewolfStaticBox(
    label: String,
    modifier: Modifier = Modifier,
    variant: WerewolfStaticBoxVariant = WerewolfStaticBoxVariant.Neutral,
) {
    val t = LocalWerewolf.current
    val style = when (variant) {
        // werewolf:branch state=default variant=neutral
        WerewolfStaticBoxVariant.Neutral -> WerewolfStaticBoxStyle(
            rootShape = RoundedCornerShape(t.radiusElement),
            rootHeight = t.sizeInlineMd,
            rootMinWidth = t.sizeInlineMd / 2,
            rootBackgroundColor = t.colorBackgroundSurface,
            rootPaddingInline = t.spacingMd,
            labelColor = t.colorTextPrimary,
            labelFontFamily = t.fontFamilySans,
            labelFontSize = t.fontSizeSm,
            labelFontWeight = t.fontWeightMedium,
        )
        // werewolf:branch state=default variant=accent
        WerewolfStaticBoxVariant.Accent -> WerewolfStaticBoxStyle(
            rootShape = RoundedCornerShape(t.radiusElement),
            rootHeight = t.sizeInlineMd,
            rootMinWidth = t.sizeInlineMd / 2,
            rootBackgroundColor = t.colorAccent,
            rootPaddingInline = t.spacingMd,
            labelColor = t.colorTextOnAccent,
            labelFontFamily = t.fontFamilySans,
            labelFontSize = t.fontSizeSm,
            labelFontWeight = t.fontWeightMedium,
        )
    }
    CompositionLocalProvider(LocalWerewolfContentColor provides style.labelColor) {
        Row(
            modifier = modifier
                .height(style.rootHeight)
                .widthIn(min = style.rootMinWidth)
                .background(style.rootBackgroundColor, style.rootShape)
                .padding(start = style.rootPaddingInline, end = style.rootPaddingInline),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BasicText(
                text = label,
                style = TextStyle(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (style.labelFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = style.labelFontSize,
                    fontWeight = werewolfFontWeight(style.labelFontWeight),
                ),
            )
        }
    }
}
