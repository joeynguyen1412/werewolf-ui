// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathBuilder
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

private fun glyph(name: String, autoMirror: Boolean = false, draw: PathBuilder.() -> Unit): ImageVector =
    ImageVector.Builder(
        name = name,
        autoMirror = autoMirror,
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

private fun PathBuilder.starOutline() {
    moveTo(12f, 17.75f)
    lineTo(5.828f, 20.995f)
    lineTo(7.007f, 14.122f)
    lineTo(2.007f, 9.255f)
    lineTo(8.907f, 8.255f)
    lineTo(11.993f, 2.002f)
    lineTo(15.079f, 8.255f)
    lineTo(21.979f, 9.255f)
    lineTo(16.979f, 14.122f)
    lineTo(18.158f, 20.995f)
    close()
}

private fun PathBuilder.eyeOutline() {
    moveTo(2f, 12f)
    curveTo(4f, 7.5f, 7.5f, 5f, 12f, 5f)
    curveTo(16.5f, 5f, 20f, 7.5f, 22f, 12f)
    curveTo(20f, 16.5f, 16.5f, 19f, 12f, 19f)
    curveTo(7.5f, 19f, 4f, 16.5f, 2f, 12f)
    close()
    circle(12f, 12f, 3f)
}

object WerewolfIconDefaults {
    val clear: ImageVector by lazy {
        glyph("WerewolfClear") {
            circle(12f, 12f, 9f)
            moveTo(9f, 9f)
            lineTo(15f, 15f)
            moveTo(15f, 9f)
            lineTo(9f, 15f)
        }
    }

    val eye: ImageVector by lazy { glyph("WerewolfEye") { eyeOutline() } }

    val eyeOff: ImageVector by lazy {
        glyph("WerewolfEyeOff") {
            eyeOutline()
            moveTo(4f, 4f)
            lineTo(20f, 20f)
        }
    }

    val chevronDown: ImageVector by lazy {
        glyph("WerewolfChevronDown") {
            moveTo(6f, 9f)
            lineTo(12f, 15f)
            lineTo(18f, 9f)
        }
    }

    val chevronUp: ImageVector by lazy {
        glyph("WerewolfChevronUp") {
            moveTo(6f, 15f)
            lineTo(12f, 9f)
            lineTo(18f, 15f)
        }
    }

    val chevronStart: ImageVector by lazy {
        glyph("WerewolfChevronStart", autoMirror = true) {
            moveTo(15f, 6f)
            lineTo(9f, 12f)
            lineTo(15f, 18f)
        }
    }

    val ellipsis: ImageVector by lazy {
        glyph("WerewolfEllipsis") {
            circle(5f, 12f, 1f)
            circle(12f, 12f, 1f)
            circle(19f, 12f, 1f)
        }
    }

    val chevronEnd: ImageVector by lazy {
        glyph("WerewolfChevronEnd", autoMirror = true) {
            moveTo(9f, 6f)
            lineTo(15f, 12f)
            lineTo(9f, 18f)
        }
    }

    val check: ImageVector by lazy {
        glyph("WerewolfCheck") {
            moveTo(5f, 12.5f)
            lineTo(10f, 17.5f)
            lineTo(19f, 7f)
        }
    }

    val checkDouble: ImageVector by lazy {
        glyph("WerewolfCheckDouble") {
            moveTo(7f, 12f)
            lineTo(12f, 17f)
            lineTo(22f, 7f)
            moveTo(2f, 12f)
            lineTo(7f, 17f)
            moveTo(12f, 12f)
            lineTo(17f, 7f)
        }
    }

    val minus: ImageVector by lazy {
        glyph("WerewolfMinus") {
            moveTo(5f, 12f)
            lineTo(19f, 12f)
        }
    }

    val plus: ImageVector by lazy {
        glyph("WerewolfPlus") {
            moveTo(5f, 12f)
            lineTo(19f, 12f)
            moveTo(12f, 5f)
            lineTo(12f, 19f)
        }
    }

    val x: ImageVector by lazy {
        glyph("WerewolfX") {
            moveTo(6f, 6f)
            lineTo(18f, 18f)
            moveTo(18f, 6f)
            lineTo(6f, 18f)
        }
    }

    val arrowUp: ImageVector by lazy {
        glyph("WerewolfArrowUp") {
            moveTo(12f, 19f)
            lineTo(12f, 5f)
            moveTo(6f, 11f)
            lineTo(12f, 5f)
            lineTo(18f, 11f)
        }
    }

    val arrowDown: ImageVector by lazy {
        glyph("WerewolfArrowDown") {
            moveTo(12f, 5f)
            lineTo(12f, 19f)
            moveTo(6f, 13f)
            lineTo(12f, 19f)
            lineTo(18f, 13f)
        }
    }

    val alertTriangle: ImageVector by lazy {
        glyph("WerewolfAlertTriangle") {
            moveTo(10.29f, 3.86f)
            lineTo(1.82f, 18f)
            arcTo(2f, 2f, 0f, false, false, 3.53f, 21f)
            lineTo(20.47f, 21f)
            arcTo(2f, 2f, 0f, false, false, 22.18f, 18f)
            lineTo(13.71f, 3.86f)
            arcTo(2f, 2f, 0f, false, false, 10.29f, 3.86f)
            close()
            moveTo(12f, 9f)
            lineTo(12f, 13f)
            moveTo(12f, 17f)
            lineTo(12.01f, 17f)
        }
    }

    val circleDashed: ImageVector by lazy {
        glyph("WerewolfCircleDashed") {
            val r = 9f
            moveTo(12f + r, 12f)
            for (index in 0 until 8) {
                val start = index * 45f
                arcTo(r, r, 0f, false, true, 12f + r * kotlin.math.cos(Math.toRadians((start + 22.5).toDouble())).toFloat(), 12f + r * kotlin.math.sin(Math.toRadians((start + 22.5).toDouble())).toFloat())
                val nextStart = Math.toRadians((start + 45.0))
                if (index < 7) {
                    moveTo(12f + r * kotlin.math.cos(nextStart).toFloat(), 12f + r * kotlin.math.sin(nextStart).toFloat())
                }
            }
        }
    }

    val copy: ImageVector by lazy {
        glyph("WerewolfCopy") {
            moveTo(10f, 8f)
            lineTo(18f, 8f)
            arcTo(2f, 2f, 0f, false, true, 20f, 10f)
            lineTo(20f, 18f)
            arcTo(2f, 2f, 0f, false, true, 18f, 20f)
            lineTo(10f, 20f)
            arcTo(2f, 2f, 0f, false, true, 8f, 18f)
            lineTo(8f, 10f)
            arcTo(2f, 2f, 0f, false, true, 10f, 8f)
            close()
            moveTo(16f, 8f)
            lineTo(16f, 6f)
            arcTo(2f, 2f, 0f, false, false, 14f, 4f)
            lineTo(6f, 4f)
            arcTo(2f, 2f, 0f, false, false, 4f, 6f)
            lineTo(4f, 14f)
            arcTo(2f, 2f, 0f, false, false, 6f, 16f)
            lineTo(8f, 16f)
        }
    }

    val calendar: ImageVector by lazy {
        glyph("WerewolfCalendar") {
            moveTo(6f, 5f)
            lineTo(18f, 5f)
            arcTo(2f, 2f, 0f, false, true, 20f, 7f)
            lineTo(20f, 19f)
            arcTo(2f, 2f, 0f, false, true, 18f, 21f)
            lineTo(6f, 21f)
            arcTo(2f, 2f, 0f, false, true, 4f, 19f)
            lineTo(4f, 7f)
            arcTo(2f, 2f, 0f, false, true, 6f, 5f)
            close()
            moveTo(16f, 3f)
            lineTo(16f, 7f)
            moveTo(8f, 3f)
            lineTo(8f, 7f)
            moveTo(4f, 11f)
            lineTo(20f, 11f)
        }
    }

    val clock: ImageVector by lazy {
        glyph("WerewolfClock") {
            circle(12f, 12f, 9f)
            moveTo(12f, 7f)
            lineTo(12f, 12f)
            lineTo(15f, 15f)
        }
    }

    val star: ImageVector by lazy { glyph("WerewolfStar") { starOutline() } }

    val gripVertical: ImageVector by lazy {
        glyph("WerewolfGripVertical") {
            circle(9f, 5f, 1f)
            circle(9f, 12f, 1f)
            circle(9f, 19f, 1f)
            circle(15f, 5f, 1f)
            circle(15f, 12f, 1f)
            circle(15f, 19f, 1f)
        }
    }

    val starFilled: ImageVector by lazy {
        ImageVector.Builder(
            name = "WerewolfStarFilled",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f,
        ).apply {
            path(
                fill = SolidColor(Color.Black),
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
                pathBuilder = { starOutline() },
            )
        }.build()
    }
}

class WerewolfIcons(
    val clear: ImageVector = WerewolfIconDefaults.clear,
    val eye: ImageVector = WerewolfIconDefaults.eye,
    val eyeOff: ImageVector = WerewolfIconDefaults.eyeOff,
    val chevronDown: ImageVector = WerewolfIconDefaults.chevronDown,
    val chevronUp: ImageVector = WerewolfIconDefaults.chevronUp,
    val chevronStart: ImageVector = WerewolfIconDefaults.chevronStart,
    val chevronEnd: ImageVector = WerewolfIconDefaults.chevronEnd,
    val ellipsis: ImageVector = WerewolfIconDefaults.ellipsis,
    val check: ImageVector = WerewolfIconDefaults.check,
    val checkDouble: ImageVector = WerewolfIconDefaults.checkDouble,
    val minus: ImageVector = WerewolfIconDefaults.minus,
    val plus: ImageVector = WerewolfIconDefaults.plus,
    val x: ImageVector = WerewolfIconDefaults.x,
    val arrowUp: ImageVector = WerewolfIconDefaults.arrowUp,
    val arrowDown: ImageVector = WerewolfIconDefaults.arrowDown,
    val alertTriangle: ImageVector = WerewolfIconDefaults.alertTriangle,
    val circleDashed: ImageVector = WerewolfIconDefaults.circleDashed,
    val copy: ImageVector = WerewolfIconDefaults.copy,
    val calendar: ImageVector = WerewolfIconDefaults.calendar,
    val clock: ImageVector = WerewolfIconDefaults.clock,
    val star: ImageVector = WerewolfIconDefaults.star,
    val starFilled: ImageVector = WerewolfIconDefaults.starFilled,
    val gripVertical: ImageVector = WerewolfIconDefaults.gripVertical,
)

val LocalWerewolfIcons = staticCompositionLocalOf { WerewolfIcons() }
