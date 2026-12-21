// Generated file, must not be edited by hand. Source: components/group-avatar.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfCluster
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfClusterMoreText
import dev.werewolfui.runtime.werewolfFontWeight

enum class WerewolfGroupAvatarSize {
    Sm,
    Md,
    Lg,
}

@Composable
fun WerewolfGroupAvatar(
    count: Int,
    alt: String,
    modifier: Modifier = Modifier,
    size: WerewolfGroupAvatarSize = WerewolfGroupAvatarSize.Md,
    tile: @Composable (Int) -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfGroupAvatarSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfGroupAvatarSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfGroupAvatarSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=root.width
    val rootWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfGroupAvatarSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfGroupAvatarSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfGroupAvatarSize.Lg -> t.spacing2xl + t.spacingSm
    }
    // werewolf:property=tile.border-radius
    val tileBorderRadius = t.radiusFull
    // werewolf:property=tile.font-size
    val tileFontSize = t.fontSizeXs
    // werewolf:property=ring.background-color
    val ringBackgroundColor = t.colorBackgroundPage
    // werewolf:property=ring.padding
    val ringPadding = t.spacing2xs
    // werewolf:property=more.background-color
    val moreBackgroundColor = t.colorBackgroundGray
    // werewolf:property=more.border-radius
    val moreBorderRadius = t.radiusFull
    // werewolf:property=more.color
    val moreColor = t.colorTextGray
    // werewolf:property=more.font-family
    val moreFontFamily = t.fontFamilySans
    // werewolf:property=more.font-size
    val moreFontSize = t.fontSizeXs
    // werewolf:property=more.font-weight
    val moreFontWeight = t.fontWeightMedium
    val ringShape = RectangleShape
    val moreShape = CircleShape
    val clusterModifier = modifier.clearAndSetSemantics {
        if (alt.isEmpty()) hideFromAccessibility() else {
            contentDescription = alt
            role = Role.Image
        }
    }
    WerewolfCluster(
        count = count,
        rootSize = rootWidth,
        ringWidth = t.spacing2xs,
        ringColor = t.colorBackgroundPage,
        showText = size != WerewolfGroupAvatarSize.Sm,
        modifier = clusterModifier,
        tile = tile,
        more = { rest ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(moreBackgroundColor, moreShape),
                contentAlignment = Alignment.Center,
            ) {
                BasicText(
                    text = werewolfClusterMoreText(rest, showText = size != WerewolfGroupAvatarSize.Sm, showPlus = size == WerewolfGroupAvatarSize.Lg),
                    maxLines = 1,
                    style = LocalWerewolfTextStyle.current.copy(
                        fontFeatureSettings = "tnum",
                        color = moreColor,
                        fontFamily = LocalWerewolfFonts.current.resolve(
                            when (moreFontFamily) {
                                t.fontFamilySans -> WerewolfFontRole.Sans
                                else -> WerewolfFontRole.Mono
                            },
                        ),
                        fontSize = moreFontSize,
                        fontWeight = werewolfFontWeight(moreFontWeight),
                    ),
                )
            }
        },
    )
}
