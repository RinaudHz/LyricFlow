// LyricFlow — Copyright (c) 2026 RinaudHz (https://github.com/RinaudHz/LyricFlow) — MIT License
package com.letras.music

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast

/**
 * Tela de controle: liga/desliga as letras e guia pelas permissões.
 * Temas, animações, fontes e tradução ficam no próprio painel da letra (botão ⚙), como na extensão.
 */
class MainActivity : Activity() {

    private lateinit var master: Switch
    private lateinit var miniBtn: Button
    private lateinit var tvPipBtn: Button
    private lateinit var tvBtn: Button
    private lateinit var tvInfo: TextView
    private lateinit var autoMini: Switch
    private lateinit var onlyYtm: Switch
    private lateinit var allowAny: Switch
    private lateinit var permBox: LinearLayout
    private lateinit var hzInfo: TextView
    private lateinit var hzBtn: Button

    private val ink = 0xFF0E0D12.toInt()
    private val text = 0xFFF4F0F8.toInt()
    private val dim = 0xA6F4F0F8.toInt()
    private val accent = 0xFFB9A7FF.toInt()

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    private fun tv(s: String, sp: Float, color: Int, bold: Boolean = false): TextView {
        val t = TextView(this)
        t.text = s
        t.textSize = sp
        t.setTextColor(color)
        if (bold) t.typeface = Typeface.DEFAULT_BOLD
        return t
    }

    private fun gap(h: Int): View {
        val v = View(this)
        v.layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(h))
        return v
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val scroll = ScrollView(this)
        scroll.setBackgroundColor(ink)
        scroll.isFillViewport = true
        // Android 15+ desenha por baixo das barras do sistema
        scroll.setOnApplyWindowInsetsListener { v, insets ->
            if (Build.VERSION.SDK_INT >= 30) {
                val b = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                v.setPadding(b.left, b.top, b.right, b.bottom)
            }
            insets
        }

        val col = LinearLayout(this)
        col.orientation = LinearLayout.VERTICAL
        col.setPadding(dp(24), dp(36), dp(24), dp(32))
        scroll.addView(col)
        setContentView(scroll)

        col.addView(tv("Letras", 34f, text, true))
        col.addView(gap(6))
        col.addView(tv("A letra sincronizada por cima do YouTube Music, com os mesmos temas, animações, fontes e tradução da extensão.", 15.5f, dim))
        col.addView(gap(26))

        master = Switch(this)
        master.text = "Ativar letras"
        master.textSize = 20f
        master.setTextColor(text)
        master.typeface = Typeface.DEFAULT_BOLD
        col.addView(master)
        col.addView(gap(4))
        col.addView(tv("Quando ativado, um botão flutuante aparece só enquanto o YouTube Music estiver tocando. Toque nele para abrir a letra; arraste para mudar de lugar.", 14f, dim))
        col.addView(gap(12))
        miniBtn = Button(this)
        miniBtn.text = "Abrir em modo miniatura (PiP)"
        miniBtn.setOnClickListener {
            if (!(Perms.listener(this) && Perms.overlay(this))) {
                Toast.makeText(this, "Libere as duas permissões primeiro.", Toast.LENGTH_SHORT).show()
            } else {
                OverlayService.openMini(this)
                refresh()
            }
        }
        col.addView(miniBtn)
        col.addView(gap(4))
        col.addView(tv("Abre a janelinha flutuante no estilo YouTube Premium, ajustada automaticamente e que continua na tela ao sair do YouTube Music.", 13f, dim))
        col.addView(gap(12))
        tvPipBtn = Button(this)
        tvPipBtn.text = "Abrir em Picture-in-Picture (Samsung DeX / TV)"
        tvPipBtn.setOnClickListener {
            if (!Perms.listener(this)) {
                Toast.makeText(this, "Libere o “Acesso às notificações” primeiro.", Toast.LENGTH_SHORT).show()
            } else {
                val onExt = TvLyricsActivity.launch(this, startInPip = true)
                if (onExt) {
                    Toast.makeText(this, "Picture-in-Picture aberto na TV (Samsung DeX)!", Toast.LENGTH_SHORT).show()
                }
            }
        }
        col.addView(tvPipBtn)
        col.addView(gap(8))
        tvBtn = Button(this)
        tvBtn.text = "Abrir tela cheia na TV (Samsung DeX)"
        tvBtn.setOnClickListener {
            if (!Perms.listener(this)) {
                Toast.makeText(this, "Libere o “Acesso às notificações” primeiro.", Toast.LENGTH_SHORT).show()
            } else {
                val onExt = TvLyricsActivity.launch(this, startInPip = false)
                if (onExt) {
                    Toast.makeText(this, "Letras abertas na tela da TV (Samsung DeX)!", Toast.LENGTH_SHORT).show()
                }
            }
        }
        col.addView(tvBtn)
        col.addView(gap(4))
        tvInfo = tv("", 13f, dim)
        col.addView(tvInfo)

        col.addView(gap(30))
        col.addView(tv("Antes de ativar", 18f, text, true))
        permBox = LinearLayout(this)
        permBox.orientation = LinearLayout.VERTICAL
        col.addView(permBox)

        col.addView(gap(26))
        col.addView(tv("Opções", 18f, text, true))
        col.addView(gap(8))
        autoMini = Switch(this)
        autoMini.text = "Modo miniatura ao sair do YouTube Music"
        autoMini.textSize = 15.5f
        autoMini.setTextColor(text)
        col.addView(autoMini)
        col.addView(tv("Se a letra estiver aberta quando você sair do YouTube Music, ela vira miniatura e permanece na tela sobre qualquer app.", 13f, dim))
        col.addView(gap(16))
        onlyYtm = Switch(this)
        onlyYtm.text = "Esconder o botão fora do YouTube Music"
        onlyYtm.textSize = 15.5f
        onlyYtm.setTextColor(text)
        col.addView(onlyYtm)
        col.addView(tv("Usa o “Acesso ao uso” acima. Sem ele, o botão aparece sobre qualquer app enquanto a música toca.", 13f, dim))
        col.addView(gap(16))
        allowAny = Switch(this)
        allowAny.text = "Aceitar também outros players (Spotify etc.)"
        allowAny.textSize = 15.5f
        allowAny.setTextColor(text)
        col.addView(allowAny)
        col.addView(tv("Por padrão só o YouTube Music é acompanhado.", 13f, dim))

        col.addView(gap(30))
        col.addView(tv("Fluidez", 18f, text, true))
        col.addView(gap(6))
        hzInfo = tv("", 13.5f, dim)
        col.addView(hzInfo)
        col.addView(gap(8))
        hzBtn = Button(this)
        hzBtn.setOnClickListener {
            val next = when (Prefs.hz(this)) { "max" -> "auto"; "auto" -> "60"; else -> "max" }
            Prefs.setHz(this, next)
            applyHz()
            OverlayService.refresh(this)
            refresh()
        }
        col.addView(hzBtn)
        col.addView(gap(6))
        col.addView(
            tv(
                "“Máxima” pede à tela o maior modo (ex.: 120 Hz) para as janelas do app. Se o aparelho continuar em 60 Hz, " +
                    "veja em Configurações ▸ Tela ▸ Suavidade de movimento (Alta/Adaptável) e desligue a economia de bateria. " +
                    "No painel, ⚙ ▸ Desempenho ajusta os efeitos visuais.",
                12.5f, dim
            )
        )

        col.addView(gap(30))
        col.addView(tv("Como usar", 18f, text, true))
        col.addView(gap(6))
        col.addView(
            tv(
                "1. Libere as permissões e ligue “Ativar letras”.\n" +
                    "2. Abra o YouTube Music e toque uma música.\n" +
                    "3. Toque no botão flutuante para abrir a letra.\n" +
                    "4. No painel: ⚙ temas, animações, fontes, tamanhos do texto, tela e janela (largura, altura, posição, zoom, fundo, miniatura) e desempenho · 🔍 trocar a versão da letra · Miniatura (janelinha flutuante estilo YouTube Premium que permanece na tela fora do YouTube Music) · ⤢ tela cheia ou janela · × volta ao botão.\n" +
                    "Funciona em pé e deitado, com configurações separadas para cada orientação.",
                14.5f, dim
            )
        )

        col.addView(gap(26))
        val help = Button(this)
        help.text = "A permissão está bloqueada ou cinza?"
        help.setOnClickListener {
            Toast.makeText(
                this,
                "Toque em ⋮ no canto e escolha “Permitir configurações restritas”. Depois volte e ative.",
                Toast.LENGTH_LONG
            ).show()
            startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        }
        col.addView(help)
        col.addView(gap(6))
        col.addView(tv("No Android 13+, apps instalados fora da loja precisam dessa liberação extra.", 12.5f, dim))

        // Rodapé com autoria e link para a conta GitHub
        col.addView(gap(28))
        val credit = tv("LyricFlow · por @RinaudHz\ngithub.com/RinaudHz/LyricFlow", 13f, accent, true)
        credit.gravity = Gravity.CENTER_HORIZONTAL
        credit.setPadding(dp(8), dp(12), dp(8), dp(16))
        credit.setOnClickListener {
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(AUTHOR_URL)))
            } catch (e: Exception) { /* sem navegador */ }
        }
        col.addView(credit)
    }

    companion object {
        const val AUTHOR = "RinaudHz"
        const val AUTHOR_URL = "https://github.com/RinaudHz/LyricFlow"
    }

    override fun onResume() {
        super.onResume()
        applyHz()
        refresh()
    }

    /** Pede a taxa de atualização escolhida também para esta tela. */
    private fun applyHz() {
        val lp = window.attributes
        Hz.apply(this, lp)
        window.attributes = lp
    }

    private fun permRow(title: String, desc: String, ok: Boolean, action: String, onClick: () -> Unit): View {
        val row = LinearLayout(this)
        row.orientation = LinearLayout.HORIZONTAL
        row.gravity = Gravity.CENTER_VERTICAL
        row.setPadding(0, dp(10), 0, dp(10))

        val txt = LinearLayout(this)
        txt.orientation = LinearLayout.VERTICAL
        txt.addView(tv(title, 16f, text, true))
        txt.addView(tv(desc, 13f, dim))
        row.addView(txt, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))

        if (ok) {
            val check = tv("✓", 24f, accent, true)
            check.setPadding(dp(14), 0, dp(8), 0)
            row.addView(check)
        } else {
            val b = Button(this)
            b.text = action
            b.setOnClickListener { onClick() }
            row.addView(b)
        }
        return row
    }

    private fun refresh() {
        val l = Perms.listener(this)
        val o = Perms.overlay(this)
        val n = Perms.notifications(this)
        val u = Perms.usage(this)

        permBox.removeAllViews()
        permBox.addView(
            permRow("Acesso às notificações", "Deixa o app ver a música e o tempo do YouTube Music. Não lê suas notificações.", l, "Abrir") {
                startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            }
        )
        permBox.addView(
            permRow("Aparecer sobre outros apps", "Necessário para mostrar o botão e a letra por cima do YouTube Music.", o, "Abrir") {
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            }
        )
        permBox.addView(
            permRow("Avisos do app (opcional)", "Mostra o aviso “Letras ativadas” com atalho para desativar.", n, "Permitir") {
                if (Build.VERSION.SDK_INT >= 33) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            }
        )
        permBox.addView(
            permRow("Acesso ao uso (opcional)", "Só para saber quando o YouTube Music está na tela e esconder o botão nos outros apps.", u, "Abrir") {
                startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
            }
        )

        // chave principal
        master.setOnCheckedChangeListener(null)
        master.isEnabled = l && o
        master.isChecked = OverlayService.running
        master.setOnCheckedChangeListener { _, on ->
            if (on) {
                if (!(Perms.listener(this) && Perms.overlay(this))) {
                    master.isChecked = false
                    Toast.makeText(this, "Libere as duas permissões primeiro.", Toast.LENGTH_SHORT).show()
                } else {
                    OverlayService.start(this)
                }
            } else {
                OverlayService.stop(this)
            }
        }

        // fluidez
        hzInfo.text = Hz.describe(this).ifEmpty { "Não foi possível ler os modos da tela." }
        hzBtn.text = "Taxa de atualização: " + when (Prefs.hz(this)) {
            "max" -> "Máxima"
            "60" -> "60 Hz"
            else -> "Automática"
        }

        // opções
        miniBtn.isEnabled = l && o
        tvPipBtn.isEnabled = l
        tvBtn.isEnabled = l
        val ext = Prefs.externalDisplay(this)
        tvInfo.text = if (ext != null) {
            "Tela externa detectada (${ext.name}). Usa Picture-in-Picture nativo do Android (sem bugs no DeX), com controles de mídia, tela sempre acesa e Modo Cinema."
        } else {
            "Usa Picture-in-Picture nativo do Android (16:9), ideal para Samsung DeX com fio ou sem fio: basta sair para o YouTube Music que a letra vira PiP automaticamente."
        }
        autoMini.setOnCheckedChangeListener(null)
        autoMini.isChecked = Prefs.autoMini(this)
        autoMini.setOnCheckedChangeListener { _, v -> Prefs.setAutoMini(this, v) }
        onlyYtm.setOnCheckedChangeListener(null)
        onlyYtm.isChecked = Prefs.onlyYtm(this)
        onlyYtm.setOnCheckedChangeListener { _, v -> Prefs.setOnlyYtm(this, v) }
        allowAny.setOnCheckedChangeListener(null)
        allowAny.isChecked = Prefs.allowAny(this)
        allowAny.setOnCheckedChangeListener { _, v -> Prefs.setAllowAny(this, v) }
    }
}
