package com.letras.music

import android.service.notification.NotificationListenerService

/**
 * Não faz nada sozinho. Ele existe porque o Android só deixa um app listar as
 * sessões de mídia ativas (YouTube Music, Spotify...) se o usuário tiver
 * liberado o "Acesso às notificações" para um serviço como este.
 */
class MediaListenerService : NotificationListenerService()
