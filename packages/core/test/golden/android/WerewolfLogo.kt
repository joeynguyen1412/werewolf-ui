// Generated file, must not be edited by hand. Source: components/logo.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfLogoBrandView
import dev.werewolfui.runtime.WerewolfLogoFlagView
import dev.werewolfui.runtime.WerewolfLogoStyle

typealias WerewolfLogoBrand = dev.werewolfui.runtime.WerewolfLogoBrand
typealias WerewolfLogoCountry = dev.werewolfui.runtime.WerewolfLogoCountry

enum class WerewolfLogoSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfLogo(
    name: WerewolfLogoBrand = WerewolfLogoBrand.Werewolf,
    modifier: Modifier = Modifier,
    size: WerewolfLogoSize = WerewolfLogoSize.Md,
    colored: Boolean = true,
    label: String? = null,
) {
    WerewolfLogoBrandView(
        brand = name,
        colored = colored,
        label = label,
        style = logoStyle(size),
        modifier = modifier,
    )
}

@Composable
fun WerewolfLogo(
    country: WerewolfLogoCountry,
    modifier: Modifier = Modifier,
    size: WerewolfLogoSize = WerewolfLogoSize.Md,
    label: String? = null,
) {
    WerewolfLogoFlagView(
        country = country,
        label = label,
        style = logoStyle(size),
        modifier = modifier,
    )
}

@Composable
private fun logoStyle(size: WerewolfLogoSize): WerewolfLogoStyle {
    val t = LocalWerewolf.current
    val width = when (size) {
        WerewolfLogoSize.Sm -> t.sizeIconMd
        WerewolfLogoSize.Md -> t.sizeIconLg
        WerewolfLogoSize.Lg -> t.sizeInlineMd
        WerewolfLogoSize.Xl -> t.sizeIconMd * 2
    }
    return WerewolfLogoStyle(
        width = width,
        iconColor = t.colorIconPrimary,
        borderColor = t.colorBorder,
        borderWidth = t.borderWidth,
        flagCornerRadius = t.radiusInner,
    )
}
