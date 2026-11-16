package dev.werewolfui.gallery

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfSpike
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.WerewolfTheme
import dev.werewolfui.runtime.werewolfBackdropBlur

@Composable
fun BackdropBlurSpike(modifier: Modifier = Modifier) {
    WerewolfSpike.backdropBlur = true
    Column(modifier.fillMaxSize()) {
        Box(Modifier.weight(1f)) {
            WerewolfTheme(darkTheme = false) { BackdropBlurSpikePanel() }
        }
        Box(Modifier.weight(1f)) {
            WerewolfTheme(darkTheme = true) { BackdropBlurSpikePanel() }
        }
    }
}

@Composable
private fun BackdropBlurSpikePanel() {
    val theme = LocalWerewolf.current
    val colors = listOf(
        theme.colorBackgroundRed,
        theme.colorBackgroundOrange,
        theme.colorBackgroundYellow,
        theme.colorBackgroundGreen,
        theme.colorBackgroundBlue,
        theme.colorBackgroundPurple,
    )
    Box(Modifier.fillMaxSize().background(theme.colorBackgroundPage)) {
        LazyColumn(Modifier.fillMaxSize()) {
            items(rowCount) { index ->
                Box(
                    Modifier
                        .fillMaxWidth()
                        .height(theme.sizeElementXl * rowHeightSteps)
                        .background(colors[index % colors.size]),
                    contentAlignment = Alignment.CenterStart,
                ) {
                    WerewolfText("Row ${index + 1}", Modifier.padding(theme.spacingLg))
                }
            }
        }
        Box(
            Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(theme.spacingLg)
                .height(theme.sizeElementXl)
                .werewolfBackdropBlur(shape = RoundedCornerShape(theme.radiusFull)),
            contentAlignment = Alignment.Center,
        ) {
            WerewolfText("Glass capsule")
        }
    }
}

private const val rowCount = 60
private const val rowHeightSteps = 2
