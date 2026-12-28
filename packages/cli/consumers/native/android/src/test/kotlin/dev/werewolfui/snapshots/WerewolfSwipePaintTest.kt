package dev.werewolfui.snapshots

import app.cash.paparazzi.Paparazzi
import app.cash.paparazzi.Snapshot
import app.cash.paparazzi.SnapshotHandler
import com.android.ide.common.rendering.api.SessionParams
import dev.werewolfui.WerewolfList
import dev.werewolfui.runtime.WerewolfListAction
import dev.werewolfui.runtime.WerewolfListActionTone
import dev.werewolfui.WerewolfListItem
import dev.werewolfui.WerewolfListVariant
import dev.werewolfui.runtime.WerewolfText
import java.awt.image.BufferedImage
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

// A bleed is a few dozen pixels, far under what a picture comparison allows, so they are counted.
class WerewolfSwipePaintTest {
    private var reddish = -1

    private val counter = object : SnapshotHandler {
        override fun newFrameHandler(snapshot: Snapshot, frameCount: Int, fps: Int) = object : SnapshotHandler.FrameHandler {
            override fun handle(image: BufferedImage) {
                reddish = (0 until image.width).sumOf { x ->
                    (0 until image.height).count { y ->
                        val pixel = image.getRGB(x, y)
                        val red = pixel shr 16 and 0xff
                        red - (pixel shr 8 and 0xff) > 5 && red - (pixel and 0xff) > 5
                    }
                }
            }

            override fun close() = Unit
        }

        override fun close() = Unit
    }

    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = WerewolfSnapshotConfig.darkDevice(WerewolfSnapshotConfig.STANDARD_FONT_SCALE),
        renderingMode = SessionParams.RenderingMode.V_SCROLL,
        showSystemUi = false,
        snapshotHandler = counter,
    )

    @Test
    fun aClosedRowPaintsNothingOfItsActions() {
        paparazzi.snapshot {
            WerewolfSnapshotSurface {
                WerewolfList(label = "Customers", variant = WerewolfListVariant.Cards) {
                    WerewolfListItem(
                        title = { WerewolfText("Acme Inc") },
                        onClick = {},
                        trailingActions = listOf(WerewolfListAction(label = "Delete", onClick = {}, tone = WerewolfListActionTone.Danger) { WerewolfText("x") }),
                    )
                }
            }
        }
        assertEquals("pixels of the Delete tile", 0, reddish)
    }
}
