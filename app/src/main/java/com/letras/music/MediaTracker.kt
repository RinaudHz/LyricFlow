package com.letras.music

import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.util.Base64
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.URL
import java.util.concurrent.Executors

/**
 * Lê "o que está tocando" de qualquer player via MediaSession.
 * É o equivalente nativo de navigator.mediaSession + video.currentTime da extensão.
 *
 * Tudo roda na thread principal; os callbacks também são chamados nela.
 */
class MediaTracker(
    private val context: Context,
    private val accept: (String) -> Boolean,                 // quais players interessam (pelo pacote)
    private val onState: (String, Boolean) -> Unit,          // (JSON com música + posição, há música?)
    private val onArt: (String, String) -> Unit              // (artKey, data URL da capa)
) {
    private val msm = context.getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager
    private val listener = ComponentName(context, MediaListenerService::class.java)
    private val main = Handler(Looper.getMainLooper())
    private val io = Executors.newSingleThreadExecutor()
    private val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager

    private var controller: MediaController? = null
    private var started = false
    private var lastArtKey = ""

    private val sessionsListener =
        MediaSessionManager.OnActiveSessionsChangedListener { list -> pick(list) }

    private val callback = object : MediaController.Callback() {
        override fun onMetadataChanged(metadata: MediaMetadata?) = emit()
        override fun onPlaybackStateChanged(state: PlaybackState?) = emit()
        override fun onSessionDestroyed() = pick(sessions())
    }

    // Reenvia a posição a cada segundo (o JS interpola entre um envio e outro)
    // e reavalia qual player está ativo.
    private val ticker = object : Runnable {
        override fun run() {
            if (!started) return
            if (power.isInteractive) {
                pick(sessions())
                main.postDelayed(this, 1000)
            } else {
                main.postDelayed(this, 4000) // tela apagada: poupa bateria
            }
        }
    }

    fun start() {
        if (started) return
        started = true
        try {
            msm.addOnActiveSessionsChangedListener(sessionsListener, listener, main)
        } catch (e: SecurityException) {
            // sem permissão de acesso às notificações
        }
        main.post(ticker)
    }

    fun stop() {
        started = false
        main.removeCallbacks(ticker)
        try {
            msm.removeOnActiveSessionsChangedListener(sessionsListener)
        } catch (e: Exception) {
        }
        controller?.unregisterCallback(callback)
        controller = null
    }

    /** Reenvia a capa da música atual (usado quando a página foi recarregada). */
    fun refreshArt() { lastArtKey = "" }

    // ---------- Controles (tocar na linha para pular, play/pause, etc.) ----------
    fun seekTo(ms: Long) { main.post { controller?.transportControls?.seekTo(ms) } }
    fun next() { main.post { controller?.transportControls?.skipToNext() } }
    fun previous() { main.post { controller?.transportControls?.skipToPrevious() } }
    fun playPause() {
        main.post {
            val c = controller ?: return@post
            if (c.playbackState?.state == PlaybackState.STATE_PLAYING) c.transportControls.pause()
            else c.transportControls.play()
        }
    }

    // ---------- Escolha do player ----------
    private fun sessions(): List<MediaController> =
        try {
            msm.getActiveSessions(listener)
        } catch (e: SecurityException) {
            emptyList()
        }

    private fun pick(list: List<MediaController>?) {
        val all = list.orEmpty().filter { accept(it.packageName) }
        val playing = all.filter { it.playbackState?.state == PlaybackState.STATE_PLAYING }
        val best = playing.firstOrNull { it.packageName in YT_MUSIC }
            ?: playing.firstOrNull()
            ?: all.firstOrNull { it.packageName in YT_MUSIC && it.metadata != null }
            ?: all.firstOrNull { it.metadata != null }

        if (best?.sessionToken != controller?.sessionToken) {
            controller?.unregisterCallback(callback)
            controller = best
            best?.registerCallback(callback, main)
        }
        emit()
    }

    // ---------- Envio do estado para a página ----------
    private fun emit() {
        val c = controller
        val md = c?.metadata
        if (c == null || md == null) {
            onState("""{"none":true}""", false)
            return
        }
        val st = c.playbackState

        val title = md.getString(MediaMetadata.METADATA_KEY_TITLE)
            ?: md.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE) ?: ""
        val artist = md.getString(MediaMetadata.METADATA_KEY_ARTIST)
            ?: md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
            ?: md.getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE) ?: ""
        val album = md.getString(MediaMetadata.METADATA_KEY_ALBUM) ?: ""
        val durMs = md.getLong(MediaMetadata.METADATA_KEY_DURATION)

        val playing = st?.state == PlaybackState.STATE_PLAYING
        val speed = (st?.playbackSpeed ?: 1f).let { if (it > 0f) it else 1f }
        var pos = st?.position ?: 0L
        if (pos < 0) pos = 0
        if (st != null && st.state == PlaybackState.STATE_PLAYING) {
            // posição informada + tempo desde a última atualização
            pos += ((SystemClock.elapsedRealtime() - st.lastPositionUpdateTime) * speed).toLong()
        }
        if (durMs > 0 && pos > durMs) pos = durMs

        val artKey = "$title|$artist|$durMs"
        if (title.isEmpty()) {
            onState("""{"none":true}""", false)
            return
        }
        if (artKey != lastArtKey) {
            lastArtKey = artKey
            loadArt(md, artKey)
        }

        val o = JSONObject()
        o.put("title", title)
        o.put("artist", artist)
        o.put("album", album)
        o.put("duration", durMs / 1000.0)
        o.put("pos", pos / 1000.0)
        o.put("playing", playing)
        o.put("speed", speed.toDouble())
        o.put("artKey", artKey)
        o.put("pkg", c.packageName)
        onState(o.toString(), true)
    }

    // ---------- Capa (vira miniatura em base64 para a página tirar as cores) ----------
    private fun loadArt(md: MediaMetadata, key: String) {
        val bmp: Bitmap? = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
            ?: md.getBitmap(MediaMetadata.METADATA_KEY_ART)
            ?: md.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)
        val uri: String? = md.getString(MediaMetadata.METADATA_KEY_ALBUM_ART_URI)
            ?: md.getString(MediaMetadata.METADATA_KEY_ART_URI)
            ?: md.getString(MediaMetadata.METADATA_KEY_DISPLAY_ICON_URI)

        io.execute {
            try {
                var b: Bitmap? = bmp
                if (b == null && uri != null) {
                    if (uri.startsWith("http")) {
                        URL(uri).openStream().use { b = BitmapFactory.decodeStream(it) }
                    } else {
                        context.contentResolver.openInputStream(Uri.parse(uri))
                            ?.use { b = BitmapFactory.decodeStream(it) }
                    }
                }
                val src = b ?: return@execute
                val w = minOf(320, src.width)
                val h = (src.height * w / src.width.toFloat()).toInt().coerceAtLeast(1)
                val small = Bitmap.createScaledBitmap(src.copy(Bitmap.Config.ARGB_8888, false), w, h, true)
                val out = ByteArrayOutputStream()
                small.compress(Bitmap.CompressFormat.JPEG, 85, out)
                val data = "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                main.post { if (key == lastArtKey) onArt(key, data) }
            } catch (e: Exception) {
                // sem capa: a página usa as cores padrão
            }
        }
    }

    companion object {
        /** YouTube Music oficial e as variações mais comuns. */
        val YT_MUSIC = setOf(
            "com.google.android.apps.youtube.music",
            "app.revanced.android.apps.youtube.music",
            "com.vanced.android.apps.youtube.music"
        )
    }
}
