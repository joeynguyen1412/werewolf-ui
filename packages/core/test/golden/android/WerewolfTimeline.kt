// Generated file, must not be edited by hand. Source: components/timeline.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfIconMdSize

enum class WerewolfTimelineSize {
    Sm,
    Md,
    Lg,
}

enum class WerewolfTimelineItemStatus {
    Default,
    Success,
    Warning,
    Danger,
    Info,
}

internal class WerewolfTimelineInherited(
    val size: WerewolfTimelineSize,
)

internal val LocalWerewolfTimelineInherited = staticCompositionLocalOf { WerewolfTimelineInherited(WerewolfTimelineSize.Md) }

@Composable
fun WerewolfTimeline(
    label: String = "",
    modifier: Modifier = Modifier,
    size: WerewolfTimelineSize = WerewolfTimelineSize.Md,
    events: @Composable ColumnScope.() -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfTextStyle provides rootTextStyle,
        LocalWerewolfTimelineInherited provides WerewolfTimelineInherited(size),
    ) {
        Column(
            modifier = modifier
                .fillMaxWidth()
                .semantics {
                    collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1)
                    if (label.isNotEmpty()) contentDescription = label
                },
            verticalArrangement = Arrangement.Top,
            horizontalAlignment = Alignment.Start,
        ) {
            events()
        }
    }
}

@Composable
fun WerewolfTimelineItem(
    modifier: Modifier = Modifier,
    last: Boolean = false,
    status: WerewolfTimelineItemStatus = WerewolfTimelineItemStatus.Default,
    statusLabel: String = "",
    avatar: (@Composable () -> Unit)? = null,
    content: (@Composable () -> Unit)? = null,
    description: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    time: (@Composable () -> Unit)? = null,
    title: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val size = LocalWerewolfTimelineInherited.current.size
    val statusWord = if (statusLabel.isNotEmpty()) statusLabel else when (status) {
        WerewolfTimelineItemStatus.Success -> LocalWerewolfStrings.current.timelineSuccess
        WerewolfTimelineItemStatus.Warning -> LocalWerewolfStrings.current.timelineWarning
        WerewolfTimelineItemStatus.Danger -> LocalWerewolfStrings.current.timelineDanger
        WerewolfTimelineItemStatus.Info -> LocalWerewolfStrings.current.timelineInfo
        else -> ""
    }
    // werewolf:property=item.gap
    val itemGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacingLg
    }
    // werewolf:property=rail.gap
    val railGap = t.spacingXs
    // werewolf:property=rail.padding-bottom
    val railPaddingBottom = t.spacingXs
    // werewolf:property=marker.height
    val markerHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=marker.width
    val markerWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=markerIcon.background-color
    val markerIconBackgroundColor: Color = when (status) {
        // werewolf:status=default
        WerewolfTimelineItemStatus.Default -> t.colorBackgroundGray
        // werewolf:status=success
        WerewolfTimelineItemStatus.Success -> t.colorBackgroundSuccess
        // werewolf:status=warning
        WerewolfTimelineItemStatus.Warning -> t.colorBackgroundWarning
        // werewolf:status=danger
        WerewolfTimelineItemStatus.Danger -> t.colorBackgroundDanger
        // werewolf:status=info
        WerewolfTimelineItemStatus.Info -> t.colorBackgroundInfo
    }
    // werewolf:property=markerIcon.border-radius
    val markerIconBorderRadius = t.radiusFull
    // werewolf:property=markerIcon.color
    val markerIconColor: Color = when (status) {
        // werewolf:status=default
        WerewolfTimelineItemStatus.Default -> t.colorTextGray
        // werewolf:status=success
        WerewolfTimelineItemStatus.Success -> t.colorTextSuccess
        // werewolf:status=warning
        WerewolfTimelineItemStatus.Warning -> t.colorTextWarning
        // werewolf:status=danger
        WerewolfTimelineItemStatus.Danger -> t.colorTextDanger
        // werewolf:status=info
        WerewolfTimelineItemStatus.Info -> t.colorTextInfo
    }
    // werewolf:property=markerIcon.height
    val markerIconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=markerIcon.width
    val markerIconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=dot.background-color
    val dotBackgroundColor: Color = when (status) {
        // werewolf:status=default
        WerewolfTimelineItemStatus.Default -> t.colorGray
        // werewolf:status=success
        WerewolfTimelineItemStatus.Success -> t.colorSuccess
        // werewolf:status=warning
        WerewolfTimelineItemStatus.Warning -> t.colorWarning
        // werewolf:status=danger
        WerewolfTimelineItemStatus.Danger -> t.colorDanger
        // werewolf:status=info
        WerewolfTimelineItemStatus.Info -> t.colorInfo
    }
    // werewolf:property=dot.border-radius
    val dotBorderRadius = t.radiusFull
    // werewolf:property=dot.height
    val dotHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacingSm + t.spacing2xs
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacingMd
    }
    // werewolf:property=dot.width
    val dotWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacingSm + t.spacing2xs
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacingMd
    }
    // werewolf:property=connector.border-color
    val connectorBorderColor = t.colorBorderStrong
    // werewolf:property=connector.border-inline-start-width
    val connectorBorderInlineStartWidth = t.borderWidth
    // werewolf:property=body.padding-bottom
    val bodyPaddingBottom: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacingXl
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacing2xl
    }
    // werewolf:property=header.gap
    val headerGap = t.spacingSm
    // werewolf:property=header.min-height
    val headerMinHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=title.color
    val titleColor = t.colorTextPrimary
    // werewolf:property=title.font-size
    val titleFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.fontSizeSm
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.fontSizeMd
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.fontSizeLg
    }
    // werewolf:property=title.font-weight
    val titleFontWeight = t.fontWeightMedium
    // werewolf:property=time.color
    val timeColor = t.colorTextSecondary
    // werewolf:property=time.font-size
    val timeFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.fontSizeXs
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.fontSizeSm
    }
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-size
    val descriptionFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.fontSizeMd
    }
    // werewolf:property=content.padding-top
    val contentPaddingTop: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimelineSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfTimelineSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfTimelineSize.Lg -> t.spacingMd
    }
    val markerIconShape = CircleShape
    val dotShape = CircleShape
    Row(
        modifier = modifier
            .fillMaxWidth()
            .height(IntrinsicSize.Min)
            .semantics(mergeDescendants = true) {
                if (statusWord.isNotEmpty()) stateDescription = statusWord
            },
        horizontalArrangement = Arrangement.spacedBy(itemGap, Alignment.Start),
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
                    .width(markerWidth)
                    .height(markerHeight),
                contentAlignment = Alignment.Center,
            ) {
                if (avatar != null) {
                    avatar?.invoke()
                }
                if (avatar == null) {
                    Box(
                        contentAlignment = Alignment.Center,
                    ) {
                        if (icon != null) {
                            Box(
                                modifier = Modifier
                                    .width(markerIconWidth)
                                    .height(markerIconHeight)
                                    .background(markerIconBackgroundColor, markerIconShape),
                                contentAlignment = Alignment.Center,
                            ) {
                                CompositionLocalProvider(LocalWerewolfContentColor provides markerIconColor) {
                                    if (icon != null) {
                                        Box(
                                            modifier = Modifier
                                                .werewolfIconMdSize(),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            icon?.invoke()
                                        }
                                    }
                                }
                            }
                        }
                        if (icon == null) {
                            Box(
                                contentAlignment = Alignment.Center,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .width(dotWidth)
                                        .height(dotHeight)
                                        .background(dotBackgroundColor, dotShape),
                                )
                            }
                        }
                    }
                }
            }
            if (last == false) {
                Box(
                    modifier = Modifier
                        .weight(1f).width(connectorBorderInlineStartWidth)
                        .background(connectorBorderColor),
                )
            }
        }
        Column(
            modifier = Modifier
                .padding(bottom = if (last) 0.dp else bodyPaddingBottom)
                .weight(1f),
            verticalArrangement = Arrangement.Top,
            horizontalAlignment = Alignment.Start,
        ) {
            Row(
                modifier = Modifier
                    .heightIn(min = headerMinHeight)
                    .fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(headerGap, Alignment.Start),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.weight(1f)) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = titleColor, fontSize = titleFontSize, fontWeight = werewolfFontWeight(titleFontWeight)),
                        LocalWerewolfContentColor provides titleColor,
                    ) {
                        title()
                    }
                }
                if (time != null) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = timeColor, fontSize = timeFontSize),
                        LocalWerewolfContentColor provides timeColor,
                    ) {
                        time?.invoke()
                    }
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
            if (content != null) {
                content?.invoke()
            }
        }
    }
}
