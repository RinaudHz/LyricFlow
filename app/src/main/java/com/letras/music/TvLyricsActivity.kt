package com.letras.music

import android.app.Activity
import android.app.ActivityOptions
import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.app.RemoteAction
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.Icon
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Rational
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import org.json.JSONObject
import java.util.concurrent.Executors

/**
 * Janela dedicada para TV / Samsung DeX (com fio ou DeX sem fio) com Picture-in-Picture nativo.
 *
 * - Usa Picture-in-Picture (PiP) nativo do Android (16:9), que funciona sem bugs no Samsung DeX.
 * - Mantém a tela da TV sempre acesa (FLAG_KEEP_SCREEN_ON).
 * - Controles de mídia nativos (Anterior / Play-Pause / Próxima) direto na janela PiP.
 * - Auto-PiP ao trocar para o YouTube Music no DeX (Android 12+ via setAutoEnterEnabled e fallback onUserLeaveHint).
 */
class TvLyricsActivity : Activity() {

    private lateinit var web: WebView
    private lateinit var tracker: MediaTracker
    private val main = Handler(Looper.getMainLooper())
    private val io = Executors.newFixedThreadPool(4)

    private var pageReady = false
    private var inPip = false
    private var isPlaying = false
    private var startInPip = false
    private var lastStateJson: String? = null
    private var lastArtKey: String? = null
    private var lastArtData: String? = null

    private val pipReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::tracker.isInitialized) return
            when (intent?.action) {
                ACTION_PIP_PREV -> tracker.previous()
                ACTION_PIP_PLAY -> tracker.playPause()
                ACTION_PIP_NEXT -> tracker.next()
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        startInPip = intent?.getBooleanExtra(EXTRA_START_PIP, false) == true

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        @Suppress("DEPRECATION")
        window.statusBarColor = Color.TRANSPARENT
        @Suppress("DEPRECATION")
        window.navigationBarColor = Color.TRANSPARENT

        val root = FrameLayout(this)
        root.setBackgroundColor(Color.parseColor("#0E0D12"))

        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#0E0D12"))
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.allowContentAccess = false
        web.addJavascriptInterface(TvBridge(), "Android")
        web.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                pageReady = true
                pushLayout()
                val pipNow = isInPictureInPictureMode
                inPip = pipNow
                js("window.__lsyt&&__lsyt.show&&__lsyt.show(true,$pipNow)")
                js("window.__lsyt&&__lsyt.setTv&&__lsyt.setTv(true)")
                // Reenvia o estado e capa mais recentes assim que a página fica pronta
                lastStateJson?.let { js("window.__lsyt&&__lsyt.onNative($it)") }
                if (lastArtKey != null && lastArtData != null) {
                    js("window.__lsyt&&__lsyt.onArt(${JSONObject.quote(lastArtKey)},${JSONObject.quote(lastArtData)})")
                }
                if (::tracker.isInitialized) tracker.refreshArt()
                updatePipParams()
                if (startInPip && !isInPictureInPictureMode) {
                    startInPip = false
                    main.postDelayed({ enterNativePip() }, 350)
                }
            }
        }
        root.addView(
            web,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        setContentView(root)
        Hz.hint(this, web)
        applyHz()

        root.setOnApplyWindowInsetsListener { _, wi ->
            val d = resources.displayMetrics.density
            if (Build.VERSION.SDK_INT >= 30) {
                val i = wi.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                js("window.__lsyt&&__lsyt.insets&&__lsyt.insets(${i.top / d},${i.right / d},${i.bottom / d},${i.left / d})")
            }
            wi
        }

        val filter = IntentFilter().apply {
            addAction(ACTION_PIP_PREV)
            addAction(ACTION_PIP_PLAY)
            addAction(ACTION_PIP_NEXT)
        }
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(pipReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("UnspecifiedRegisterReceiverFlag")
            registerReceiver(pipReceiver, filter)
        }

        tracker = MediaTracker(
            this,
            accept = { pkg -> Prefs.allowAny(this) || pkg in MediaTracker.YT_MUSIC },
            onState = { json, _ ->
                lastStateJson = json
                val playingNow = try { JSONObject(json).optBoolean("playing", false) } catch (e: Exception) { false }
                if (playingNow != isPlaying) {
                    isPlaying = playingNow
                    updatePipParams()
                }
                if (pageReady) js("window.__lsyt&&__lsyt.onNative($json)")
            },
            onArt = { key, data ->
                lastArtKey = key
                lastArtData = data
                if (pageReady) js("window.__lsyt&&__lsyt.onArt(${JSONObject.quote(key)},${JSONObject.quote(data)})")
            }
        )
        tracker.start()
        web.loadUrl("file:///android_asset/index.html")
        updatePipParams()
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        if (intent?.getBooleanExtra(EXTRA_START_PIP, false) == true && !isInPictureInPictureMode) {
            main.postDelayed({ enterNativePip() }, 150)
        }
    }

    override fun onResume() {
        super.onResume()
        applyHz()
        if (pageReady) {
            pushLayout()
            js("window.__lsyt&&__lsyt.setMini&&__lsyt.setMini($isInPictureInPictureMode)")
        }
        updatePipParams()
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        // Em Android 8–11 (ou quando o usuário troca pro YouTube Music no DeX), entra em PiP automaticamente
        if (Build.VERSION.SDK_INT < 31 && !isInPictureInPictureMode) {
            enterNativePip()
        }
    }

    override fun onPictureInPictureModeChanged(isInPictureInPictureMode: Boolean, newConfig: Configuration) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
        inPip = isInPictureInPictureMode
        if (pageReady) {
            js("window.__lsyt&&__lsyt.setMini&&__lsyt.setMini($inPip)")
            if (!inPip) {
                js("window.__lsyt&&__lsyt.setTv&&__lsyt.setTv(true)")
            }
            pushLayout()
        }
    }

    override fun onDestroy() {
        try { unregisterReceiver(pipReceiver) } catch (e: Exception) { /* ok */ }
        if (::tracker.isInitialized) tracker.stop()
        main.removeCallbacksAndMessages(null)
        try { web.destroy() } catch (e: Exception) { /* ok */ }
        io.shutdown()
        super.onDestroy()
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN) {
            when (event.keyCode) {
                KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> { tracker.playPause(); return true }
                KeyEvent.KEYCODE_MEDIA_NEXT -> { tracker.next(); return true }
                KeyEvent.KEYCODE_MEDIA_PREVIOUS -> { tracker.previous(); return true }
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun pipAction(iconRes: Int, title: String, action: String, reqCode: Int): RemoteAction {
        val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        val pi = PendingIntent.getBroadcast(this, reqCode, Intent(action).setPackage(packageName), flags)
        return RemoteAction(Icon.createWithResource(this, iconRes), title, title, pi)
    }

    private fun buildPipParams(): PictureInPictureParams {
        val actions = listOf(
            pipAction(android.R.drawable.ic_media_previous, "Anterior", ACTION_PIP_PREV, 10),
            pipAction(
                if (isPlaying) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
                if (isPlaying) "Pausar" else "Tocar",
                ACTION_PIP_PLAY,
                11
            ),
            pipAction(android.R.drawable.ic_media_next, "Próxima", ACTION_PIP_NEXT, 12)
        )
        val b = PictureInPictureParams.Builder()
            .setAspectRatio(Rational(16, 9))
            .setActions(actions)
        if (Build.VERSION.SDK_INT >= 31) {
            b.setAutoEnterEnabled(true)
            b.setSeamlessResizeEnabled(true)
        }
        return b.build()
    }

    private fun updatePipParams() {
        try { setPictureInPictureParams(buildPipParams()) } catch (e: Exception) { /* ok */ }
    }

    private fun enterNativePip() {
        try {
            enterPictureInPictureMode(buildPipParams())
        } catch (e: Exception) { /* aparelho ou modo atual não permitiu PiP */ }
    }

    private fun applyHz() {
        val lp = window.attributes
        Hz.apply(this, lp)
        window.attributes = lp
    }

    private fun toggleFullscreen(on: Boolean) {
        if (isInPictureInPictureMode) return
        if (Build.VERSION.SDK_INT >= 30) {
            val ctl = window.insetsController ?: return
            if (on) {
                ctl.hide(WindowInsets.Type.systemBars())
                ctl.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            } else {
                ctl.show(WindowInsets.Type.systemBars())
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = if (on) {
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                    View.SYSTEM_UI_FLAG_FULLSCREEN or
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            } else {
                View.SYSTEM_UI_FLAG_VISIBLE
            }
        }
    }

    private fun js(code: String) {
        try { web.evaluateJavascript(code, null) } catch (e: Exception) { /* ok */ }
    }

    private fun pushLayout() {
        js("window.__lsyt&&__lsyt.layout&&__lsyt.layout(${Prefs.layoutJson(this, inPip, true)})")
    }

    inner class TvBridge {
        @JavascriptInterface fun seekTo(ms: Double) = tracker.seekTo(ms.toLong())
        @JavascriptInterface fun playPause() = tracker.playPause()
        @JavascriptInterface fun next() = tracker.next()
        @JavascriptInterface fun previous() = tracker.previous()
        @JavascriptInterface fun collapse() { main.post { finish() } }
        @JavascriptInterface fun setBig(big: Boolean) { main.post { toggleFullscreen(big) } }
        @JavascriptInterface fun setMini(on: Boolean) { main.post { if (on) enterNativePip() } }
        @JavascriptInterface fun getLayout(): String = Prefs.layoutJson(this@TvLyricsActivity, inPip, true)
        @JavascriptInterface fun setLayout(json: String) {
            main.post {
                try { Prefs.applyLayout(this@TvLyricsActivity, JSONObject(json)) } catch (e: Exception) { return@post }
                applyHz()
                pushLayout()
            }
        }
        @JavascriptInterface fun http(id: Int, url: String) = httpReq(id, url, "GET", "", "", true)
        @JavascriptInterface fun httpReq(id: Int, url: String, method: String, reqBody: String, contentType: String, followRedirects: Boolean) {
            io.execute {
                val (status, body) = NetBridge.execute(url, method, reqBody, contentType, followRedirects)
                main.post { js("window.__http&&window.__http($id,$status,${JSONObject.quote(body)})") }
            }
        }
    }

    companion object {
        private const val EXTRA_START_PIP = "start_pip"
        private const val ACTION_PIP_PREV = "com.letras.music.PIP_PREV"
        private const val ACTION_PIP_PLAY = "com.letras.music.PIP_PLAY"
        private const val ACTION_PIP_NEXT = "com.letras.music.PIP_NEXT"

        /** Abre a janela de letras (ou direto em Picture-in-Picture nativo) na tela do DeX/TV se ativa. */
        fun launch(ctx: Context, startInPip: Boolean = false): Boolean {
            val intent = Intent(ctx, TvLyricsActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                putExtra(EXTRA_START_PIP, startInPip)
            }
            val ext = Prefs.externalDisplay(ctx)
            if (ext != null) {
                try {
                    val opts = ActivityOptions.makeBasic().setLaunchDisplayId(ext.displayId)
                    ctx.startActivity(intent, opts.toBundle())
                    return true
                } catch (e: Exception) { /* tenta abrir normalmente */ }
            }
            ctx.startActivity(intent)
            return false
        }
    }
}
