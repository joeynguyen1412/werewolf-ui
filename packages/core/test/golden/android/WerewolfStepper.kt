// Generated file, must not be edited by hand. Source: components/stepper.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfEqualRow
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfPressScale

enum class WerewolfStepperOrientation {
    Horizontal,
    Vertical,
}

enum class WerewolfStepperSize {
    Sm,
    Md,
    Lg,
}

enum class WerewolfStepperItemPreviousStep {
    None,
    Incomplete,
    Completed,
}

enum class WerewolfStepperItemStatus {
    Upcoming,
    Current,
    Completed,
    Error,
}

internal class WerewolfStepperInherited(
    val orientation: WerewolfStepperOrientation,
    val size: WerewolfStepperSize,
)

internal val LocalWerewolfStepperInherited = staticCompositionLocalOf { WerewolfStepperInherited(WerewolfStepperOrientation.Horizontal, WerewolfStepperSize.Md) }

@Composable
fun WerewolfStepper(
    label: String = "",
    modifier: Modifier = Modifier,
    orientation: WerewolfStepperOrientation = WerewolfStepperOrientation.Horizontal,
    size: WerewolfStepperSize = WerewolfStepperSize.Md,
    items: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfTextStyle provides rootTextStyle,
        LocalWerewolfStepperInherited provides WerewolfStepperInherited(orientation, size),
    ) {
        Column(
            modifier = modifier
                .fillMaxWidth()
                .semantics {
                    collectionInfo = if (orientation == WerewolfStepperOrientation.Horizontal) CollectionInfo(rowCount = 1, columnCount = -1) else CollectionInfo(rowCount = -1, columnCount = 1)
                    if (label.isNotEmpty()) contentDescription = label
                },
            verticalArrangement = Arrangement.Top,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (orientation == WerewolfStepperOrientation.Horizontal) {
                WerewolfEqualRow(
                    modifier = Modifier
                        .fillMaxWidth(),
                ) {
                    items()
                }
            }
            if (orientation == WerewolfStepperOrientation.Vertical) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth(),
                    verticalArrangement = Arrangement.Top,
                    horizontalAlignment = Alignment.Start,
                ) {
                    items()
                }
            }
        }
    }
}

@Composable
fun WerewolfStepperItem(
    modifier: Modifier = Modifier,
    goBackLabel: String = LocalWerewolfStrings.current.stepGoBack,
    last: Boolean = false,
    number: String = "",
    onClick: (() -> Unit)? = null,
    previousStep: WerewolfStepperItemPreviousStep = WerewolfStepperItemPreviousStep.None,
    status: WerewolfStepperItemStatus = WerewolfStepperItemStatus.Upcoming,
    statusLabel: String = "",
    description: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    title: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val orientation = LocalWerewolfStepperInherited.current.orientation
    val size = LocalWerewolfStepperInherited.current.size
    val statusWord = if (statusLabel.isNotEmpty()) statusLabel else when (status) {
        WerewolfStepperItemStatus.Upcoming -> LocalWerewolfStrings.current.stepUpcoming
        WerewolfStepperItemStatus.Current -> LocalWerewolfStrings.current.stepCurrent
        WerewolfStepperItemStatus.Completed -> LocalWerewolfStrings.current.stepCompleted
        WerewolfStepperItemStatus.Error -> LocalWerewolfStrings.current.stepError
        else -> ""
    }
    val clickable = onClick != null && status == WerewolfStepperItemStatus.Completed
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val accessibleStatus = if (clickable && goBackLabel.isNotEmpty()) {
        if (statusWord.isNotEmpty()) "$statusWord, $goBackLabel" else goBackLabel
    } else statusWord
    // werewolf:property=horizontalStep.gap
    val horizontalStepGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.spacingSm
    }
    // werewolf:property=horizontalRail.gap
    val horizontalRailGap = t.spacingXs
    // werewolf:property=beforeConnector.background-color
    val beforeConnectorBackgroundColor: Color = when (previousStep) {
        // werewolf:previousStep=none
        WerewolfStepperItemPreviousStep.None -> t.colorBackgroundGray
        // werewolf:previousStep=incomplete
        WerewolfStepperItemPreviousStep.Incomplete -> t.colorBackgroundGray
        // werewolf:previousStep=completed
        WerewolfStepperItemPreviousStep.Completed -> t.colorAccent
    }
    // werewolf:property=beforeConnector.border-radius
    val beforeConnectorBorderRadius = t.radiusFull
    // werewolf:property=beforeConnector.height
    val beforeConnectorHeight = t.spacing2xs
    // werewolf:property=indicator.background-color
    val indicatorBackgroundColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorBackgroundGray
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorAccent
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorAccent
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorBackgroundDanger
    }
    // werewolf:property=indicator.border-radius
    val indicatorBorderRadius = t.radiusFull
    // werewolf:property=indicator.color
    val indicatorColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorTextGray
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorTextOnAccent
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorTextOnAccent
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorTextDanger
    }
    // werewolf:property=indicator.height
    val indicatorHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=indicator.width
    val indicatorWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=icon.color
    val iconColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorTextGray
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorIconOnAccent
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorIconOnAccent
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorTextDanger
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.sizeIconSm
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.sizeIconSm
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.sizeIconLg
    }
    // werewolf:property=indicatorText.color
    val indicatorTextColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorTextGray
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorTextOnAccent
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorTextOnAccent
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorTextDanger
    }
    // werewolf:property=indicatorText.font-size
    val indicatorTextFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.fontSizeMd
    }
    // werewolf:property=indicatorText.font-weight
    val indicatorTextFontWeight = t.fontWeightMedium
    // werewolf:property=afterConnector.background-color
    val afterConnectorBackgroundColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorBackgroundGray
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorBackgroundGray
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorAccent
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorBackgroundGray
    }
    // werewolf:property=afterConnector.border-radius
    val afterConnectorBorderRadius = t.radiusFull
    // werewolf:property=afterConnector.height
    val afterConnectorHeight = t.spacing2xs
    // werewolf:property=horizontalBody.gap
    val horizontalBodyGap = t.spacing2xs
    // werewolf:property=horizontalBody.padding-inline
    val horizontalBodyPaddingInline = t.spacingXs
    // werewolf:property=label.color
    val labelColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorTextSecondary
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorTextPrimary
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorTextPrimary
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorTextDanger
    }
    // werewolf:property=label.font-size
    val labelFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.fontSizeSm
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.fontSizeMd
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.fontSizeLg
    }
    // werewolf:property=label.font-weight
    val labelFontWeight: Float? = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> null
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.fontWeightMedium
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> null
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> null
    }
    // werewolf:property=description.color
    val descriptionColor = t.colorTextTertiary
    // werewolf:property=description.font-size
    val descriptionFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.fontSizeMd
    }
    // werewolf:property=verticalStep.gap
    val verticalStepGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.spacingLg
    }
    // werewolf:property=rail.gap
    val railGap = t.spacingXs
    // werewolf:property=rail.padding-bottom
    val railPaddingBottom = t.spacingXs
    // werewolf:property=connector.background-color
    val connectorBackgroundColor: Color = when (status) {
        // werewolf:status=upcoming
        WerewolfStepperItemStatus.Upcoming -> t.colorBackgroundGray
        // werewolf:status=current
        WerewolfStepperItemStatus.Current -> t.colorBackgroundGray
        // werewolf:status=completed
        WerewolfStepperItemStatus.Completed -> t.colorAccent
        // werewolf:status=error
        WerewolfStepperItemStatus.Error -> t.colorBackgroundGray
    }
    // werewolf:property=connector.border-radius
    val connectorBorderRadius = t.radiusFull
    // werewolf:property=connector.width
    val connectorWidth = t.spacing2xs
    // werewolf:property=body.padding-bottom
    val bodyPaddingBottom: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.spacing3xl
    }
    // werewolf:property=labelRow.min-height
    val labelRowMinHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfStepperSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfStepperSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfStepperSize.Lg -> t.spacing2xl + t.spacingSm
    }
    val beforeConnectorShape = CircleShape
    val indicatorShape = CircleShape
    val afterConnectorShape = CircleShape
    val connectorShape = CircleShape
    Column(
        modifier = modifier
            .fillMaxWidth()
            .then(
                if (clickable) {
                    Modifier
                        .werewolfHitArea()
                        .clickable(interactionSource = interactionSource, indication = null, role = Role.Button, onClick = { onClick?.invoke() })
                        .werewolfPressScale(pressed)
                } else {
                    Modifier
                }
            )
            .semantics(mergeDescendants = true) {
                if (accessibleStatus.isNotEmpty()) stateDescription = accessibleStatus
            },
        verticalArrangement = Arrangement.Top,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (orientation == WerewolfStepperOrientation.Horizontal) {
            Column(
                modifier = Modifier
                    .fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(horizontalStepGap, Alignment.Top),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clearAndSetSemantics {},
                    horizontalArrangement = Arrangement.spacedBy(horizontalRailGap, Alignment.Start),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (previousStep == WerewolfStepperItemPreviousStep.None) {
                        Spacer(Modifier.weight(1f))
                    }
                    if (previousStep == WerewolfStepperItemPreviousStep.Incomplete) {
                        Box(
                            modifier = Modifier
                                .weight(1f).height(beforeConnectorHeight)
                                .background(beforeConnectorBackgroundColor, beforeConnectorShape),
                        )
                    }
                    if (previousStep == WerewolfStepperItemPreviousStep.Completed) {
                        Box(
                            modifier = Modifier
                                .weight(1f).height(beforeConnectorHeight)
                                .background(beforeConnectorBackgroundColor, beforeConnectorShape),
                        )
                    }
                    Box(
                        modifier = Modifier
                            .width(indicatorWidth)
                            .height(indicatorHeight)
                            .then(if (indicatorWidth == null) Modifier.fillMaxWidth() else Modifier)
                            .background(indicatorBackgroundColor, indicatorShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides indicatorColor) {
                            if (status == WerewolfStepperItemStatus.Completed) {
                                Image(
                                    imageVector = LocalWerewolfIcons.current.check,
                                    contentDescription = null,
                                    colorFilter = ColorFilter.tint(iconColor),
                                    modifier = Modifier.size(width = iconWidth, height = iconHeight),
                                )
                            }
                            if (status == WerewolfStepperItemStatus.Error) {
                                Image(
                                    imageVector = LocalWerewolfIcons.current.alertTriangle,
                                    contentDescription = null,
                                    colorFilter = ColorFilter.tint(iconColor),
                                    modifier = Modifier.size(width = iconWidth, height = iconHeight),
                                )
                            }
                            if (status == WerewolfStepperItemStatus.Current) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (icon != null) {
                                        Box(
                                            modifier = Modifier
                                                .width(iconWidth)
                                                .height(iconHeight),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                                icon()
                                            }
                                        }
                                    }
                                    if (icon == null) {
                                        BasicText(
                                            text = number,
                                            style = LocalWerewolfTextStyle.current.copy(
                                                fontFeatureSettings = "tnum",
                                                color = indicatorTextColor,
                                                fontSize = indicatorTextFontSize,
                                                fontWeight = werewolfFontWeight(indicatorTextFontWeight),
                                                textAlign = TextAlign.Center,
                                            ),
                                        )
                                    }
                                }
                            }
                            if (status == WerewolfStepperItemStatus.Upcoming) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (icon != null) {
                                        Box(
                                            modifier = Modifier
                                                .width(iconWidth)
                                                .height(iconHeight),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                                icon()
                                            }
                                        }
                                    }
                                    if (icon == null) {
                                        BasicText(
                                            text = number,
                                            style = LocalWerewolfTextStyle.current.copy(
                                                fontFeatureSettings = "tnum",
                                                color = indicatorTextColor,
                                                fontSize = indicatorTextFontSize,
                                                fontWeight = werewolfFontWeight(indicatorTextFontWeight),
                                                textAlign = TextAlign.Center,
                                            ),
                                        )
                                    }
                                }
                            }
                        }
                    }
                    if (last == false) {
                        Box(
                            modifier = Modifier
                                .weight(1f).height(afterConnectorHeight)
                                .background(afterConnectorBackgroundColor, afterConnectorShape),
                        )
                    }
                    if (last) {
                        Spacer(Modifier.weight(1f))
                    }
                }
                Column(
                    modifier = Modifier
                        .padding(start = horizontalBodyPaddingInline, end = horizontalBodyPaddingInline),
                    verticalArrangement = Arrangement.spacedBy(horizontalBodyGap, Alignment.Top),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontSize = labelFontSize, fontWeight = labelFontWeight?.let { werewolfFontWeight(it) }, textAlign = TextAlign.Center),
                        LocalWerewolfContentColor provides labelColor,
                    ) {
                        title()
                    }
                    if (description != null) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontSize = descriptionFontSize, textAlign = TextAlign.Center),
                            LocalWerewolfContentColor provides descriptionColor,
                        ) {
                            description?.invoke()
                        }
                    }
                }
            }
        }
        if (orientation == WerewolfStepperOrientation.Vertical) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(IntrinsicSize.Min),
                horizontalArrangement = Arrangement.spacedBy(verticalStepGap, Alignment.Start),
                verticalAlignment = Alignment.Top,
            ) {
                Column(
                    modifier = Modifier
                        .padding(bottom = if (last) 0.dp else railPaddingBottom)
                        .clearAndSetSemantics {},
                    verticalArrangement = Arrangement.spacedBy(railGap, Alignment.Top),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(
                        modifier = Modifier
                            .width(indicatorWidth)
                            .height(indicatorHeight)
                            .then(if (indicatorWidth == null) Modifier.fillMaxWidth() else Modifier)
                            .background(indicatorBackgroundColor, indicatorShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides indicatorColor) {
                            if (status == WerewolfStepperItemStatus.Completed) {
                                Image(
                                    imageVector = LocalWerewolfIcons.current.check,
                                    contentDescription = null,
                                    colorFilter = ColorFilter.tint(iconColor),
                                    modifier = Modifier.size(width = iconWidth, height = iconHeight),
                                )
                            }
                            if (status == WerewolfStepperItemStatus.Error) {
                                Image(
                                    imageVector = LocalWerewolfIcons.current.alertTriangle,
                                    contentDescription = null,
                                    colorFilter = ColorFilter.tint(iconColor),
                                    modifier = Modifier.size(width = iconWidth, height = iconHeight),
                                )
                            }
                            if (status == WerewolfStepperItemStatus.Current) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (icon != null) {
                                        Box(
                                            modifier = Modifier
                                                .width(iconWidth)
                                                .height(iconHeight),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                                icon()
                                            }
                                        }
                                    }
                                    if (icon == null) {
                                        BasicText(
                                            text = number,
                                            style = LocalWerewolfTextStyle.current.copy(
                                                fontFeatureSettings = "tnum",
                                                color = indicatorTextColor,
                                                fontSize = indicatorTextFontSize,
                                                fontWeight = werewolfFontWeight(indicatorTextFontWeight),
                                                textAlign = TextAlign.Center,
                                            ),
                                        )
                                    }
                                }
                            }
                            if (status == WerewolfStepperItemStatus.Upcoming) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (icon != null) {
                                        Box(
                                            modifier = Modifier
                                                .width(iconWidth)
                                                .height(iconHeight),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                                icon()
                                            }
                                        }
                                    }
                                    if (icon == null) {
                                        BasicText(
                                            text = number,
                                            style = LocalWerewolfTextStyle.current.copy(
                                                fontFeatureSettings = "tnum",
                                                color = indicatorTextColor,
                                                fontSize = indicatorTextFontSize,
                                                fontWeight = werewolfFontWeight(indicatorTextFontWeight),
                                                textAlign = TextAlign.Center,
                                            ),
                                        )
                                    }
                                }
                            }
                        }
                    }
                    if (last == false) {
                        Box(
                            modifier = Modifier
                                .weight(1f).width(connectorWidth)
                                .background(connectorBackgroundColor, connectorShape),
                        )
                    }
                }
                Column(
                    modifier = Modifier
                        .padding(bottom = if (last) 0.dp else bodyPaddingBottom),
                    verticalArrangement = Arrangement.Top,
                    horizontalAlignment = Alignment.Start,
                ) {
                    Row(
                        modifier = Modifier
                            .heightIn(min = labelRowMinHeight),
                        horizontalArrangement = Arrangement.Start,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontSize = labelFontSize, fontWeight = labelFontWeight?.let { werewolfFontWeight(it) }),
                            LocalWerewolfContentColor provides labelColor,
                        ) {
                            title()
                        }
                    }
                    if (description != null) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontSize = descriptionFontSize),
                            LocalWerewolfContentColor provides descriptionColor,
                        ) {
                            description?.invoke()
                        }
                    }
                }
            }
        }
    }
}
