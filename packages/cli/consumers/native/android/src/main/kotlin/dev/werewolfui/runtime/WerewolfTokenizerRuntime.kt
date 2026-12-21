// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.input.ImeAction

internal enum class WerewolfTokenizerSizeStep {
    Sm,
    Md,
    Lg,
    Xl,
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun WerewolfTokenizerControl(
    label: String,
    value: List<String>?,
    defaultValue: List<String>,
    onValueChange: ((List<String>) -> Unit)?,
    placeholder: String,
    size: WerewolfTokenizerSizeStep,
    maxCount: Int?,
    enabled: Boolean,
    invalid: Boolean,
    renderToken: @Composable (token: String, onRemove: () -> Unit, enabled: Boolean) -> Unit,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    var internalValues by remember { mutableStateOf(defaultValue) }
    // A soft keyboard sends no Backspace key event in an empty field, so the field keeps one zero width character
    // ahead of the draft. Deleting it is a backspace at the start, which removes the last token.
    var field by remember { mutableStateOf(TextFieldValue(TokenizerSentinel, TextRange(TokenizerSentinel.length))) }
    val draft = field.text.removePrefix(TokenizerSentinel)
    var focused by remember { mutableStateOf(false) }
    val focusRequester = remember { FocusRequester() }
    val currentValues = value ?: internalValues
    val isFull = maxCount != null && currentValues.size >= maxCount

    fun updateValues(next: List<String>) {
        if (value == null) internalValues = next
        onValueChange?.invoke(next)
    }

    // Pasting "a,b,c" adds every part in one change: currentValues is read once per composition, so adding one
    // part at a time would keep only the last.
    fun addTokens(raws: List<String>): Boolean {
        val next = currentValues.toMutableList()
        for (raw in raws) {
            val trimmed = raw.trim()
            if (maxCount != null && next.size >= maxCount) break
            if (trimmed.isEmpty() || next.contains(trimmed)) continue
            next.add(trimmed)
        }
        if (next.size == currentValues.size) return false
        updateValues(next)
        field = tokenizerField("")
        return true
    }

    fun removeAt(index: Int) {
        if (!enabled || index !in currentValues.indices) return
        updateValues(currentValues.filterIndexed { i, _ -> i != index })
        focusRequester.requestFocus()
    }

    val minHeight = when (size) {
        WerewolfTokenizerSizeStep.Sm -> t.sizeElementSm
        WerewolfTokenizerSizeStep.Md -> t.sizeElementMd
        WerewolfTokenizerSizeStep.Lg -> t.sizeElementLg
        WerewolfTokenizerSizeStep.Xl -> t.sizeElementXl
    }
    val shape = werewolfCornerShape(t.radiusContainer)
    val groupInteraction = remember { MutableInteractionSource() }
    val hovered by groupInteraction.collectIsHoveredAsState()
    val groupFocusVisible = enabled && focused
    val groupGlow = if (groupFocusVisible) t.shadowGlowAccent else null
    val groupBorder = when {
        !enabled -> t.colorBorderStrong
        invalid -> t.colorBorderDanger
        groupFocusVisible -> t.colorFocusRing
        hovered -> t.colorBorderControl
        else -> t.colorBorderStrong
    }
    val groupBackground = when {
        !enabled -> Color.Transparent
        groupFocusVisible -> t.colorBackgroundRaised
        else -> t.colorBackgroundWell
    }

    FlowRow(
        modifier = modifier
            .fillMaxWidth()
            .clickable(
                interactionSource = groupInteraction,
                indication = null,
                enabled = enabled,
            ) { focusRequester.requestFocus() }
            .hoverable(interactionSource = groupInteraction)
            .defaultMinSize(minHeight = minHeight)
            .werewolfShadow(groupGlow, shape)
            .background(groupBackground, shape)
            .werewolfInsetShadow(groupGlow, shape, t.borderWidth)
            .werewolfBorder(t.borderWidth, groupBorder, shape, dashed = !enabled)
            .werewolfRing(
                if (groupFocusVisible) t.colorBorder else null,
                t.outlineOffsetFocusRing + t.outlineWidthFocusRing,
                shape,
            )
            .padding(start = t.spacingSm, end = t.spacingMd, top = t.spacingXs, bottom = t.spacingXs),
        horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
        verticalArrangement = Arrangement.spacedBy(t.spacingXs, Alignment.CenterVertically),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        currentValues.forEachIndexed { index, token ->
            renderToken(token, { removeAt(index) }, enabled)
        }
        Box(
            modifier = Modifier
                .weight(1f, fill = false)
                .widthIn(min = t.spacing5xl)
                .align(Alignment.CenterVertically),
        ) {
            BasicTextField(
                value = field,
                onValueChange = { next ->
                    val text = next.text
                    when {
                        !text.startsWith(TokenizerSentinel) -> {
                            if (draft.isEmpty() && text.isEmpty() && currentValues.isNotEmpty()) removeAt(currentValues.lastIndex)
                            field = tokenizerField(text.removePrefix(TokenizerSentinel))
                        }
                        isFull -> { field = tokenizerField("") }
                        text.contains(",") -> {
                            val parts = text.removePrefix(TokenizerSentinel).split(",")
                            addTokens(parts.dropLast(1))
                            field = tokenizerField(parts.last())
                        }
                        else -> {
                            val start = maxOf(next.selection.start, TokenizerSentinel.length)
                            val end = maxOf(next.selection.end, TokenizerSentinel.length)
                            field = next.copy(selection = TextRange(start, end))
                        }
                    }
                },
                enabled = enabled,
                singleLine = true,
                textStyle = TextStyle(
                    color = if (enabled) t.colorTextPrimary else t.colorTextDisabled,
                    fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                    fontSize = t.fontSizeInput,
                ),
                cursorBrush = SolidColor(t.colorAccent),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { addTokens(listOf(draft)) }),
                modifier = Modifier
                    .werewolfInvalid(invalid)
                    .fillMaxWidth()
                    .focusRequester(focusRequester)
                    .onFocusChanged { focused = it.isFocused }
                    .onPreviewKeyEvent { event ->
                        if (event.type == KeyEventType.KeyDown && event.key == Key.Backspace && draft.isEmpty() && currentValues.isNotEmpty()) {
                            removeAt(currentValues.lastIndex)
                            true
                        } else {
                            false
                        }
                    }
                    .semantics {
                        if (label.isNotEmpty()) contentDescription = label
                    },
                decorationBox = { inner ->
                    if (draft.isEmpty() && currentValues.isEmpty() && placeholder.isNotEmpty()) {
                        BasicText(
                            text = placeholder,
                            style = TextStyle(
                                color = t.colorTextSecondary,
                                fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                                fontSize = t.fontSizeInput,
                            ),
                        )
                    }
                    inner()
                },
            )
        }
    }
}

@Composable
internal fun WerewolfTokenizerChipContent(
    label: String,
    canRemove: Boolean,
    onRemove: () -> Unit,
) {
    val t = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val removeDescription = strings.removeItem.replace("{label}", label)
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(t.spacing2xs),
    ) {
        WerewolfText(label)
        if (canRemove) {
            Image(
                imageVector = icons.x,
                contentDescription = removeDescription,
                colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                modifier = Modifier
                    .size(t.sizeIconSm)
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        role = Role.Button,
                        onClick = onRemove,
                    )
                    .semantics { contentDescription = removeDescription },
            )
        }
    }
}

private const val TokenizerSentinel = "\u200B"

private fun tokenizerField(draft: String): TextFieldValue {
    val text = TokenizerSentinel + draft
    return TextFieldValue(text, TextRange(text.length))
}
