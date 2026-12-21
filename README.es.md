<div align="center">

# LyricFlow

### Letras sincronizadas en tiempo real para Android — con Motor Cinético GPU, 40 estilos animados, traducción y Picture-in-Picture fluido.

<p>
  <a href="README.md">🇧🇷 Português</a> ·
  <a href="README.en.md">🇺🇸 English</a> ·
  <a href="README.es.md"><b>🇪🇸 Español</b></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Android-8.0%2B%20(API%2026)-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android 8.0+"/>
  <img src="https://img.shields.io/badge/Versión-v1.6-7C5CFF?style=for-the-badge" alt="Versión v1.6"/>
  <img src="https://img.shields.io/badge/Fluidez-1--120%20Hz%20GPU-FF4F8B?style=for-the-badge" alt="1-120Hz GPU"/>
  <img src="https://img.shields.io/badge/Licencia-MIT-17121F?style=for-the-badge" alt="Licencia MIT"/>
</p>

<p>
  <a href="https://github.com/RinaudHz/LyricFlow/releases/latest"><b>⬇ Descargar último APK</b></a> ·
  <a href="#-galería">Galería</a> ·
  <a href="#-características">Características</a> ·
  <a href="#-cómo-usar">Cómo usar</a> ·
  <a href="#-avisos-y-licencia">Avisos y Licencia</a>
</p>

</div>

---

## ✨ Galería

<div align="center">

### Experiencia principal
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/01-lyrics-classic.jpg" alt="Letras sincronizadas con traducción" width="290"/><br/><br/>
      <b>Letra sincronizada + traducción</b><br/>
      <sub>Relleno palabra por palabra con desenfoque progresivo</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/02-kinetic-mode.jpg" alt="Motor Cinético GPU" width="290"/><br/><br/>
      <b>Motor Cinético GPU (40 estilos)</b><br/>
      <sub>Constelaciones, profundidad 3D y fluidez 1–120 Hz</sub>
    </td>
  </tr>
</table>

### Personalización y Picture-in-Picture
<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/screenshots/06-pip-mode.jpg" alt="Picture-in-Picture flotante" width="195"/><br/><br/>
      <b>Miniatura (PiP)</b><br/>
      <sub>Flotante 16:9 con traducción</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/03-themes.jpg" alt="12 temas dinámicos" width="195"/><br/><br/>
      <b>12 Temas</b><br/>
      <sub>Paleta de portada o temas fijos</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/04-animations.jpg" alt="Animaciones, Edit y Cinética" width="195"/><br/><br/>
      <b>Estilos de letra</b><br/>
      <sub>Animaciones, Edit y Cinética</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/05-languages.jpg" alt="Traducción, pronunciación y Ruby" width="195"/><br/><br/>
      <b>Idiomas y Ruby</b><br/>
      <sub>Traducción, fonética y japonés</sub>
    </td>
  </tr>
</table>

</div>

---

## 🚀 Características

- **Motor Cinético GPU (40 estilos en 6 categorías):** *Profundidad*, *Movimiento*, *Máscaras*, *3D y Óptica*, *AMOLED* y *Atmósfera*, con soporte eLRC/TTML por palabra, fallback automático por sílabas y controles de **Blur**, **Fuente**, **Espacio**, **Velocidad** y **Fondo AMOLED puro**.
- **Cajón inteligente de 5 pestañas:** *Tema*, *Letra*, *Texto*, *Idioma* y *Tiempo* con barra superior interactiva para **expandir** o **minimizar** con un gesto.
- **Modos Adaptativo y Aleatorio:** elige automáticamente el estilo según el ritmo e idioma de la canción, o cambia en cada pista.
- **Traducción, Fonética y Furigana:** traducción en vivo, pronunciación fonética opcional por línea (alemán, inglés, francés, italiano y español) y Furigana/Romaji para canciones en japonés.
- **Picture-in-Picture (Miniatura) fluido:** ventana flotante 16:9 arrastrable con traducción y romaji visibles sobre otras apps. Al pulsar **Atrás**, **Inicio** o **Recientes** pasa suavemente a PiP.
- **1–120 Hz GPU y Modo Horizontal:** WebView acelerada por GPU (`LAYER_TYPE_HARDWARE`) y opción de **Pantalla horizontal** con 1 toque.
- **Interfaz multilingüe:** disponible en **Português**, **English** y **Español**.

---

## 📱 Cómo usar

1. Descarga e instala el último APK desde [**Releases**](https://github.com/RinaudHz/LyricFlow/releases).
2. Abre **LyricFlow** y concede los permisos solicitados:
   - **Acceso a notificaciones** *(solo para leer título, artista y tiempo de reproducción; nunca lee notificaciones personales)*;
   - **Mostrar sobre otras apps** *(para el botón flotante, el panel y el modo PiP)*;
   - Opcionales: **Notificaciones** (Android 13+) y **Acceso de uso**.
   - *En Android 13+, si una opción aparece bloqueada: Información de la app ▸ ⋮ ▸ **Permitir ajustes restringidos**.*
3. Activa **Ativar letras**, reproduce una canción en YouTube Music y toca el botón flotante.

---

## 📺 Modo TV / Samsung DeX *(Experimental)*

> ⚠️ **Fase experimental:** el modo **TV / Samsung DeX** sigue en desarrollo y puede variar según el televisor, monitor o versión de DeX.

---

## ⚖️ Avisos y Licencia

- **Descargo de responsabilidad:** **LyricFlow** es un proyecto independiente y **no está afiliado, respaldado ni mantenido por Google, YouTube ni YouTube Music**.
- **Privacidad:** no recopila ni comparte datos personales. Las conexiones se usan únicamente para obtener letras (`lrclib.net`), traducciones y lecturas de kanji.
- **Fuentes incluidas:** *Bricolage Grotesque*, *Instrument Sans*, *Anton*, *Archivo Black*, *Nunito* y *Dancing Script* bajo licencia **SIL Open Font License (OFL)**.
- **Licencia:** distribuido bajo la [Licencia MIT](LICENSE) — mantén el aviso de copyright y autoría en cualquier copia o proyecto derivado.

---

<div align="center">
  Hecho con Vibe code por <a href="https://github.com/RinaudHz"><b>@RinaudHz</b></a> · Co-Authored-By: Antigravity · <a href="https://github.com/RinaudHz/LyricFlow">github.com/RinaudHz/LyricFlow</a>
</div>
