// Generated file, must not be edited by hand. Source: components/toolbar.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
import dev.werewolfui.runtime.LocalWerewolf

enum class WerewolfToolbarOrientation {
    Horizontal,
    Vertical,
}

private val LocalWerewolfToolbarOrientation = compositionLocalOf { WerewolfToolbarOrientation.Horizontal }

@Composable
fun WerewolfToolbar(
    modifier: Modifier = Modifier,
    orientation: WerewolfToolbarOrientation = WerewolfToolbarOrientation.Horizontal,
    accessibilityLabel: String? = null,
    controls: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    t.fontFamilySans.let {}
    val labeledModifier = if (!accessibilityLabel.isNullOrEmpty()) {
        modifier.semantics { contentDescription = accessibilityLabel }
    } else {
        modifier
    }
    CompositionLocalProvider(LocalWerewolfToolbarOrientation provides orientation) {
        if (orientation == WerewolfToolbarOrientation.Vertical) {
            Column(
                modifier = labeledModifier.width(IntrinsicSize.Min),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(t.spacingXs),
            ) {
                controls()
            }
        } else {
            Row(
                modifier = labeledModifier.height(IntrinsicSize.Min),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
            ) {
                controls()
            }
        }
    }
}

@Composable
fun WerewolfToolbarGroup(
    modifier: Modifier = Modifier,
    accessibilityLabel: String? = null,
    controls: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val orientation = LocalWerewolfToolbarOrientation.current
    val labeledModifier = if (!accessibilityLabel.isNullOrEmpty()) {
        modifier.semantics { contentDescription = accessibilityLabel }
    } else {
        modifier
    }
    if (orientation == WerewolfToolbarOrientation.Vertical) {
        Column(
            modifier = labeledModifier,
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(t.spacingXs),
        ) {
            controls()
        }
    } else {
        Row(
            modifier = labeledModifier,
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
        ) {
            controls()
        }
    }
}

@Composable
fun WerewolfToolbarSeparator(modifier: Modifier = Modifier) {
    val t = LocalWerewolf.current
    val isVertical = LocalWerewolfToolbarOrientation.current == WerewolfToolbarOrientation.Vertical
    Box(
        modifier = modifier
            .then(
                if (isVertical) {
                    Modifier.padding(vertical = t.spacing2xs).fillMaxWidth().height(t.borderWidth)
                } else {
                    Modifier.padding(horizontal = t.spacing2xs).width(t.borderWidth).fillMaxHeight()
                },
            )
            .background(t.colorBorder)
            .clearAndSetSemantics { hideFromAccessibility() },
    )
}
