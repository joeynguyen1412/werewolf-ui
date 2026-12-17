// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathBuilder
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfEasing
import kotlinx.coroutines.launch
import java.text.Normalizer
import java.util.Locale

data class WerewolfEmojiPickerLabels(
    val picker: String = WerewolfStrings().emojiPicker,
    val search: String = WerewolfStrings().emojiSearch,
    val searchPlaceholder: String = WerewolfStrings().emojiSearchPlaceholder,
    val categories: String = WerewolfStrings().emojiCategories,
    val frequent: String = WerewolfStrings().emojiFrequent,
    val results: String = WerewolfStrings().emojiResults,
    val empty: String = WerewolfStrings().emojiEmpty,
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfEmojiPickerLabels = WerewolfEmojiPickerLabels(
            picker = strings.emojiPicker,
            search = strings.emojiSearch,
            searchPlaceholder = strings.emojiSearchPlaceholder,
            categories = strings.emojiCategories,
            frequent = strings.emojiFrequent,
            results = strings.emojiResults,
            empty = strings.emojiEmpty,
        )
    }
}

internal class WerewolfEmojiPickerStyle(
    val rootFontFamily: String,
    val rootGap: Dp,
    val navGap: Dp,
    val categoryRadius: Dp,
    val categoryColor: Color,
    val categoryCurrentBackgroundColor: Color,
    val categoryCurrentColor: Color,
    val categoryHoverOverlay: Color,
    val categoryPressedOverlay: Color,
    val viewportRadius: Dp,
    val sectionGap: Dp,
    val sectionPaddingBottom: Dp,
    val headingFontSize: TextUnit,
    val headingFontWeight: Float,
    val headingColor: Color,
    val itemRadius: Dp,
    val itemFontSize: TextUnit,
    val itemHoverOverlay: Color,
    val itemPressedOverlay: Color,
    val itemScalePressed: Float,
    val itemTransitionDurationMs: Int,
    val itemTransitionEasing: WerewolfEasing,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
    val emptyFontSize: TextUnit,
    val emptyColor: Color,
)

@Composable
internal fun WerewolfEmojiPickerView(
    frequent: List<String>,
    categories: List<WerewolfEmojiCategory>,
    columns: Int,
    autoFocus: Boolean,
    labels: WerewolfEmojiPickerLabels,
    enabled: Boolean,
    style: WerewolfEmojiPickerStyle,
    onEmojiSelect: ((String) -> Unit)?,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val fonts = LocalWerewolfFonts.current
    val strings = LocalWerewolfStrings.current
    val sansFont = fonts.resolve(WerewolfFontRole.Sans)
    val reduced = rememberReduceMotion()
    val scope = rememberCoroutineScope()
    val gridState = rememberLazyGridState()
    val focusRequester = remember { FocusRequester() }
    var query by remember { mutableStateOf("") }
    var searchFocused by remember { mutableStateOf(false) }
    var currentCategory by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(autoFocus) {
        if (autoFocus) focusRequester.requestFocus()
    }

    val byChar = remember(categories) {
        buildMap {
            for (category in categories) {
                for (item in category.emojis) {
                    if (!containsKey(item.emoji)) put(item.emoji, item)
                }
            }
        }
    }

    val normalizedQuery = remember(query) { normalizeEmojiQuery(query) }

    val sections = remember(normalizedQuery, categories, frequent, byChar, labels.results, labels.frequent) {
        if (normalizedQuery.isNotEmpty()) {
            val parts = normalizedQuery.split(Regex("\\s+")).filter { it.isNotEmpty() }
            val found = categories.flatMap { category ->
                category.emojis.filter { matchesEmoji(it, parts) }
            }
            listOf(WerewolfEmojiCategory("results", labels.results, found))
        } else {
            buildList {
                if (frequent.isNotEmpty()) {
                    val recent = frequent.distinct().map { char -> byChar[char] ?: WerewolfEmoji(char, char) }
                    add(WerewolfEmojiCategory("frequent", labels.frequent, recent))
                }
                addAll(categories)
            }
        }
    }

    val sectionIndices = remember(sections) {
        var cursor = 0
        buildMap {
            for (section in sections) {
                put(section.id, cursor)
                cursor += 1 + section.emojis.size
            }
        }
    }

    val shownCategory = currentCategory ?: sections.firstOrNull()?.id
    val hasResults = sections.any { it.emojis.isNotEmpty() }
    val columnCount = columns.coerceAtLeast(1)

    Column(
        verticalArrangement = Arrangement.spacedBy(style.rootGap),
        modifier = modifier.semantics { contentDescription = labels.picker },
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(style.rootGap),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = t.sizeElementSm)
                .clip(werewolfCornerShape(t.radiusElement))
                .background(t.colorBackgroundSunken)
                .border(
                    width = t.borderWidth,
                    color = if (searchFocused) t.colorFocusRing else t.colorBorderControl,
                    shape = werewolfCornerShape(t.radiusElement),
                )
                .padding(horizontal = t.spacingMd, vertical = t.spacing2xs),
        ) {
            Image(
                imageVector = EmojiCategoryIcons.search,
                contentDescription = null,
                colorFilter = ColorFilter.tint(t.colorIconSecondary),
                modifier = Modifier.size(t.sizeIconMd),
            )
            Box(
                contentAlignment = Alignment.CenterStart,
                modifier = Modifier.weight(1f),
            ) {
                if (query.isEmpty()) {
                    BasicText(
                        text = labels.searchPlaceholder,
                        style = TextStyle(
                            fontFamily = sansFont,
                            fontSize = t.fontSizeInput,
                            color = t.colorTextTertiary,
                        ),
                    )
                }
                BasicTextField(
                    value = query,
                    onValueChange = { query = it },
                    singleLine = true,
                    enabled = enabled,
                    textStyle = TextStyle(
                        fontFamily = sansFont,
                        fontSize = t.fontSizeInput,
                        color = t.colorTextPrimary,
                    ),
                    cursorBrush = SolidColor(t.colorTextPrimary),
                    modifier = Modifier
                        .fillMaxWidth()
                        .focusRequester(focusRequester)
                        .onFocusChanged { searchFocused = it.isFocused }
                        .semantics { contentDescription = labels.search },
                )
            }
            if (query.isNotEmpty()) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .werewolfHitArea()
                        .clickable(enabled = enabled, role = Role.Button) { query = "" }
                        .semantics { contentDescription = strings.clear },
                ) {
                    Image(
                        imageVector = icons.clear,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(t.colorIconSecondary),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                }
            }
        }

        if (normalizedQuery.isEmpty() && sections.isNotEmpty()) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(style.navGap),
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics { contentDescription = labels.categories },
            ) {
                for (section in sections) {
                    val isCurrent = shownCategory == section.id
                    val t = LocalWerewolf.current
    val interaction = remember { MutableInteractionSource() }
                    val isPressed by interaction.collectIsPressedAsState()
                    val isHovered by interaction.collectIsHoveredAsState()
                    val isFocused by interaction.collectIsFocusedAsState()
                    val overlay = when {
                        isPressed -> style.categoryPressedOverlay
                        isHovered -> style.categoryHoverOverlay
                        else -> Color.Transparent
                    }
                    val iconVector = if (section.id == "frequent") icons.clock else EmojiCategoryIcons.forId(section.id)
                    // One node per category: the label, the selected state and the click sit on the same node, so
                    // TalkBack stops once on each tab, and the press target is the full hit area, not the small tile.
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .weight(1f)
                            .werewolfHitArea()
                            .hoverable(interactionSource = interaction, enabled = enabled)
                            .clickable(
                                interactionSource = interaction,
                                indication = null,
                                enabled = enabled,
                                role = Role.Tab,
                            ) {
                                query = ""
                                currentCategory = section.id
                                val targetIndex = sectionIndices[section.id] ?: 0
                                scope.launch {
                                    if (reduced) gridState.scrollToItem(targetIndex)
                                    else gridState.animateScrollToItem(targetIndex)
                                }
                            }
                            .semantics {
                                contentDescription = section.label
                                selected = isCurrent
                            },
                    ) {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(t.sizeElementSm)
                                .werewolfFocusRing(
                                    visible = isFocused,
                                    shape = werewolfCornerShape(style.categoryRadius),
                                )
                                .clip(werewolfCornerShape(style.categoryRadius))
                                .background(if (isCurrent) style.categoryCurrentBackgroundColor else Color.Transparent)
                                .background(overlay),
                        ) {
                            Image(
                                imageVector = iconVector,
                                contentDescription = null,
                                colorFilter = ColorFilter.tint(
                                    if (isCurrent) style.categoryCurrentColor else style.categoryColor,
                                ),
                                modifier = Modifier.size(t.sizeIconMd),
                            )
                        }
                    }
                }
            }
        }

        if (!hasResults) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(t.sizeElementMd * 3)
                    .clip(werewolfCornerShape(style.viewportRadius))
                    .semantics { liveRegion = LiveRegionMode.Polite },
            ) {
                BasicText(
                    text = labels.empty,
                    style = TextStyle(
                        fontFamily = sansFont,
                        fontSize = style.emptyFontSize,
                        color = style.emptyColor,
                    ),
                )
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(columnCount),
                state = gridState,
                contentPadding = PaddingValues(bottom = style.sectionPaddingBottom),
                // A cap keeps the lazy grid bounded when a scrolling parent, such as a sheet, gives it infinite height.
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = t.sizeElementXl * 6)
                    .clip(werewolfCornerShape(style.viewportRadius)),
            ) {
                for (section in sections) {
                    item(span = { GridItemSpan(maxLineSpan) }, key = "heading-${section.id}") {
                        BasicText(
                            text = section.label,
                            style = TextStyle(
                                fontFamily = sansFont,
                                fontSize = style.headingFontSize,
                                fontWeight = werewolfFontWeight(style.headingFontWeight),
                                color = style.headingColor,
                            ),
                            modifier = Modifier
                                .padding(top = style.sectionGap, bottom = style.sectionGap)
                                .semantics { heading() },
                        )
                    }
                    items(
                        items = section.emojis,
                        key = { item -> "${section.id}-${item.emoji}" },
                    ) { item ->
                        EmojiCell(
                            item = item,
                            enabled = enabled,
                            reduced = reduced,
                            style = style,
                            onSelect = { onEmojiSelect?.invoke(item.emoji) },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun EmojiCell(
    item: WerewolfEmoji,
    enabled: Boolean,
    reduced: Boolean,
    style: WerewolfEmojiPickerStyle,
    onSelect: () -> Unit,
) {
    val t = LocalWerewolf.current
    val interaction = remember { MutableInteractionSource() }
    val isPressed by interaction.collectIsPressedAsState()
    val isHovered by interaction.collectIsHoveredAsState()
    val isFocused by interaction.collectIsFocusedAsState()
    val scale by animateFloatAsState(
        targetValue = if (isPressed && !reduced) style.itemScalePressed else 1f,
        animationSpec = tween(
            durationMillis = if (reduced) 0 else style.itemTransitionDurationMs,
            easing = style.itemTransitionEasing.toCubicBezierEasing(),
        ),
        label = "emojiScale",
    )
    val overlay = when {
        isPressed -> style.itemPressedOverlay
        isHovered -> style.itemHoverOverlay
        else -> Color.Transparent
    }
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = t.sizeElementMd)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .werewolfFocusRing(
                visible = isFocused,
                shape = werewolfCornerShape(style.itemRadius),
            )
            .clip(werewolfCornerShape(style.itemRadius))
            .background(overlay)
            .hoverable(interactionSource = interaction, enabled = enabled)
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                role = Role.Button,
                onClick = onSelect,
            )
            .semantics { contentDescription = item.name },
    ) {
        BasicText(
            text = item.emoji,
            style = TextStyle(fontSize = style.itemFontSize),
        )
    }
}

private fun normalizeEmojiQuery(text: String): String =
    Normalizer.normalize(text.lowercase(Locale.ROOT), Normalizer.Form.NFD)
        .replace(Regex("\\p{InCombiningDiacriticalMarks}+"), "")
        .trim()

private fun matchesEmoji(item: WerewolfEmoji, parts: List<String>): Boolean {
    val words = buildList {
        addAll(normalizeEmojiQuery(item.name).split(" "))
        for (keyword in item.keywords) addAll(normalizeEmojiQuery(keyword).split(" "))
    }.filter { it.isNotEmpty() }
    return parts.all { part -> words.any { it.startsWith(part) } }
}

private object EmojiCategoryIcons {
    private fun icon(name: String, draw: PathBuilder.() -> Unit): ImageVector =
        ImageVector.Builder(
            name = name,
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f,
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
                pathBuilder = draw,
            )
        }.build()

    private fun PathBuilder.circle(cx: Float, cy: Float, r: Float) {
        moveTo(cx + r, cy)
        arcTo(r, r, 0f, true, true, cx - r, cy)
        arcTo(r, r, 0f, true, true, cx + r, cy)
        close()
    }

    val search: ImageVector by lazy {
        icon("EmojiSearch") {
            circle(10f, 10f, 7f)
            moveTo(21f, 21f)
            lineTo(15f, 15f)
        }
    }

    private val smileys: ImageVector by lazy {
        icon("EmojiSmileys") {
            circle(12f, 12f, 9f)
            moveTo(9f, 10f)
            lineTo(9.01f, 10f)
            moveTo(15f, 10f)
            lineTo(15.01f, 10f)
            moveTo(9.5f, 15f)
            curveTo(10.5f, 16.2f, 13.5f, 16.2f, 14.5f, 15f)
        }
    }

    private val people: ImageVector by lazy {
        icon("EmojiPeople") {
            moveTo(8f, 13f)
            lineTo(8f, 5f)
            moveTo(11f, 13f)
            lineTo(11f, 3.5f)
            moveTo(14f, 13f)
            lineTo(14f, 4.5f)
            moveTo(17f, 13f)
            lineTo(17f, 7.5f)
            moveTo(8f, 13f)
            curveTo(8f, 17.5f, 9.5f, 20.5f, 12.5f, 20.5f)
            curveTo(15.5f, 20.5f, 17f, 17.5f, 17f, 13f)
        }
    }

    private val animals: ImageVector by lazy {
        icon("EmojiAnimals") {
            circle(7f, 8f, 1.5f)
            circle(11.5f, 5.5f, 1.5f)
            circle(16.5f, 7.5f, 1.5f)
            circle(18.5f, 12f, 1.5f)
            moveTo(8f, 15f)
            curveTo(8f, 12.5f, 10.5f, 11f, 12.5f, 11f)
            curveTo(14.5f, 11f, 16f, 12.5f, 16f, 15f)
            curveTo(16f, 17.5f, 14.5f, 19f, 12f, 19f)
            curveTo(9.5f, 19f, 8f, 17.5f, 8f, 15f)
            close()
        }
    }

    private val food: ImageVector by lazy {
        icon("EmojiFood") {
            moveTo(12f, 7f)
            curveTo(14.5f, 7f, 18f, 8.5f, 18f, 13.5f)
            curveTo(18f, 17.5f, 15.5f, 20.5f, 12f, 20.5f)
            curveTo(8.5f, 20.5f, 6f, 17.5f, 6f, 13.5f)
            curveTo(6f, 8.5f, 9.5f, 7f, 12f, 7f)
            close()
            moveTo(12f, 7f)
            curveTo(12f, 4.5f, 13.5f, 3f, 15f, 3f)
        }
    }

    private val activities: ImageVector by lazy {
        icon("EmojiActivities") {
            circle(12f, 12f, 9f)
            moveTo(12f, 8f)
            lineTo(15.5f, 10.5f)
            lineTo(14f, 14.5f)
            lineTo(10f, 14.5f)
            lineTo(8.5f, 10.5f)
            close()
        }
    }

    private val travel: ImageVector by lazy {
        icon("EmojiTravel") {
            moveTo(16f, 10f)
            lineTo(20f, 10f)
            curveTo(21f, 10f, 22f, 11f, 22f, 12f)
            curveTo(22f, 13f, 21f, 14f, 20f, 14f)
            lineTo(16f, 14f)
            lineTo(12f, 20f)
            lineTo(9.5f, 20f)
            lineTo(12f, 14f)
            lineTo(7f, 14f)
            lineTo(5f, 17f)
            lineTo(3f, 17f)
            lineTo(5f, 12f)
            lineTo(3f, 7f)
            lineTo(5f, 7f)
            lineTo(7f, 10f)
            lineTo(12f, 10f)
            lineTo(9.5f, 4f)
            lineTo(12f, 4f)
            close()
        }
    }

    private val objects: ImageVector by lazy {
        icon("EmojiObjects") {
            moveTo(9f, 16f)
            lineTo(15f, 16f)
            moveTo(10f, 19f)
            lineTo(14f, 19f)
            moveTo(9f, 16f)
            curveTo(7f, 14.5f, 6f, 12.5f, 6f, 10f)
            curveTo(6f, 6.7f, 8.7f, 4f, 12f, 4f)
            curveTo(15.3f, 4f, 18f, 6.7f, 18f, 10f)
            curveTo(18f, 12.5f, 17f, 14.5f, 15f, 16f)
        }
    }

    private val symbols: ImageVector by lazy {
        icon("EmojiSymbols") {
            moveTo(19.5f, 12.5f)
            lineTo(12f, 20f)
            lineTo(4.5f, 12.5f)
            curveTo(2.5f, 10.5f, 2.5f, 7f, 4.5f, 5.5f)
            curveTo(6.5f, 4f, 9.5f, 4.5f, 12f, 7f)
            curveTo(14.5f, 4.5f, 17.5f, 4f, 19.5f, 5.5f)
            curveTo(21.5f, 7f, 21.5f, 10.5f, 19.5f, 12.5f)
            close()
        }
    }

    private val fallback: ImageVector by lazy {
        icon("EmojiFallback") {
            circle(12f, 12f, 8f)
        }
    }

    fun forId(id: String): ImageVector = when (id) {
        "smileys" -> smileys
        "people" -> people
        "animals" -> animals
        "food" -> food
        "activities" -> activities
        "travel" -> travel
        "objects" -> objects
        "symbols" -> symbols
        else -> fallback
    }
}
