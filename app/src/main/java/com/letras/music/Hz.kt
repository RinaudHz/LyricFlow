package com.letras.music

import android.content.Context
import android.hardware.display.DisplayManager
import android.os.Build
import android.view.Display
import android.view.View
import android.view.WindowManager
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Taxa de atualização da tela.
 * Por padrão o Android pode manter janelas flutuantes em 60 Hz; aqui pedimos o modo de maior
 * taxa (com a mesma resolução) para as nossas janelas. É um pedido, não uma ordem: o ajuste
 * "Suavidade de movimento" do aparelho e o modo de economia de bateria ainda podem limitar.
 */
object Hz {
    private fun display(c: Context): Display? =
        (c.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager).getDisplay(Display.DEFAULT_DISPLAY)

    /** Modos com a mesma resolução do atual, do menor para o maior refresh. */
    fun modes(c: Context): List<Display.Mode> {
        val d = display(c) ?: return emptyList()
        val cur = d.mode
        return d.supportedModes
            .filter { it.physicalWidth == cur.physicalWidth && it.physicalHeight == cur.physicalHeight }
            .sortedBy { it.refreshRate }
    }

    fun best(c: Context): Display.Mode? = modes(c).lastOrNull()

    private fun nearest(c: Context, hz: Float): Display.Mode? = modes(c).minByOrNull { abs(it.refreshRate - hz) }

    /** Preenche o pedido de taxa nos parâmetros de uma janela, conforme a preferência. */
    fun apply(c: Context, lp: WindowManager.LayoutParams) {
        val m = when (Prefs.hz(c)) {
            "max" -> best(c)
            "60" -> nearest(c, 60f)
            else -> null // automático: o sistema decide
        }
        if (m != null) {
            lp.preferredDisplayModeId = m.modeId
            lp.preferredRefreshRate = m.refreshRate
        } else {
            lp.preferredDisplayModeId = 0
            lp.preferredRefreshRate = 0f
        }
    }

    /** Android 15+: voto de taxa de quadros da própria view (via reflexão, por causa do compileSdk). */
    fun hint(c: Context, v: View) {
        if (Build.VERSION.SDK_INT < 35) return
        val rate = when (Prefs.hz(c)) {
            "max" -> best(c)?.refreshRate ?: 0f
            "60" -> 60f
            else -> 0f
        }
        try {
            View::class.java.getMethod("setRequestedFrameRate", Float::class.javaPrimitiveType).invoke(v, rate)
        } catch (e: Exception) {
            // sem suporte: só o pedido da janela vale
        }
    }

    /** Texto para mostrar a pessoa, ex.: "Tela: 60, 90, 120 Hz · agora em 120 Hz". */
    fun describe(c: Context): String {
        val list = modes(c).map { it.refreshRate.roundToInt() }.distinct()
        if (list.isEmpty()) return ""
        val now = display(c)?.refreshRate?.roundToInt() ?: 0
        return "Tela: " + list.joinToString(", ") + " Hz" + if (now > 0) " · agora em $now Hz" else ""
    }
}
