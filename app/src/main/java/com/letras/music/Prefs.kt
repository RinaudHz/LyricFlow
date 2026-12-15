package com.letras.music

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.view.Display
import org.json.JSONObject

/**
 * Configurações do app. Temas, animações, fontes e tradução ficam no painel da letra
 * (como na extensão); aqui ficam as da janela: tamanho, posição, zoom, botão e taxa de atualização.
 * Largura, altura, posição e modo (tela cheia/janela) são guardados separadamente para
 * o celular em pé ("_p") e deitado ("_l").
 */
object Prefs {
    private fun sp(c: Context): SharedPreferences = c.getSharedPreferences("letras", Context.MODE_PRIVATE)

    fun landscape(c: Context): Boolean = c.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
    private fun k(c: Context, name: String) = name + if (landscape(c)) "_l" else "_p"

    // ---------- Gerais ----------
    /** Aceita também Spotify etc. Por padrão, só o YouTube Music. */
    fun allowAny(c: Context) = sp(c).getBoolean("allowAny", false)
    fun setAllowAny(c: Context, v: Boolean) = sp(c).edit().putBoolean("allowAny", v).apply()

    /** O botão flutuante só aparece com o YouTube Music na tela (precisa do "Acesso ao uso"). */
    fun onlyYtm(c: Context) = sp(c).getBoolean("onlyYtm", true)
    fun setOnlyYtm(c: Context, v: Boolean) = sp(c).edit().putBoolean("onlyYtm", v).apply()

    /** Ao sair do YouTube Music com a letra aberta, vira miniatura automaticamente (igual YouTube Premium). */
    fun autoMini(c: Context) = sp(c).getBoolean("autoMini", true)
    fun setAutoMini(c: Context, v: Boolean) = sp(c).edit().putBoolean("autoMini", v).apply()

    /** Quando houver tela externa (Samsung DeX com ou sem fio / TV), mostra o overlay nela automaticamente. */
    fun useExternalDisplay(c: Context) = sp(c).getBoolean("extDisplay", true)
    fun setUseExternalDisplay(c: Context, v: Boolean) = sp(c).edit().putBoolean("extDisplay", v).apply()

    /** Retorna a tela externa ativa (Samsung DeX com/sem fio, TV HDMI, Miracast) ou null se só houver a do celular. */
    fun externalDisplay(c: Context): Display? {
        val dm = c.getSystemService(Context.DISPLAY_SERVICE) as? DisplayManager ?: return null
        val pres = dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)
            .firstOrNull { it.displayId != Display.DEFAULT_DISPLAY && it.state != Display.STATE_OFF }
        if (pres != null) return pres
        return dm.displays.firstOrNull { it.displayId != Display.DEFAULT_DISPLAY && it.state != Display.STATE_OFF }
    }

    /** "max" = maior taxa que a tela oferece (ex.: 120 Hz) · "auto" = deixa o sistema · "60". */
    fun hz(c: Context) = sp(c).getString("hz", "max") ?: "max"
    fun setHz(c: Context, v: String) = sp(c).edit().putString("hz", v).apply()

    /** Zoom da interface do painel, em %. */
    fun ui(c: Context) = sp(c).getInt("ui", 100)

    /** Opacidade do fundo do painel, em %. */
    fun bg(c: Context) = sp(c).getInt("bg", 100)

    /** Tamanho do botão flutuante, em dp. */
    fun bubbleSize(c: Context) = sp(c).getInt("bubble", 56)

    // ---------- Por orientação ----------
    /** Tela cheia (true) ou janela (false). */
    fun big(c: Context) = sp(c).getBoolean(k(c, "big"), true)
    fun setBig(c: Context, v: Boolean) = sp(c).edit().putBoolean(k(c, "big"), v).apply()

    /** Largura/altura da janela, em % da tela (só no modo janela). */
    fun winW(c: Context) = sp(c).getInt(k(c, "w"), if (landscape(c)) 50 else 100)
    fun winH(c: Context) = sp(c).getInt(k(c, "h"), if (landscape(c)) 100 else 60)

    /** Posição da janela: "top"/"center"/"bottom" e "left"/"center"/"right". */
    fun vAlign(c: Context) = sp(c).getString(k(c, "v"), "top") ?: "top"
    fun hAlign(c: Context) = sp(c).getString(k(c, "ha"), if (landscape(c)) "right" else "center") ?: "center"

    fun bubbleX(c: Context) = sp(c).getInt(k(c, "bx"), -1)
    fun bubbleY(c: Context) = sp(c).getInt(k(c, "by"), -1)
    fun setBubble(c: Context, x: Int, y: Int) =
        sp(c).edit().putInt(k(c, "bx"), x).putInt(k(c, "by"), y).apply()

    /** Largura da miniatura (PiP), em % da tela (por orientação). */
    fun miniW(c: Context) = sp(c).getInt(k(c, "mw"), if (landscape(c)) 40 else 64)

    /** Posição da miniatura flutuante (em px, por orientação). */
    fun miniX(c: Context) = sp(c).getInt(k(c, "mx"), -1)
    fun miniY(c: Context) = sp(c).getInt(k(c, "my"), -1)
    fun setMiniPos(c: Context, x: Int, y: Int) =
        sp(c).edit().putInt(k(c, "mx"), x).putInt(k(c, "my"), y).apply()

    // ---------- Troca com o painel (JSON) ----------
    fun layoutJson(c: Context, mini: Boolean = false, tv: Boolean = false): String {
        val o = JSONObject()
        o.put("orient", if (landscape(c)) "landscape" else "portrait")
        o.put("big", big(c))
        o.put("mini", mini)
        o.put("tv", tv)
        o.put("w", winW(c))
        o.put("h", winH(c))
        o.put("mw", miniW(c))
        o.put("v", vAlign(c))
        o.put("ha", hAlign(c))
        o.put("ui", ui(c))
        o.put("bg", bg(c))
        o.put("bubble", bubbleSize(c))
        o.put("hz", hz(c))
        o.put("hzInfo", Hz.describe(c))
        return o.toString()
    }

    /** Aplica só as chaves presentes (com limites seguros). */
    fun applyLayout(c: Context, o: JSONObject) {
        val ed = sp(c).edit()
        if (o.optBoolean("reset", false)) {
            for (n in listOf("big", "w", "h", "v", "ha", "bx", "by", "mw", "mx", "my")) ed.remove(k(c, n))
            ed.remove("ui").remove("bg").remove("bubble")
        }
        if (o.has("big")) ed.putBoolean(k(c, "big"), o.getBoolean("big"))
        if (o.has("w")) ed.putInt(k(c, "w"), o.getInt("w").coerceIn(30, 100))
        if (o.has("h")) ed.putInt(k(c, "h"), o.getInt("h").coerceIn(30, 100))
        if (o.has("mw")) ed.putInt(k(c, "mw"), o.getInt("mw").coerceIn(40, 92))
        if (o.has("v")) ed.putString(k(c, "v"), o.getString("v").takeIf { it in setOf("top", "center", "bottom") } ?: "top")
        if (o.has("ha")) ed.putString(k(c, "ha"), o.getString("ha").takeIf { it in setOf("left", "center", "right") } ?: "center")
        if (o.has("ui")) ed.putInt("ui", o.getInt("ui").coerceIn(70, 160))
        if (o.has("bg")) ed.putInt("bg", o.getInt("bg").coerceIn(20, 100))
        if (o.has("bubble")) ed.putInt("bubble", o.getInt("bubble").coerceIn(40, 90))
        if (o.has("hz")) ed.putString("hz", o.getString("hz").takeIf { it in setOf("max", "auto", "60") } ?: "max")
        ed.apply()
    }
}

/** Verificações das permissões que o app usa. */
object Perms {
    /** "Acesso às notificações": é o que deixa o app enxergar o player de mídia. */
    fun listener(c: Context): Boolean {
        val flat = Settings.Secure.getString(c.contentResolver, "enabled_notification_listeners") ?: return false
        return flat.split(":").any { it.startsWith(c.packageName + "/") }
    }

    /** "Sobrepor a outros apps". */
    fun overlay(c: Context): Boolean = Settings.canDrawOverlays(c)

    /** "Acesso ao uso": só serve para saber se o YouTube Music está na tela. Opcional. */
    @Suppress("DEPRECATION")
    fun usage(c: Context): Boolean {
        val ops = c.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = if (Build.VERSION.SDK_INT >= 29) {
            ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.packageName)
        } else {
            ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.packageName)
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    /** Android 13+: aviso do serviço ativo. Opcional (o serviço funciona sem). */
    fun notifications(c: Context): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
}
