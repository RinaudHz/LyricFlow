package com.letras.music

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context

/**
 * Descobre qual app está na tela, lendo os eventos de uso do Android.
 * Precisa do "Acesso ao uso". Sem ele, [pkg] fica nulo (= desconhecido).
 */
class ForegroundWatcher(context: Context) {
    private val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    private var last = System.currentTimeMillis() - 2 * 3600_000L

    /** Pacote do app em primeiro plano, ou nulo se ainda não se sabe. */
    @Volatile
    var pkg: String? = null
        private set

    @Suppress("DEPRECATION")
    fun poll() {
        val now = System.currentTimeMillis()
        try {
            val events = usm.queryEvents(last, now)
            val e = UsageEvents.Event()
            while (events.hasNextEvent()) {
                events.getNextEvent(e)
                when (e.eventType) {
                    UsageEvents.Event.MOVE_TO_FOREGROUND -> pkg = e.packageName
                    UsageEvents.Event.MOVE_TO_BACKGROUND -> if (e.packageName == pkg) pkg = null
                }
            }
            last = now - 2000 // sobreposição pequena: reprocessar eventos não muda o resultado
        } catch (ex: Exception) {
            // sem permissão: continua desconhecido
        }
    }
}
