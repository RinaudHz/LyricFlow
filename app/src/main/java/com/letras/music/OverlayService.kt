// LyricFlow — Copyright (c) 2026 RinaudHz (https://github.com/RinaudHz/LyricFlow) — MIT License
package com.letras.music

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.Icon
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.view.ContextThemeWrapper
import android.view.Display
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowManager
import android.view.animation.PathInterpolator
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Serviço que fica ligado enquanto "Letras" estiver ativado.
 *
 *  - Lê o que o YouTube Music está tocando (MediaTracker).
 *  - Mostra um botão flutuante só enquanto há música do YouTube Music (e, se a pessoa deu o
 *    "Acesso ao uso", só com o app na tela).
 *  - Ao tocar no botão, abre o painel de letras por cima do app: é a própria extensão
 *    (content.js + overlay.css) rodando numa WebView. Fechar o painel volta ao botão.
 *  - Tamanho, posição e modo da janela são guardados por orientação (em pé / deitado) e
 *    as janelas pedem a maior taxa de atualização da tela (ex.: 120 Hz).
 */
class OverlayService : Service() {

    private lateinit var wm: WindowManager
    private lateinit var uiCtx: Context
    private lateinit var displayMgr: DisplayManager
    private lateinit var web: WebView
    private lateinit var panelRoot: PanelRoot
    private lateinit var tracker: MediaTracker
    private lateinit var fg: ForegroundWatcher

    private var activeDisplayId = Display.DEFAULT_DISPLAY
    private var isExternalDisplay = false
    private var externalOverlayFailed = false

    private var bubble: ImageView? = null
    private var bubbleParams: WindowManager.LayoutParams? = null
    private var bubbleShown = false

    private val main = Handler(Looper.getMainLooper())
    private val io = Executors.newFixedThreadPool(4)

    private val displayListener = object : DisplayManager.DisplayListener {
        override fun onDisplayAdded(displayId: Int) { main.post { externalOverlayFailed = false; rebindDisplayIfNeeded() } }
        override fun onDisplayRemoved(displayId: Int) { main.post { externalOverlayFailed = false; rebindDisplayIfNeeded() } }
        override fun onDisplayChanged(displayId: Int) { main.post { rebindDisplayIfNeeded() } }
    }

    private var expanded = false
    private var mini = false
    private var orientationMode = "auto" // "auto" | "landscape" | "portrait"
    private var panelLp: WindowManager.LayoutParams? = null
    private var pipAnim: ValueAnimator? = null
    private val sysKeyReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != Intent.ACTION_CLOSE_SYSTEM_DIALOGS) return
            val reason = intent.getStringExtra("reason") ?: ""
            if (reason == "homekey" || reason == "recentapps" || reason == "fs_gesture") {
                main.post {
                    if (expanded && !mini) setMiniMode(true)
                }
            }
        }
    }
    private var hasSession = false
    private var lastSessionAt = 0L
    private var lastNone = false
    private var useFg = false
    private var fgCheckAt = 0L
    private var insets = intArrayOf(0, 0, 0, 0) // topo, direita, base, esquerda (px)

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = true
        displayMgr = getSystemService(DISPLAY_SERVICE) as DisplayManager
        bindTargetDisplay(forceDefault = false)
        displayMgr.registerDisplayListener(displayListener, main)
        try {
            val f = IntentFilter(Intent.ACTION_CLOSE_SYSTEM_DIALOGS)
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(sysKeyReceiver, f, Context.RECEIVER_EXPORTED)
            else @Suppress("DEPRECATION") registerReceiver(sysKeyReceiver, f)
        } catch (e: Exception) { /* ok */ }
        createChannel()
        startForeground(NOTIF_ID, notification()) // precisa ser a primeira coisa (prazo de 5 s)

        fg = ForegroundWatcher(this)
        buildPanel()
        buildBubble()
        tracker = MediaTracker(
            this,
            accept = { pkg -> Prefs.allowAny(this) || pkg in MediaTracker.YT_MUSIC },
            onState = { json, has -> onState(json, has) },
            onArt = { key, data ->
                js("window.__lsyt&&__lsyt.onArt(${JSONObject.quote(key)},${JSONObject.quote(data)})")
            }
        )
        tracker.start()
    }

    /** Vincula uiCtx e WindowManager à tela principal (no DeX/TV, o Picture-in-Picture nativo da TvLyricsActivity não buga). */
    private fun bindTargetDisplay(forceDefault: Boolean) {
        uiCtx = this
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        activeDisplayId = Display.DEFAULT_DISPLAY
        isExternalDisplay = false
    }

    private fun rebindDisplayIfNeeded() {
        // Mantém o overlay na tela do celular para evitar WebView invisível no DeX; na TV use TvLyricsActivity (PiP nativo).
    }

    private fun targetMetrics() = uiCtx.resources.displayMetrics

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_SHOW -> if (hasSession) {
                if (expanded && mini) setMiniMode(false) else { mini = false; expand() }
            }
            ACTION_MINI -> {
                if (expanded) setMiniMode(true) else { mini = true; expand() }
            }
            ACTION_STOP -> stopSelf()
            ACTION_REFRESH -> {
                externalOverlayFailed = false
                rebindDisplayIfNeeded()
                applyLayoutJson("{}") // preferências mudaram na tela principal
            }
        }
        return START_NOT_STICKY
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (!::wm.isInitialized) return
        // girou a tela: recalcula a janela e o botão para a nova orientação
        if (expanded) {
            try { wm.updateViewLayout(panelRoot, panelParams()) } catch (e: Exception) { /* ok */ }
        }
        placeBubble()
        pushLayout()
        pushInsets()
    }

    override fun onDestroy() {
        running = false
        pipAnim?.cancel()
        try { unregisterReceiver(sysKeyReceiver) } catch (e: Exception) { /* ok */ }
        try { displayMgr.unregisterDisplayListener(displayListener) } catch (e: Exception) { /* ok */ }
        tracker.stop()
        main.removeCallbacksAndMessages(null)
        collapse(false)
        hideBubble()
        panelRoot.removeAllViews()
        web.destroy()
        io.shutdown()
        super.onDestroy()
    }

    // ---------- Notificação do serviço ----------
    private fun createChannel() {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "Letras", NotificationManager.IMPORTANCE_LOW))
    }

    private fun notification(): Notification {
        val f = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), f)
        val show = PendingIntent.getService(this, 1, Intent(this, OverlayService::class.java).setAction(ACTION_SHOW), f)
        val openMini = PendingIntent.getService(this, 3, Intent(this, OverlayService::class.java).setAction(ACTION_MINI), f)
        val stop = PendingIntent.getService(this, 2, Intent(this, OverlayService::class.java).setAction(ACTION_STOP), f)
        val icon = Icon.createWithResource(this, R.drawable.ic_fg)
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_fg)
            .setContentTitle("Letras ativadas")
            .setContentText("Toque uma música no YouTube Music e use o botão flutuante.")
            .setContentIntent(open)
            .setOngoing(true)
            .addAction(Notification.Action.Builder(icon, "Abrir letra", show).build())
            .addAction(Notification.Action.Builder(icon, "Miniatura", openMini).build())
            .addAction(Notification.Action.Builder(icon, "Desativar", stop).build())
            .build()
    }

    // ---------- Estado vindo do player ----------
    private fun onState(json: String, has: Boolean) {
        hasSession = has
        if (has) lastSessionAt = SystemClock.elapsedRealtime()
        // sem música: não precisa reenviar "nada" todo segundo
        if (!has && lastNone) { updateVisibility(); return }
        lastNone = !has

        val now = SystemClock.elapsedRealtime()
        if (now >= fgCheckAt) { // confere a cada 5 s se o "Acesso ao uso" está valendo
            fgCheckAt = now + 5000
            useFg = !Prefs.allowAny(this) && Prefs.onlyYtm(this) && Perms.usage(this)
        }
        if (useFg) fg.poll()

        js("window.__lsyt&&__lsyt.onNative($json)")
        updateVisibility()
    }

    private fun foregroundOk(): Boolean {
        if (!useFg) return true
        val p = fg.pkg ?: return true
        return p in MediaTracker.YT_MUSIC
    }

    /**
     * No modo Miniatura, a janelinha NUNCA some ao sair do YouTube Music — permanece flutuando
     * sobre a tela inicial ou qualquer outro app (igual ao YouTube Premium).
     * Se "Modo miniatura automático" estiver ligado e o usuário sair do YouTube Music com o painel
     * aberto, o painel encolhe automaticamente para Miniatura em vez de fechar.
     */
    private fun updateVisibility() {
        if (expanded && mini) {
            // Na miniatura, só recolhe se o player realmente morreu há mais de 3 s (evita piscar ao trocar de app)
            if (!hasSession && lastSessionAt > 0L && SystemClock.elapsedRealtime() - lastSessionAt > 3000L) {
                collapse(true)
            }
            return
        }
        val fgOk = foregroundOk()
        if (expanded && !fgOk && hasSession && Prefs.autoMini(this)) {
            setMiniMode(true)
            return
        }
        val show = hasSession && fgOk
        if (!show) {
            if (expanded) { collapse(true); return } // collapse chama updateVisibility de novo
            hideBubble()
        } else if (!expanded) {
            showBubble()
        }
    }

    private fun js(code: String) {
        try { web.evaluateJavascript(code, null) } catch (e: Exception) { /* WebView reiniciando */ }
    }

    // ---------- Painel (WebView com a extensão) ----------
    private fun createWeb() {
        val ctx = ContextThemeWrapper(this, android.R.style.Theme_DeviceDefault)
        web = WebView(ctx)
        web.setBackgroundColor(Color.TRANSPARENT)
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowContentAccess = false
        web.addJavascriptInterface(Bridge(), "Android")
        web.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                if (::tracker.isInitialized) tracker.refreshArt() // a capa é reenviada no próximo ciclo
                pushInsets()
                pushLayout()
                if (expanded) js("window.__lsyt&&__lsyt.show&&__lsyt.show(${Prefs.big(this@OverlayService)},$mini)")
            }

            // O processo de renderização morreu (pouca memória, etc.): recria a WebView em vez de fechar o app.
            override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                main.post { rebuildWeb() }
                return true
            }
        }
        Hz.hint(this, web)
        web.loadUrl("file:///android_asset/index.html")
    }

    private fun buildPanel() {
        createWeb()
        panelRoot = PanelRoot(
            ContextThemeWrapper(this, android.R.style.Theme_DeviceDefault),
            onBack = { if (expanded && !mini) setMiniMode(true) else collapse(true) },
            onDrag = { dx, dy, done -> dragMini(dx, dy, done) }
        )
        panelRoot.addView(
            web,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        panelRoot.setOnApplyWindowInsetsListener { _, wi -> readInsets(wi); wi }
    }

    private fun statusBarPx(): Int {
        if (insets[0] > 0) return insets[0]
        val id = resources.getIdentifier("status_bar_height", "dimen", "android")
        return if (id > 0) resources.getDimensionPixelSize(id) else dp(28)
    }

    private fun dragMini(dx: Int, dy: Int, done: Boolean) {
        if (!expanded || !mini) return
        val lp = panelLp ?: return
        val m = targetMetrics()
        val margin = dp(6)
        val maxX = (m.widthPixels - lp.width - margin).coerceAtLeast(margin)
        val maxY = (m.heightPixels - lp.height - margin).coerceAtLeast(margin)
        lp.x = (lp.x + dx).coerceIn(margin, maxX)
        lp.y = (lp.y + dy).coerceIn(margin, maxY)
        try { wm.updateViewLayout(panelRoot, lp) } catch (e: Exception) { /* ok */ }
        if (done) Prefs.setMiniPos(this, lp.x, lp.y)
    }

    private fun setMiniMode(on: Boolean) {
        if (mini == on && expanded) return
        pipAnim?.cancel()
        panelRoot.animate().cancel()
        val m = targetMetrics()

        mini = on
        panelRoot.miniDrag = on
        if (expanded) {
            val target = panelParams()
            val curve = PathInterpolator(0.2f, 0.9f, 0.25f, 1f)
            if (on) {
                // Anima na GPU encolhendo na direção da posição alvo (zero re-layout da WebView durante o shrink!)
                val toX = target.x + target.width * 0.5f
                val toY = target.y + target.height * 0.5f
                panelRoot.pivotX = toX.coerceIn(0f, m.widthPixels.toFloat())
                panelRoot.pivotY = toY.coerceIn(0f, m.heightPixels.toFloat())
                panelRoot.animate()
                    .scaleX(0.45f)
                    .scaleY(0.45f)
                    .alpha(0.35f)
                    .setDuration(170L)
                    .setInterpolator(curve)
                    .withEndAction {
                        if (!expanded || !mini) return@withEndAction
                        js("window.__lsyt&&__lsyt.setMini&&__lsyt.setMini(true)")
                        panelLp = target
                        try { wm.updateViewLayout(panelRoot, target) } catch (e: Exception) { /* ok */ }
                        pushInsets()
                        panelRoot.pivotX = target.width * 0.5f
                        panelRoot.pivotY = target.height * 0.5f
                        panelRoot.scaleX = 0.88f
                        panelRoot.scaleY = 0.88f
                        panelRoot.alpha = 0.7f
                        panelRoot.animate()
                            .scaleX(1f)
                            .scaleY(1f)
                            .alpha(1f)
                            .setDuration(190L)
                            .setInterpolator(curve)
                            .start()
                    }
                    .start()
            } else {
                // Expansão de PiP -> Tela cheia: 1 único updateViewLayout + grow suave na GPU
                js("window.__lsyt&&__lsyt.setMini&&__lsyt.setMini(false)")
                panelLp = target
                try { wm.updateViewLayout(panelRoot, target) } catch (e: Exception) { /* ok */ }
                pushInsets()
                panelRoot.pivotX = m.widthPixels * 0.5f
                panelRoot.pivotY = m.heightPixels * 0.5f
                panelRoot.scaleX = 0.86f
                panelRoot.scaleY = 0.86f
                panelRoot.alpha = 0.55f
                panelRoot.animate()
                    .scaleX(1f)
                    .scaleY(1f)
                    .alpha(1f)
                    .setDuration(240L)
                    .setInterpolator(curve)
                    .start()
            }
        }
        pushLayout()
    }

    private fun rebuildWeb() {
        try {
            panelRoot.removeView(web)
            web.destroy()
        } catch (e: Exception) { /* ok */ }
        createWeb()
        panelRoot.addView(
            web,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
    }

    /** Janela do painel: tela cheia, janela normal ou miniatura flutuante 16:9 (estilo YouTube Premium). */
    @Suppress("DEPRECATION")
    private fun panelParams(): WindowManager.LayoutParams {
        val m = targetMetrics()
        val lp = if (mini) {
            val w = (m.widthPixels * Prefs.miniW(this) / 100).coerceAtLeast(dp(190))
            val h = (w * 9 / 16).coerceIn(dp(108), (m.heightPixels * 0.42f).toInt().coerceAtLeast(dp(108)))
            WindowManager.LayoutParams(
                w, h,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
                    WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT
            ).also { p ->
                p.gravity = Gravity.TOP or Gravity.START
                val margin = dp(8)
                val maxX = (m.widthPixels - w - margin).coerceAtLeast(margin)
                val maxY = (m.heightPixels - h - margin).coerceAtLeast(margin)
                val sx = Prefs.miniX(this)
                val sy = Prefs.miniY(this)
                p.x = (if (sx >= 0) sx else dp(12)).coerceIn(margin, maxX)
                p.y = (if (sy >= 0) sy else statusBarPx() + dp(48)).coerceIn(margin, maxY)
            }
        } else {
            WindowManager.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
                    WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT
            ).also { p ->
                p.gravity = Gravity.TOP or Gravity.START
                p.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE // teclado na busca de letra
                p.screenOrientation = when (orientationMode) {
                    "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                    else -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                }
                if (Build.VERSION.SDK_INT >= 30) {
                    p.fitInsetsTypes = 0
                }
            }
        }
        if (isExternalDisplay) {
            lp.flags = lp.flags or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        }
        if (Build.VERSION.SDK_INT >= 28) {
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        Hz.apply(this, lp) // pede 120 Hz (ou o que estiver escolhido)
        lp.title = "Letras"
        panelLp = lp
        return lp
    }

    private fun expand() {
        if (expanded) return
        hideBubble()
        panelRoot.miniDrag = mini
        try {
            panelRoot.alpha = 0f
            panelRoot.scaleX = 0.96f
            panelRoot.scaleY = 0.96f
            wm.addView(panelRoot, panelParams())
            expanded = true
            panelRoot.animate()
                .alpha(1f).scaleX(1f).scaleY(1f)
                .setDuration(240L)
                .setInterpolator(PathInterpolator(0.2f, 0.9f, 0.25f, 1f))
                .start()
        } catch (e: Exception) { // sem permissão ou tela externa recusou overlay: tenta tela principal
            if (isExternalDisplay) {
                externalOverlayFailed = true
                bindTargetDisplay(forceDefault = true)
                try {
                    wm.addView(panelRoot, panelParams())
                    expanded = true
                } catch (e2: Exception) {
                    mini = false
                    panelRoot.miniDrag = false
                    updateVisibility()
                    return
                }
            } else {
                mini = false
                panelRoot.miniDrag = false
                updateVisibility()
                return
            }
        }
        Hz.hint(this, panelRoot)
        js("window.__lsyt&&__lsyt.show&&__lsyt.show(true,$mini)")
        pushLayout()
        pushInsets()
    }

    private fun collapse(tellPage: Boolean) {
        if (!expanded) return
        expanded = false
        mini = false
        panelRoot.miniDrag = false
        panelLp = null
        try { wm.removeView(panelRoot) } catch (e: Exception) { /* já removida */ }
        if (tellPage) js("window.__lsyt&&__lsyt.hide&&__lsyt.hide()")
        updateVisibility()
    }

    @Suppress("DEPRECATION")
    private fun readInsets(wi: WindowInsets) {
        insets = if (Build.VERSION.SDK_INT >= 30) {
            val i = wi.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            intArrayOf(i.top, i.right, i.bottom, i.left)
        } else {
            intArrayOf(wi.systemWindowInsetTop, wi.systemWindowInsetRight, wi.systemWindowInsetBottom, wi.systemWindowInsetLeft)
        }
        pushInsets()
    }

    /** Passa as margens do sistema (em px CSS) para o painel não ficar embaixo das barras. */
    private fun pushInsets() {
        val d = targetMetrics().density
        var top = insets[0]
        if (top == 0 && !isExternalDisplay) { // algumas telas não informam a barra de status para janelas flutuantes
            val id = resources.getIdentifier("status_bar_height", "dimen", "android")
            if (id > 0) top = resources.getDimensionPixelSize(id)
        }
        js("window.__lsyt&&__lsyt.insets&&__lsyt.insets(${top / d},${insets[1] / d},${insets[2] / d},${insets[3] / d})")
    }

    /** Envia ao painel os valores atuais (orientação, tamanhos, zoom, fundo, Hz...). */
    private fun pushLayout() {
        js("window.__lsyt&&__lsyt.layout&&__lsyt.layout(${Prefs.layoutJson(this, mini, isExternalDisplay)})")
    }

    /** O painel (menu ⚙ › Tela e janela) mudou alguma coisa. */
    private fun applyLayoutJson(json: String) {
        try { Prefs.applyLayout(this, JSONObject(json)) } catch (e: Exception) { return }
        if (expanded) {
            try { wm.updateViewLayout(panelRoot, panelParams()) } catch (e: Exception) { /* ok */ }
            pushInsets()
        }
        resizeBubble()
        pushLayout()
    }

    // ---------- Botão flutuante ----------
    private fun dp(v: Int) = (v * targetMetrics().density).toInt()
    private fun bubbleSizePx() = dp(Prefs.bubbleSize(this))

    private fun buildBubble() {
        val v = ImageView(this)
        v.setImageResource(R.drawable.ic_fg)
        v.scaleType = ImageView.ScaleType.FIT_CENTER
        v.setPadding(dp(3), dp(3), dp(3), dp(3))
        val bg = GradientDrawable()
        bg.shape = GradientDrawable.OVAL
        bg.setColor(0xF02A2145.toInt())
        bg.setStroke(dp(2), 0x80FFFFFF.toInt())
        v.background = bg
        v.contentDescription = "Abrir letra"
        bubble = v

        val size = bubbleSizePx()
        val lp = WindowManager.LayoutParams(
            size, size,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )
        lp.gravity = Gravity.TOP or Gravity.START
        Hz.apply(this, lp)
        bubbleParams = lp
        placeBubble()

        // toque abre a letra; arrastar muda de lugar e encosta numa das bordas
        val slop = ViewConfiguration.get(this).scaledTouchSlop
        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        var moved = false
        v.setOnTouchListener { _, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY; startX = lp.x; startY = lp.y; moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = e.rawX - downX
                    val dy = e.rawY - downY
                    if (!moved && (Math.abs(dx) > slop || Math.abs(dy) > slop)) moved = true
                    if (moved) {
                        lp.x = (startX + dx).toInt()
                        lp.y = (startY + dy).toInt()
                        try { wm.updateViewLayout(v, lp) } catch (ex: Exception) { /* ok */ }
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) expand() else snapBubble()
                    true
                }
                else -> false
            }
        }
    }

    /** Coloca o botão na posição guardada para a orientação atual, sem sair da tela. */
    private fun placeBubble() {
        val lp = bubbleParams ?: return
        val m = targetMetrics()
        val size = bubbleSizePx()
        lp.width = size
        lp.height = size
        val sx = Prefs.bubbleX(this)
        val sy = Prefs.bubbleY(this)
        lp.x = (if (sx >= 0) sx else m.widthPixels - size - dp(6)).coerceIn(0, (m.widthPixels - size).coerceAtLeast(0))
        lp.y = (if (sy >= 0) sy else (m.heightPixels * 0.35f).toInt())
            .coerceIn(dp(24), (m.heightPixels - size - dp(24)).coerceAtLeast(dp(24)))
        Hz.apply(this, lp)
        val v = bubble
        if (bubbleShown && v != null) {
            try { wm.updateViewLayout(v, lp) } catch (e: Exception) { /* ok */ }
        }
    }

    private fun resizeBubble() = placeBubble()

    private fun snapBubble() {
        val lp = bubbleParams ?: return
        val v = bubble ?: return
        val m = targetMetrics()
        val size = bubbleSizePx()
        lp.x = if (lp.x + size / 2 < m.widthPixels / 2) dp(6) else m.widthPixels - size - dp(6)
        lp.y = lp.y.coerceIn(dp(24), (m.heightPixels - size - dp(24)).coerceAtLeast(dp(24)))
        try { wm.updateViewLayout(v, lp) } catch (e: Exception) { /* ok */ }
        Prefs.setBubble(this, lp.x, lp.y)
    }

    private fun showBubble() {
        if (bubbleShown) return
        val v = bubble ?: return
        try {
            placeBubble()
            wm.addView(v, bubbleParams)
            bubbleShown = true
            Hz.hint(this, v)
        } catch (e: Exception) {
            if (isExternalDisplay) {
                externalOverlayFailed = true
                bindTargetDisplay(forceDefault = true)
                try {
                    placeBubble()
                    wm.addView(v, bubbleParams)
                    bubbleShown = true
                    Hz.hint(this, v)
                } catch (e2: Exception) { /* sem permissão de sobreposição */ }
            }
        }
    }

    private fun hideBubble() {
        if (!bubbleShown) return
        val v = bubble ?: return
        try { wm.removeView(v) } catch (e: Exception) { /* ok */ }
        bubbleShown = false
    }

    // ---------- Funções que a página chama como Android.nome(...) ----------
    inner class Bridge {
        @JavascriptInterface
        fun seekTo(ms: Double) = tracker.seekTo(ms.toLong())

        @JavascriptInterface
        fun playPause() = tracker.playPause()

        @JavascriptInterface
        fun next() = tracker.next()

        @JavascriptInterface
        fun previous() = tracker.previous()

        /** O "×" do painel: volta para o botão flutuante. */
        @JavascriptInterface
        fun collapse() {
            main.post { this@OverlayService.collapse(false) }
        }

        /** O "⤢" do painel: alterna tela cheia / janela (guardado por orientação). */
        @JavascriptInterface
        fun setBig(big: Boolean) {
            main.post {
                Prefs.setBig(this@OverlayService, big)
                if (expanded && !mini) {
                    try { wm.updateViewLayout(panelRoot, panelParams()) } catch (e: Exception) { /* ok */ }
                    pushInsets()
                }
            }
        }

        /** Alterna o modo miniatura (flutuante estilo YouTube Premium, permanece fora do YouTube). */
        @JavascriptInterface
        fun setMini(on: Boolean) {
            main.post { setMiniMode(on) }
        }

        /** Força orientação da tela no modo tela cheia ("auto" | "landscape" | "portrait"). */
        @JavascriptInterface
        fun setOrientation(mode: String) {
            main.post {
                orientationMode = when (mode) {
                    "landscape", "portrait" -> mode
                    else -> "auto"
                }
                if (expanded && !mini) {
                    try { wm.updateViewLayout(panelRoot, panelParams()) } catch (e: Exception) { /* ok */ }
                    pushInsets()
                    pushLayout()
                }
            }
        }

        /** Valores atuais de tela/janela (JSON). */
        @JavascriptInterface
        fun getLayout(): String = Prefs.layoutJson(this@OverlayService, mini, isExternalDisplay)

        /** Aplica mudanças de tela/janela vindas do menu ⚙ (JSON parcial). */
        @JavascriptInterface
        fun setLayout(json: String) {
            main.post { applyLayoutJson(json) }
        }

        /** GET/POST feito aqui (sem CORS). A resposta volta em window.__http(id, status, corpo). */
        @JavascriptInterface
        fun http(id: Int, url: String) = httpReq(id, url, "GET", "", "", true)

        @JavascriptInterface
        fun httpReq(id: Int, url: String, method: String, reqBody: String, contentType: String, followRedirects: Boolean) {
            io.execute {
                val (status, body) = NetBridge.execute(url, method, reqBody, contentType, followRedirects)
                main.post { js("window.__http($id,$status,${JSONObject.quote(body)})") }
            }
        }
    }

    companion object {
        const val ACTION_SHOW = "com.letras.music.SHOW"
        const val ACTION_MINI = "com.letras.music.MINI"
        const val ACTION_STOP = "com.letras.music.STOP"
        const val ACTION_REFRESH = "com.letras.music.REFRESH"
        private const val CHANNEL = "letras_overlay"
        private const val NOTIF_ID = 7

        @Volatile
        var running = false

        fun start(ctx: Context) {
            ctx.startForegroundService(Intent(ctx, OverlayService::class.java))
        }

        fun openMini(ctx: Context) {
            ctx.startForegroundService(Intent(ctx, OverlayService::class.java).setAction(ACTION_MINI))
        }

        fun stop(ctx: Context) {
            ctx.stopService(Intent(ctx, OverlayService::class.java))
        }

        /** Pede ao serviço (se estiver ligado) para reaplicar as preferências. */
        fun refresh(ctx: Context) {
            if (running) ctx.startService(Intent(ctx, OverlayService::class.java).setAction(ACTION_REFRESH))
        }
    }
}

/**
 * Raiz da janela do painel:
 * - No modo normal, o botão Voltar recolhe o painel em vez de fechar o app de trás.
 * - No modo Miniatura (PiP), intercepta arrastar para mover a janelinha livremente pela tela,
 *   deixando toques curtos passarem para a WebView (mostrar controles / expandir / fechar).
 */
private class PanelRoot(
    context: Context,
    private val onBack: () -> Unit,
    private val onDrag: (dx: Int, dy: Int, done: Boolean) -> Unit
) : FrameLayout(context) {

    var miniDrag = false
    private val slop = ViewConfiguration.get(context).scaledTouchSlop
    private var downX = 0f
    private var downY = 0f
    private var lastX = 0f
    private var lastY = 0f
    private var dragging = false

    override fun onInterceptTouchEvent(ev: MotionEvent): Boolean {
        if (!miniDrag) return false
        when (ev.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                downX = ev.rawX; downY = ev.rawY
                lastX = ev.rawX; lastY = ev.rawY
                dragging = false
                return false
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = ev.rawX - downX
                val dy = ev.rawY - downY
                if (Math.abs(dx) > slop || Math.abs(dy) > slop) {
                    dragging = true
                    lastX = ev.rawX; lastY = ev.rawY
                    return true
                }
                return false
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                dragging = false
                return false
            }
        }
        return false
    }

    override fun onTouchEvent(ev: MotionEvent): Boolean {
        if (!miniDrag || !dragging) return super.onTouchEvent(ev)
        when (ev.actionMasked) {
            MotionEvent.ACTION_MOVE -> {
                val dx = (ev.rawX - lastX).toInt()
                val dy = (ev.rawY - lastY).toInt()
                if (dx != 0 || dy != 0) {
                    lastX = ev.rawX; lastY = ev.rawY
                    onDrag(dx, dy, false)
                }
                return true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                dragging = false
                onDrag(0, 0, true)
                return true
            }
        }
        return true
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode == KeyEvent.KEYCODE_BACK) {
            if (event.action == KeyEvent.ACTION_UP) onBack()
            return true
        }
        return super.dispatchKeyEvent(event)
    }
}
