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
import androidx.compose.ui.graphics.vector.addPathNodes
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
                .heightIn(min = t.sizeElementMd)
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
    private fun icon(name: String, paths: List<String>): ImageVector =
        ImageVector.Builder(
            name = name,
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f,
        ).apply {
            for (data in paths) {
                addPath(
                    pathData = addPathNodes(data),
                    stroke = SolidColor(Color.Black),
                    strokeLineWidth = 2f,
                    strokeLineCap = StrokeCap.Round,
                    strokeLineJoin = StrokeJoin.Round,
                )
            }
        }.build()

    val search: ImageVector by lazy {
        icon("EmojiSearch", listOf(
            "M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0",
            "M21 21l-6 -6",
        ))
    }

    private val smileys: ImageVector by lazy {
        icon("EmojiSmileys", listOf(
            "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
            "M9 10l.01 0",
            "M15 10l.01 0",
            "M9.5 15a3.5 3.5 0 0 0 5 0",
        ))
    }

    private val people: ImageVector by lazy {
        icon("EmojiPeople", listOf(
            "M8 13v-7.5a1.5 1.5 0 0 1 3 0v6.5",
            "M11 5.5v-2a1.5 1.5 0 1 1 3 0v8.5",
            "M14 5.5a1.5 1.5 0 0 1 3 0v6.5",
            "M17 7.5a1.5 1.5 0 0 1 3 0v8.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47",
        ))
    }

    private val animals: ImageVector by lazy {
        icon("EmojiAnimals", listOf(
            "M14.7 13.5c-1.1 -2 -1.441 -2.5 -2.7 -2.5c-1.259 0 -1.736 .755 -2.836 2.747c-.942 1.703 -2.846 1.845 -3.321 3.291c-.097 .265 -.145 .677 -.143 .962c0 1.176 .787 2 1.8 2c1.259 0 3 -1 4.5 -1s3.241 1 4.5 1c1.013 0 1.8 -.823 1.8 -2c0 -.285 -.049 -.697 -.146 -.962c-.475 -1.451 -2.512 -1.835 -3.454 -3.538",
            "M20.188 8.082a1.039 1.039 0 0 0 -.406 -.082h-.015c-.735 .012 -1.56 .75 -1.993 1.866c-.519 1.335 -.28 2.7 .538 3.052c.129 .055 .267 .082 .406 .082c.739 0 1.575 -.742 2.011 -1.866c.516 -1.335 .273 -2.7 -.54 -3.052l-.001 0",
            "M9.474 9c.055 0 .109 0 .163 -.011c.944 -.128 1.533 -1.346 1.32 -2.722c-.203 -1.297 -1.047 -2.267 -1.932 -2.267c-.055 0 -.109 0 -.163 .011c-.944 .128 -1.533 1.346 -1.32 2.722c.204 1.293 1.048 2.267 1.933 2.267",
            "M16.456 6.733c.214 -1.376 -.375 -2.594 -1.32 -2.722a1.164 1.164 0 0 0 -.162 -.011c-.885 0 -1.728 .97 -1.93 2.267c-.214 1.376 .375 2.594 1.32 2.722c.054 .007 .108 .011 .162 .011c.885 0 1.73 -.974 1.93 -2.267",
            "M5.69 12.918c.816 -.352 1.054 -1.719 .536 -3.052c-.436 -1.124 -1.271 -1.866 -2.009 -1.866c-.14 0 -.277 .027 -.407 .082c-.816 .352 -1.054 1.719 -.536 3.052c.436 1.124 1.271 1.866 2.009 1.866c.14 0 .277 -.027 .407 -.082",
        ))
    }

    private val food: ImageVector by lazy {
        icon("EmojiFood", listOf(
            "M4 11.319c0 3.102 .444 5.319 2.222 7.978c1.351 1.797 3.156 2.247 5.08 .988c.426 -.268 .97 -.268 1.397 0c1.923 1.26 3.728 .809 5.079 -.988c1.778 -2.66 2.222 -4.876 2.222 -7.977c0 -2.661 -1.99 -5.32 -4.444 -5.32c-1.267 0 -2.41 .693 -3.22 1.44a.5 .5 0 0 1 -.672 0c-.809 -.746 -1.953 -1.44 -3.22 -1.44c-2.454 0 -4.444 2.66 -4.444 5.319",
            "M7 12c0 -1.47 .454 -2.34 1.5 -3",
            "M12 7c0 -1.2 .867 -4 3 -4",
        ))
    }

    private val activities: ImageVector by lazy {
        icon("EmojiActivities", listOf(
            "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
            "M12 7l4.76 3.45l-1.76 5.55h-6l-1.76 -5.55l4.76 -3.45",
            "M12 7v-4m3 13l2.5 3m-.74 -8.55l3.74 -1.45m-11.44 7.05l-2.56 2.95m.74 -8.55l-3.74 -1.45",
        ))
    }

    private val travel: ImageVector by lazy {
        icon("EmojiTravel", listOf(
            "M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2 -7h-4l-2 2h-3l2 -4l-2 -4h3l2 2h4l-2 -7h3l4 7",
        ))
    }

    private val objects: ImageVector by lazy {
        icon("EmojiObjects", listOf(
            "M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7",
            "M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3",
            "M9.7 17l4.6 0",
        ))
    }

    private val symbols: ImageVector by lazy {
        icon("EmojiSymbols", listOf(
            "M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572",
        ))
    }

    private val fallback: ImageVector by lazy {
        icon("EmojiFallback", listOf(
            "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
            "M9 10l.01 0",
            "M15 10l.01 0",
            "M9.5 15a3.5 3.5 0 0 0 5 0",
        ))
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
