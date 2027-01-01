// Werewolf native runtime. Hand-written, independent of the seed.
//
// The outline glyphs below trace the outline icons of Tabler Icons:
//
// MIT License
//
// Copyright (c) 2020-2026 Paweł Kuna
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
package dev.werewolfui.runtime

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathFillType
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
            moveTo(12f, 9f)
            verticalLineToRelative(4f)
            moveTo(10.363f, 3.591f)
            lineToRelative(-8.106f, 13.534f)
            arcToRelative(1.914f, 1.914f, 0f, false, false, 1.636f, 2.871f)
            horizontalLineToRelative(16.214f)
            arcToRelative(1.914f, 1.914f, 0f, false, false, 1.636f, -2.87f)
            lineToRelative(-8.106f, -13.536f)
            arcToRelative(1.914f, 1.914f, 0f, false, false, -3.274f, 0f)
            moveTo(12f, 16f)
            horizontalLineToRelative(0.01f)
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

    val file: ImageVector by lazy {
        glyph("WerewolfFile") {
            moveTo(14f, 3f)
            lineTo(14f, 7f)
            arcTo(1f, 1f, 0f, false, false, 15f, 8f)
            lineTo(19f, 8f)
            moveTo(17f, 21f)
            lineTo(7f, 21f)
            arcTo(2f, 2f, 0f, false, true, 5f, 19f)
            lineTo(5f, 5f)
            arcTo(2f, 2f, 0f, false, true, 7f, 3f)
            lineTo(14f, 3f)
            lineTo(19f, 8f)
            lineTo(19f, 19f)
            arcTo(2f, 2f, 0f, false, true, 17f, 21f)
            close()
        }
    }

    val fileText: ImageVector by lazy {
        glyph("WerewolfFileText") {
            moveTo(14f, 3f)
            lineTo(14f, 7f)
            arcTo(1f, 1f, 0f, false, false, 15f, 8f)
            lineTo(19f, 8f)
            moveTo(17f, 21f)
            lineTo(7f, 21f)
            arcTo(2f, 2f, 0f, false, true, 5f, 19f)
            lineTo(5f, 5f)
            arcTo(2f, 2f, 0f, false, true, 7f, 3f)
            lineTo(14f, 3f)
            lineTo(19f, 8f)
            lineTo(19f, 19f)
            arcTo(2f, 2f, 0f, false, true, 17f, 21f)
            close()
            moveTo(9f, 9f)
            lineTo(10f, 9f)
            moveTo(9f, 13f)
            lineTo(15f, 13f)
            moveTo(9f, 17f)
            lineTo(15f, 17f)
        }
    }

    val filePdf: ImageVector by lazy {
        glyph("WerewolfFilePdf") {
            moveTo(14f, 3f)
            lineTo(14f, 7f)
            arcTo(1f, 1f, 0f, false, false, 15f, 8f)
            lineTo(19f, 8f)
            moveTo(5f, 12f)
            lineTo(5f, 5f)
            arcTo(2f, 2f, 0f, false, true, 7f, 3f)
            lineTo(14f, 3f)
            lineTo(19f, 8f)
            lineTo(19f, 12f)
            moveTo(5f, 18f)
            lineTo(6.5f, 18f)
            arcTo(1.5f, 1.5f, 0f, false, false, 6.5f, 15f)
            lineTo(5f, 15f)
            lineTo(5f, 21f)
            moveTo(17f, 18f)
            lineTo(19f, 18f)
            moveTo(20f, 15f)
            lineTo(17f, 15f)
            lineTo(17f, 21f)
            moveTo(11f, 15f)
            lineTo(11f, 21f)
            lineTo(12f, 21f)
            arcTo(2f, 2f, 0f, false, false, 14f, 19f)
            lineTo(14f, 17f)
            arcTo(2f, 2f, 0f, false, false, 12f, 15f)
            lineTo(11f, 15f)
            close()
        }
    }

    val fileZip: ImageVector by lazy {
        glyph("WerewolfFileZip") {
            moveTo(6f, 20.735f)
            arcTo(2f, 2f, 0f, false, true, 5f, 19f)
            lineTo(5f, 5f)
            arcTo(2f, 2f, 0f, false, true, 7f, 3f)
            lineTo(14f, 3f)
            lineTo(19f, 8f)
            lineTo(19f, 19f)
            arcTo(2f, 2f, 0f, false, true, 18f, 20.735f)
            moveTo(11f, 11f)
            lineTo(13f, 11f)
            moveTo(11f, 14f)
            lineTo(13f, 14f)
            moveTo(11f, 17f)
            lineTo(13f, 17f)
            moveTo(12f, 3f)
            lineTo(12f, 8f)
        }
    }

    val music: ImageVector by lazy {
        glyph("WerewolfMusic") {
            circle(6f, 17f, 3f)
            circle(16f, 17f, 3f)
            moveTo(9f, 17f)
            lineTo(9f, 4f)
            lineTo(19f, 4f)
            lineTo(19f, 17f)
            moveTo(9f, 8f)
            lineTo(19f, 8f)
        }
    }

    val photo: ImageVector by lazy {
        glyph("WerewolfPhoto") {
            moveTo(15f, 8f)
            lineTo(15.01f, 8f)
            moveTo(3f, 6f)
            arcTo(3f, 3f, 0f, false, true, 6f, 3f)
            lineTo(18f, 3f)
            arcTo(3f, 3f, 0f, false, true, 21f, 6f)
            lineTo(21f, 18f)
            arcTo(3f, 3f, 0f, false, true, 18f, 21f)
            lineTo(6f, 21f)
            arcTo(3f, 3f, 0f, false, true, 3f, 18f)
            close()
            moveTo(3f, 16f)
            lineTo(8f, 11f)
            curveTo(8.928f, 10.107f, 10.072f, 10.107f, 11f, 11f)
            lineTo(16f, 16f)
            moveTo(14f, 14f)
            lineTo(15f, 13f)
            curveTo(15.928f, 12.107f, 17.072f, 12.107f, 18f, 13f)
            lineTo(21f, 16f)
        }
    }

    val video: ImageVector by lazy {
        glyph("WerewolfVideo") {
            moveTo(15f, 10f)
            lineTo(19.553f, 7.724f)
            arcTo(1f, 1f, 0f, false, true, 21f, 8.618f)
            lineTo(21f, 15.382f)
            arcTo(1f, 1f, 0f, false, true, 19.553f, 16.276f)
            lineTo(15f, 14f)
            close()
            moveTo(3f, 8f)
            arcTo(2f, 2f, 0f, false, true, 5f, 6f)
            lineTo(13f, 6f)
            arcTo(2f, 2f, 0f, false, true, 15f, 8f)
            lineTo(15f, 16f)
            arcTo(2f, 2f, 0f, false, true, 13f, 18f)
            lineTo(5f, 18f)
            arcTo(2f, 2f, 0f, false, true, 3f, 16f)
            close()
        }
    }

    val arrowBackUp: ImageVector by lazy {
        glyph("WerewolfArrowBackUp", autoMirror = true) {
            moveTo(9f, 14f)
            lineTo(4f, 9f)
            lineTo(9f, 4f)
            moveTo(4f, 9f)
            lineTo(15f, 9f)
            curveTo(18.314f, 9f, 21f, 11.686f, 21f, 15f)
            curveTo(21f, 18.314f, 18.314f, 21f, 15f, 21f)
            lineTo(11f, 21f)
        }
    }

    val send: ImageVector by lazy {
        glyph("WerewolfSend", autoMirror = true) {
            moveTo(10f, 14f)
            lineTo(21f, 3f)
            moveTo(21f, 3f)
            lineTo(14.5f, 21f)
            curveTo(14.3f, 21.5f, 13.6f, 21.5f, 13.4f, 21f)
            lineTo(10f, 14f)
            lineTo(3f, 10.6f)
            curveTo(2.5f, 10.4f, 2.5f, 9.7f, 3f, 9.5f)
            lineTo(21f, 3f)
            close()
        }
    }

    val stop: ImageVector by lazy {
        glyph("WerewolfStop") {
            moveTo(5f, 7f)
            curveTo(5f, 5.895f, 5.895f, 5f, 7f, 5f)
            lineTo(17f, 5f)
            curveTo(18.105f, 5f, 19f, 5.895f, 19f, 7f)
            lineTo(19f, 17f)
            curveTo(19f, 18.105f, 18.105f, 19f, 17f, 19f)
            lineTo(7f, 19f)
            curveTo(5.895f, 19f, 5f, 18.105f, 5f, 17f)
            close()
        }
    }

    val arrowForwardUp: ImageVector by lazy {
        glyph("WerewolfArrowForwardUp", autoMirror = true) {
            moveTo(15f, 14f)
            lineToRelative(4f, -4f)
            lineToRelative(-4f, -4f)
            moveTo(19f, 10f)
            horizontalLineToRelative(-11f)
            arcToRelative(4f, 4f, 0f, true, false, 0f, 8f)
            horizontalLineToRelative(1f)
        }
    }

    val pin: ImageVector by lazy {
        glyph("WerewolfPin") {
            moveTo(15f, 4.5f)
            lineToRelative(-4f, 4f)
            lineToRelative(-4f, 1.5f)
            lineToRelative(-1.5f, 1.5f)
            lineToRelative(7f, 7f)
            lineToRelative(1.5f, -1.5f)
            lineToRelative(1.5f, -4f)
            lineToRelative(4f, -4f)
            moveTo(9f, 15f)
            lineToRelative(-4.5f, 4.5f)
            moveTo(14.5f, 4f)
            lineToRelative(5.5f, 5.5f)
        }
    }

    val circleCheck: ImageVector by lazy {
        glyph("WerewolfCircleCheck") {
            circle(12f, 12f, 9f)
            moveTo(9f, 12f)
            lineTo(11f, 14f)
            lineTo(15f, 10f)
        }
    }

    val circleCheckFilled: ImageVector by lazy {
        ImageVector.Builder(
            name = "WerewolfCircleCheckFilled",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f,
        ).apply {
            path(
                fill = SolidColor(Color.Black),
                pathFillType = PathFillType.EvenOdd,
            ) {
                circle(12f, 12f, 10f)
                moveTo(15.707f, 9.293f)
                arcTo(1f, 1f, 0f, false, false, 14.293f, 9.293f)
                lineTo(11f, 12.586f)
                lineTo(9.707f, 11.293f)
                arcTo(1f, 1f, 0f, false, false, 8.293f, 12.707f)
                lineTo(10.293f, 14.707f)
                arcTo(1f, 1f, 0f, false, false, 11.707f, 14.707f)
                lineTo(15.707f, 10.707f)
                arcTo(1f, 1f, 0f, false, false, 15.707f, 9.293f)
                close()
            }
        }.build()
    }

    val alertCircle: ImageVector by lazy {
        glyph("WerewolfAlertCircle") {
            circle(12f, 12f, 9f)
            moveTo(12f, 8f)
            lineTo(12f, 12f)
            moveTo(12f, 16f)
            lineTo(12.01f, 16f)
        }
    }

    val infoCircle: ImageVector by lazy {
        glyph("WerewolfInfoCircle") {
            circle(12f, 12f, 9f)
            moveTo(12f, 9f)
            lineTo(12.01f, 9f)
            moveTo(11f, 12f)
            lineTo(12f, 12f)
            lineTo(12f, 16f)
            lineTo(13f, 16f)
        }
    }

    val externalLink: ImageVector by lazy {
        glyph("WerewolfExternalLink", autoMirror = true) {
            moveTo(12f, 6f)
            horizontalLineTo(6f)
            arcTo(2f, 2f, 0f, false, false, 4f, 8f)
            verticalLineTo(18f)
            arcTo(2f, 2f, 0f, false, false, 6f, 20f)
            horizontalLineTo(16f)
            arcTo(2f, 2f, 0f, false, false, 18f, 18f)
            verticalLineTo(12f)
            moveTo(11f, 13f)
            lineTo(20f, 4f)
            moveTo(15f, 4f)
            horizontalLineTo(20f)
            verticalLineTo(9f)
        }
    }

    val search: ImageVector by lazy {
        glyph("WerewolfSearch") {
            circle(10f, 10f, 7f)
            moveTo(21f, 21f)
            lineTo(15f, 15f)
        }
    }
}

@Immutable
data class WerewolfIcons(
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
    val circleCheck: ImageVector = WerewolfIconDefaults.circleCheck,
    val circleCheckFilled: ImageVector = WerewolfIconDefaults.circleCheckFilled,
    val alertCircle: ImageVector = WerewolfIconDefaults.alertCircle,
    val infoCircle: ImageVector = WerewolfIconDefaults.infoCircle,
    val circleDashed: ImageVector = WerewolfIconDefaults.circleDashed,
    val copy: ImageVector = WerewolfIconDefaults.copy,
    val calendar: ImageVector = WerewolfIconDefaults.calendar,
    val clock: ImageVector = WerewolfIconDefaults.clock,
    val star: ImageVector = WerewolfIconDefaults.star,
    val starFilled: ImageVector = WerewolfIconDefaults.starFilled,
    val gripVertical: ImageVector = WerewolfIconDefaults.gripVertical,
    val file: ImageVector = WerewolfIconDefaults.file,
    val fileText: ImageVector = WerewolfIconDefaults.fileText,
    val filePdf: ImageVector = WerewolfIconDefaults.filePdf,
    val fileZip: ImageVector = WerewolfIconDefaults.fileZip,
    val music: ImageVector = WerewolfIconDefaults.music,
    val photo: ImageVector = WerewolfIconDefaults.photo,
    val video: ImageVector = WerewolfIconDefaults.video,
    val arrowBackUp: ImageVector = WerewolfIconDefaults.arrowBackUp,
    val arrowForwardUp: ImageVector = WerewolfIconDefaults.arrowForwardUp,
    val pin: ImageVector = WerewolfIconDefaults.pin,
    val send: ImageVector = WerewolfIconDefaults.send,
    val stop: ImageVector = WerewolfIconDefaults.stop,
    val externalLink: ImageVector = WerewolfIconDefaults.externalLink,
    val search: ImageVector = WerewolfIconDefaults.search,
) {
    companion object {
        val Default = WerewolfIcons()
    }
}

val LocalWerewolfIcons = staticCompositionLocalOf { WerewolfIcons.Default }
