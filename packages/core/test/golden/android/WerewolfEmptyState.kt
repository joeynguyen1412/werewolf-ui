// Generated file, must not be edited by hand. Source: components/empty-state.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFontWeight


@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WerewolfEmptyState(
    modifier: Modifier = Modifier,
    action: (@Composable () -> Unit)? = null,
    description: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    title: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap = t.spacingLg
    // werewolf:property=root.padding
    val rootPadding = t.spacing2xl
    // werewolf:property=icon.color
    val iconColor = t.colorIconSecondary
    // werewolf:property=title.color
    val titleColor = t.colorTextPrimary
    // werewolf:property=title.font-size
    val titleFontSize = t.fontSizeMd
    // werewolf:property=title.font-weight
    val titleFontWeight = t.fontWeightMedium
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    // werewolf:property=description.max-width
    val descriptionMaxWidth = t.sizePanelMd
    // werewolf:property=actions.gap
    val actionsGap = t.spacingSm
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides iconColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Column(
            modifier = modifier
                .fillMaxWidth()
                .padding(rootPadding),
            verticalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (icon != null) {
                Box(
                    modifier = Modifier
                        .clearAndSetSemantics {},
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                        icon()
                    }
                }
            }
            Box(modifier = Modifier.semantics { heading() }) {
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = titleColor, fontSize = titleFontSize, fontWeight = werewolfFontWeight(titleFontWeight), textAlign = TextAlign.Center),
                    LocalWerewolfContentColor provides titleColor,
                ) {
                    title()
                }
            }
            if (description != null) {
                Box(modifier = Modifier.widthIn(max = descriptionMaxWidth)) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontSize = descriptionFontSize, textAlign = TextAlign.Center),
                        LocalWerewolfContentColor provides descriptionColor,
                    ) {
                        description?.invoke()
                    }
                }
            }
            if (action != null) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(actionsGap, Alignment.CenterHorizontally),
                    verticalArrangement = Arrangement.spacedBy(actionsGap),
                    itemVerticalAlignment = Alignment.CenterVertically,
                ) {
                    if (action != null) {
                        action?.invoke()
                    }
                }
            }
        }
    }
}
