// Werewolf native runtime. Hand-written, independent of the seed.

package dev.werewolfui.runtime

import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier

@Composable
fun WerewolfCarouselPager(
    count: Int,
    currentIndex: Int,
    loop: Boolean,
    requestToken: Int,
    requestedIndex: Int,
    onIndexChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    slide: @Composable (Int) -> Unit,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    key(loop, count) {
        val virtualCount = if (loop && count > 1) Int.MAX_VALUE else count
        val anchor = if (loop && count > 1) {
            val mid = Int.MAX_VALUE / 2
            mid - (mid % count)
        } else {
            0
        }
        val pagerState = rememberPagerState(
            initialPage = anchor + currentIndex.coerceIn(0, maxOf(0, count - 1)),
            pageCount = { virtualCount },
        )
        var handledRequestToken by remember { mutableIntStateOf(requestToken) }

        LaunchedEffect(pagerState.currentPage, count, loop) {
            if (count <= 0) return@LaunchedEffect
            val real = ((pagerState.currentPage % count) + count) % count
            if (real != currentIndex) {
                onIndexChange(real)
            }
        }

        LaunchedEffect(currentIndex) {
            if (count <= 0) return@LaunchedEffect
            if (requestToken != handledRequestToken && currentIndex == requestedIndex) return@LaunchedEffect
            val currentReal = ((pagerState.currentPage % count) + count) % count
            if (currentReal != currentIndex) {
                val delta = currentIndex - currentReal
                pagerState.scrollToPage(pagerState.currentPage + delta)
            }
        }

        LaunchedEffect(requestToken) {
            if (requestToken == 0 || count <= 0) return@LaunchedEffect
            handledRequestToken = requestToken
            val currentReal = ((pagerState.currentPage % count) + count) % count
            if (currentReal != requestedIndex) {
                val target = if (loop) {
                    pagerState.currentPage + (requestedIndex - currentReal)
                } else {
                    requestedIndex.coerceIn(0, count - 1)
                }
                val spec = if (reduced) {
                    snap<Float>()
                } else {
                    tween<Float>(
                        durationMillis = t.durationMediumMs,
                        easing = t.easeEnter.toCubicBezierEasing(),
                    )
                }
                pagerState.animateScrollToPage(target, animationSpec = spec)
            }
        }

        HorizontalPager(
            state = pagerState,
            modifier = modifier,
        ) { page ->
            val realIndex = if (count > 0) ((page % count) + count) % count else 0
            slide(realIndex)
        }
    }
}
