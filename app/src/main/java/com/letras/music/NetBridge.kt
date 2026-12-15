package com.letras.music

import java.net.HttpURLConnection
import java.net.URL

/**
 * Requisições HTTP nativas (sem CORS) compartilhadas entre OverlayService e TvLyricsActivity.
 * Suporta GET/POST, Content-Type e bloqueio de redirecionamento 302 (evita google.com/sorry).
 */
object NetBridge {
    private val allowedHosts = setOf(
        "lrclib.net",
        "translate.googleapis.com",
        "api.mymemory.translated.net",
        "ichi.moe"
    )

    fun execute(
        url: String,
        method: String,
        reqBody: String,
        contentType: String,
        followRedirects: Boolean
    ): Pair<Int, String> {
        var status = 0
        var body = ""
        try {
            val u = URL(url)
            if (u.protocol == "https" && u.host in allowedHosts) {
                val c = u.openConnection() as HttpURLConnection
                c.connectTimeout = 9000
                c.readTimeout = 11000
                c.instanceFollowRedirects = followRedirects
                val m = if (method.equals("POST", ignoreCase = true)) "POST" else "GET"
                c.requestMethod = m
                c.setRequestProperty(
                    "User-Agent",
                    "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
                )
                c.setRequestProperty("Accept", "*/*")
                if (m == "POST") {
                    c.doOutput = true
                    c.setRequestProperty(
                        "Content-Type",
                        if (contentType.isNotEmpty()) contentType else "application/x-www-form-urlencoded;charset=UTF-8"
                    )
                    val bytes = reqBody.toByteArray(Charsets.UTF_8)
                    c.setFixedLengthStreamingMode(bytes.size)
                    c.outputStream.use { it.write(bytes) }
                }
                status = c.responseCode
                val stream = if (status in 200..299) c.inputStream else c.errorStream
                body = stream?.bufferedReader()?.use { it.readText() } ?: ""
                c.disconnect()
            }
        } catch (e: Exception) {
            status = 0
        }
        return status to body
    }
}
