// Generated file, must not be edited by hand. Source: components/attachment-preview.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer


@Composable
fun WerewolfAttachmentPreview(
    name: String,
    modifier: Modifier = Modifier,
    type: String? = null,
    sizeLabel: String? = null,
    thumbnail: (@Composable () -> Unit)? = null,
    progress: Float? = null,
    indeterminate: Boolean = false,
    error: String? = null,
    removeLabel: String = LocalWerewolfStrings.current.removeAttachment,
    uploadingLabel: String = LocalWerewolfStrings.current.uploadingItem,
    onRemove: (() -> Unit)? = null,
    onClick: (() -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val reduced = rememberReduceMotion()
    val invalid = !error.isNullOrEmpty()
    val loading = (progress != null || indeterminate) && !invalid
    // werewolf:property=root.background-color
    val rootBackgroundColor = t.colorBackgroundSurface
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusContainer
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow = t.shadowPanel
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap = t.spacingSm
    // werewolf:property=root.padding
    val rootPadding = t.spacingSm
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationMediumMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeEnter
    // werewolf:property=root.width
    val rootWidth = t.spacing4xl * 4
    // werewolf:property=thumbnail.background-color
    val thumbnailBackgroundColor = t.colorBackgroundWell
    // werewolf:property=thumbnail.border-radius
    val thumbnailBorderRadius = t.radiusInner
    // werewolf:property=thumbnail.color
    val thumbnailColor = t.colorIconSecondary
    // werewolf:property=thumbnail.height
    val thumbnailHeight = t.spacing2xl + t.spacingSm
    // werewolf:property=thumbnail.width
    val thumbnailWidth = t.spacing2xl + t.spacingSm
    // werewolf:property=image.opacity
    val imageOpacity: Float? = run {
        // werewolf:state=loading
        if (loading) {
            return@run t.opacityPending
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=image.transition-timing-function
    val imageTransitionTimingFunction = t.easeStandard
    // werewolf:property=icon.height
    val iconHeight = t.sizeIconLg
    // werewolf:property=icon.width
    val iconWidth = t.sizeIconLg
    // werewolf:property=body.gap
    val bodyGap = t.spacingXs
    // werewolf:property=name.color
    val nameColor = t.colorTextPrimary
    // werewolf:property=name.font-size
    val nameFontSize = t.fontSizeSm
    // werewolf:property=name.font-weight
    val nameFontWeight = t.fontWeightMedium
    // werewolf:property=error.color
    val errorColor = t.colorTextDanger
    // werewolf:property=error.font-size
    val errorFontSize = t.fontSizeXs
    // werewolf:property=meta.color
    val metaColor = t.colorTextSecondary
    // werewolf:property=meta.font-size
    val metaFontSize = t.fontSizeXs
    // werewolf:property=remove.height
    val removeHeight = t.sizeIconMd
    // werewolf:property=remove.width
    val removeWidth = t.sizeIconMd
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val thumbnailShape = werewolfCornerShape(thumbnailBorderRadius)
    val inspection = LocalInspectionMode.current
    var appeared by remember { mutableStateOf(inspection) }
    LaunchedEffect(Unit) { appeared = true }
    val enterDuration = rootTransitionDuration ?: t.durationMediumMs
    val enterEasing = (rootTransitionTimingFunction ?: t.easeEnter).toCubicBezierEasing()
    val tileAlpha by animateFloatAsState(
        targetValue = if (appeared) 1f else 0f,
        animationSpec = if (reduced) snap() else tween(durationMillis = enterDuration, easing = enterEasing),
        label = "attachment-preview-enter",
    )
    val animatedBorderColor by animateColorAsState(
        targetValue = rootBorderColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = enterDuration, easing = enterEasing),
        label = "attachment-preview-border",
    )
    val animatedImageAlpha by animateFloatAsState(
        targetValue = imageOpacity ?: 1f,
        animationSpec = if (reduced) snap() else tween(durationMillis = enterDuration, easing = (imageTransitionTimingFunction ?: t.easeStandard).toCubicBezierEasing()),
        label = "attachment-preview-image-opacity",
    )
    val resolvedRemoveLabel = removeLabel.replace("{name}", name)
    val resolvedUploadingLabel = uploadingLabel.replace("{name}", name)
    val nameStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = nameColor ?: t.colorTextPrimary,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = nameFontSize ?: t.fontSizeSm,
            fontWeight = werewolfFontWeight(nameFontWeight ?: t.fontWeightMedium),
        )
    )
    val metaStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = metaColor ?: t.colorTextSecondary,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = metaFontSize ?: t.fontSizeXs,
        )
    )
    val errorStyle = LocalWerewolfTextStyle.current.merge(
        TextStyle(
            color = errorColor ?: t.colorTextDanger,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontSize = errorFontSize ?: t.fontSizeXs,
        )
    )
    val tileModifier = modifier
        .widthIn(max = rootWidth ?: (t.spacing4xl * (1 + 1 + 1 + 1)))
        .fillMaxWidth()
        .alpha(tileAlpha)
        .werewolfShadow(rootBoxShadow ?: t.shadowPanel, rootShape)
        .clip(rootShape)
        .background(rootBackgroundColor ?: t.colorBackgroundSurface, rootShape)
        .werewolfInsetShadow(rootBoxShadow ?: t.shadowPanel, rootShape, rootBorderWidth ?: t.borderWidth)
        .border(rootBorderWidth ?: t.borderWidth, animatedBorderColor, rootShape)
        .then(if (onClick != null) Modifier.werewolfHitArea().clickable(role = Role.Button, onClick = onClick) else Modifier)
        .padding(rootPadding ?: t.spacingSm)
    Row(
        modifier = tileModifier,
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(rootGap ?: t.spacingSm),
    ) {
        Box(
            modifier = Modifier
                .size(thumbnailWidth ?: (t.spacing2xl + t.spacingSm), thumbnailHeight ?: (t.spacing2xl + t.spacingSm))
                .clip(thumbnailShape)
                .background(thumbnailBackgroundColor ?: t.colorBackgroundWell),
            contentAlignment = Alignment.Center,
        ) {
            if (thumbnail != null) {
                Box(modifier = Modifier.alpha(animatedImageAlpha)) {
                    thumbnail()
                }
            } else {
                Image(
                    imageVector = attachmentPreviewIconFor(icons, type, name),
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(thumbnailColor ?: t.colorIconSecondary),
                    modifier = Modifier.size(iconWidth ?: t.sizeIconLg, iconHeight ?: t.sizeIconLg),
                )
            }
        }
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(bodyGap ?: t.spacingXs),
        ) {
            BasicText(text = name, style = nameStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
            when {
                invalid && error != null -> BasicText(text = error, style = errorStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
                loading -> WerewolfProgress(
                    value = if (indeterminate) null else progress,
                    size = WerewolfProgressSize.Sm,
                    variant = WerewolfProgressVariant.Bar,
                    modifier = Modifier.fillMaxWidth().semantics { contentDescription = resolvedUploadingLabel },
                )
                !sizeLabel.isNullOrEmpty() -> BasicText(text = sizeLabel, style = metaStyle, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        if (onRemove != null) {
            WerewolfButton(
                onClick = onRemove,
                iconOnly = true,
                accessibilityLabel = resolvedRemoveLabel,
                size = WerewolfButtonSize.Sm,
                variant = WerewolfButtonVariant.Ghost,
            ) {
                Image(
                    imageVector = icons.x,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(LocalWerewolfTextStyle.current.color),
                    modifier = Modifier.size(removeWidth ?: t.sizeIconMd, removeHeight ?: t.sizeIconMd),
                )
            }
        }
    }
}

private fun attachmentPreviewIconFor(icons: dev.werewolfui.runtime.WerewolfIcons, type: String?, name: String): ImageVector {
    val mime = (type ?: "").lowercase()
    val extension = name.lowercase().substringAfterLast('.', "")
    return when {
        mime.startsWith("image/") -> icons.photo
        mime.startsWith("video/") -> icons.video
        mime.startsWith("audio/") -> icons.music
        mime == "application/pdf" || extension == "pdf" -> icons.filePdf
        mime.contains("zip") || mime.contains("compressed") || mime.contains("tar") || mime.contains("gzip") || extension in setOf("zip", "gz", "tar", "rar", "7z") -> icons.fileZip
        mime.startsWith("text/") || extension in setOf("txt", "md", "csv", "json", "doc", "docx") -> icons.fileText
        else -> icons.file
    }
}
