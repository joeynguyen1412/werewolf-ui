// Generated file, must not be edited by hand. Source: components/checklist.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.WerewolfTightColumn
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfFirstLineSlot
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfIconMdSize
import dev.werewolfui.runtime.werewolfLineHeightFor
import dev.werewolfui.runtime.werewolfLineHeightSp

internal class WerewolfChecklistInherited(
    val readOnly: Boolean,
)

internal val LocalWerewolfChecklistInherited = staticCompositionLocalOf { WerewolfChecklistInherited(false) }

@Composable
fun WerewolfChecklist(
    title: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    description: String = "",
    showProgress: Boolean = true,
    progressLabel: String = "",
    completedCount: Int = 0,
    totalCount: Int = 0,
    readOnly: Boolean = false,
    items: @Composable ColumnScope.() -> Unit,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap = t.spacingLg
    // werewolf:property=header.gap
    val headerGap = t.spacingMd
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
    val titleStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = titleColor,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = titleFontSize,
            fontWeight = werewolfFontWeight(titleFontWeight),
        )
    )
    val descriptionStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = descriptionColor,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = descriptionFontSize,
        )
    )
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(fontFamily = fonts.resolve(WerewolfFontRole.Sans))
    CompositionLocalProvider(
        LocalWerewolfChecklistInherited provides WerewolfChecklistInherited(readOnly = readOnly),
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Column(
            modifier = modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(rootGap),
        ) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(headerGap),
            ) {
                WerewolfTightColumn {
                    Box(modifier = Modifier.semantics { heading() }) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides titleStyle,
                            LocalWerewolfContentColor provides titleColor,
                        ) {
                            title()
                        }
                    }
                    if (description.isNotEmpty()) {
                        BasicText(text = description, style = descriptionStyle)
                    }
                }
                if (showProgress && totalCount > 0) {
                    WerewolfProgress(
                        max = totalCount.toFloat(),
                        size = WerewolfProgressSize.Sm,
                        value = completedCount.toFloat(),
                        label = { WerewolfText(if (progressLabel.isNotEmpty()) progressLabel else "$completedCount/$totalCount") },
                    )
                }
            }
            Column(
                modifier = Modifier.fillMaxWidth().semantics { collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1) },
            ) {
                items()
            }
        }
    }
}

@Composable
fun WerewolfChecklistItem(
    modifier: Modifier = Modifier,
    first: Boolean = false,
    last: Boolean = false,
    checked: Boolean = false,
    onCheckedChange: ((Boolean) -> Unit)? = null,
    enabled: Boolean = true,
    itemDescription: String = "",
    statusLabel: String = "",
    action: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val reduced = rememberReduceMotion()
    val readOnly = LocalWerewolfChecklistInherited.current.readOnly
    // werewolf:property=item.gap
    val itemGap = t.spacingMd
    // werewolf:property=item.padding-block
    val itemPaddingBlock = t.spacingMd
    // werewolf:property=item.border-top-width
    val itemBorderTopWidth = t.borderWidth
    // werewolf:property=item.border-color
    val itemBorderColor = t.colorBorder
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=completed
        if (checked) {
            return@run t.colorTextSuccess
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=label.color
    val targetLabelColor: Color = run {
        // werewolf:state=completed
        if (checked) {
            return@run t.colorTextSecondary
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=label.transition-duration
    val labelTransitionDuration = t.durationFastMs
    // werewolf:property=label.transition-timing-function
    val labelTransitionTimingFunction = t.easeStandard
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.font-weight
    val labelFontWeight = t.fontWeightMedium
    // werewolf:property=itemDescription.color
    val itemDescriptionColor = t.colorTextSecondary
    // werewolf:property=itemDescription.font-size
    val itemDescriptionFontSize = t.fontSizeSm
    val animatedLabelColor by animateColorAsState(
        targetValue = targetLabelColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = labelTransitionDuration, easing = labelTransitionTimingFunction.toCubicBezierEasing()),
        label = "checklist-label-color",
    )
    val labelStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = animatedLabelColor,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = labelFontSize,
            lineHeight = werewolfLineHeightSp(labelFontSize, t),
            lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.None),
            fontWeight = werewolfFontWeight(labelFontWeight),
        )
    )
    val descriptionStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = itemDescriptionColor,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = itemDescriptionFontSize,
        )
    )
    val strings = LocalWerewolfStrings.current
    val statusWord = if (statusLabel.isNotEmpty()) statusLabel else if (checked) strings.done else strings.notDone
    Column(modifier = modifier.fillMaxWidth()) {
        if (!first) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(itemBorderTopWidth)
                    .background(itemBorderColor)
            )
        }
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = if (first) 0.dp else itemPaddingBlock, bottom = if (last) 0.dp else itemPaddingBlock),
            horizontalArrangement = Arrangement.spacedBy(itemGap),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val mainModifier = if (readOnly) {
                Modifier.weight(1f).semantics(mergeDescendants = true) { stateDescription = statusWord }
            } else {
                Modifier.weight(1f).toggleable(value = checked, enabled = enabled, role = Role.Checkbox, onValueChange = { onCheckedChange?.invoke(it) })
            }
            Row(
                modifier = mainModifier,
                horizontalArrangement = Arrangement.spacedBy(itemGap),
                verticalAlignment = Alignment.Top,
            ) {
                Box(modifier = Modifier.werewolfFirstLineSlot(werewolfLineHeightFor(labelFontSize, t))) {
                    if (readOnly) {
                        Image(
                            imageVector = if (checked) LocalWerewolfIcons.current.circleCheckFilled else LocalWerewolfIcons.current.circleDashed,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(iconColor),
                            modifier = Modifier.werewolfIconMdSize(),
                        )
                    } else {
                        WerewolfCheckbox(checked = checked, onCheckedChange = { onCheckedChange?.invoke(it) }, enabled = enabled, modifier = Modifier.clearAndSetSemantics {})
                    }
                }
                WerewolfTightColumn(compact = true) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides labelStyle,
                        LocalWerewolfContentColor provides animatedLabelColor,
                    ) {
                        label()
                    }
                    if (itemDescription.isNotEmpty()) {
                        BasicText(text = itemDescription, style = descriptionStyle)
                    }
                }
            }
            if (action != null && !checked) {
                action()
            }
        }
    }
}
