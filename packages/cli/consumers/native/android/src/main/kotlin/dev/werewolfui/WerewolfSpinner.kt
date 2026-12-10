// Generated file, must not be edited by hand. Source: components/spinner.spec.json (werewolf-ui 0.1.0-beta.8).
package dev.werewolfui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfSpinnerArc

enum class WerewolfSpinnerSize {
    Sm,
    Md,
    Lg,
}

enum class WerewolfSpinnerTone {
    Secondary,
    Accent,
    Current,
}

@Composable
fun WerewolfSpinner(
    modifier: Modifier = Modifier,
    label: String = LocalWerewolfStrings.current.loading,
    size: WerewolfSpinnerSize = WerewolfSpinnerSize.Md,
    tone: WerewolfSpinnerTone = WerewolfSpinnerTone.Secondary,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.color
    val rootColor: Color? = when (tone) {
        // werewolf:tone=secondary
        WerewolfSpinnerTone.Secondary -> t.colorIconSecondary
        // werewolf:tone=accent
        WerewolfSpinnerTone.Accent -> t.colorIconAccent
        // werewolf:tone=current
        WerewolfSpinnerTone.Current -> null
    }
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSpinnerSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfSpinnerSize.Md -> t.sizeIconLg
        // werewolf:size=lg
        WerewolfSpinnerSize.Lg -> t.sizeIconMd * 3 / 2
    }
    // werewolf:property=root.width
    val rootWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSpinnerSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfSpinnerSize.Md -> t.sizeIconLg
        // werewolf:size=lg
        WerewolfSpinnerSize.Lg -> t.sizeIconMd * 3 / 2
    }
    Box(
        modifier = modifier
            .width(rootWidth)
            .height(rootHeight)
            .semantics { contentDescription = label; liveRegion = LiveRegionMode.Polite },
        contentAlignment = Alignment.Center,
    ) {
        CompositionLocalProvider(LocalWerewolfContentColor provides (rootColor ?: LocalWerewolfContentColor.current)) {
            WerewolfSpinnerArc(size = rootWidth)
        }
    }
}
