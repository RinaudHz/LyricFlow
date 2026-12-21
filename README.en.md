<div align="center">

# LyricFlow

### Real-time synced lyrics for Android — featuring a GPU Kinetic Engine, 40 animated styles, translations, and smooth Picture-in-Picture.

<p>
  <a href="README.md">🇧🇷 Português</a> ·
  <a href="README.en.md"><b>🇺🇸 English</b></a> ·
  <a href="README.es.md">🇪🇸 Español</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Android-8.0%2B%20(API%2026)-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android 8.0+"/>
  <img src="https://img.shields.io/badge/Version-v1.6-7C5CFF?style=for-the-badge" alt="Version v1.6"/>
  <img src="https://img.shields.io/badge/Smoothness-1--120%20Hz%20GPU-FF4F8B?style=for-the-badge" alt="1-120Hz GPU"/>
  <img src="https://img.shields.io/badge/License-MIT-17121F?style=for-the-badge" alt="MIT License"/>
</p>

<p>
  <a href="https://github.com/RinaudHz/LyricFlow/releases/latest"><b>⬇ Download latest APK</b></a> ·
  <a href="#-gallery">Gallery</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-how-to-use">How to use</a> ·
  <a href="#-notices--license">Notices &amp; License</a>
</p>

</div>

---

## ✨ Gallery

<div align="center">

### Core Experience
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/01-lyrics-classic.jpg" alt="Synced lyrics with translation" width="290"/><br/><br/>
      <b>Synced Lyrics + Translation</b><br/>
      <sub>Word-by-word highlight with progressive depth blur</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/02-kinetic-mode.jpg" alt="GPU Kinetic Engine" width="290"/><br/><br/>
      <b>GPU Kinetic Engine (40 styles)</b><br/>
      <sub>Constellations, 3D depth, and smooth 1–120 Hz motion</sub>
    </td>
  </tr>
</table>

### Customization &amp; Picture-in-Picture
<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/screenshots/06-pip-mode.jpg" alt="Floating Picture-in-Picture" width="195"/><br/><br/>
      <b>Picture-in-Picture</b><br/>
      <sub>Floating 16:9 with translation</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/03-themes.jpg" alt="12 dynamic themes" width="195"/><br/><br/>
      <b>12 Themes</b><br/>
      <sub>Album art palette or presets</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/04-animations.jpg" alt="Animations, Edit and Kinetic" width="195"/><br/><br/>
      <b>Lyric Styles</b><br/>
      <sub>Animations, Edit &amp; Kinetic</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/05-languages.jpg" alt="Translation, pronunciation and Ruby" width="195"/><br/><br/>
      <b>Languages &amp; Ruby</b><br/>
      <sub>Translation, phonetics &amp; Japanese</sub>
    </td>
  </tr>
</table>

</div>

---

## 🚀 Features

- **GPU Kinetic Engine (40 styles in 6 categories):** *Depth*, *Motion*, *Masks*, *3D & Optics*, *AMOLED*, and *Atmosphere* with eLRC/TTML word-level timing support, automatic syllable fallback, and quick sliders for **Blur**, **Scale**, **Spacing**, **Speed**, **AMOLED Pure**, and translation position.
- **5-Tab Settings Drawer:** *Theme*, *Lyrics*, *Text*, *Language*, and *Sync* with an interactive handle to **expand** or **minimize** the drawer with a swipe or tap.
- **Adaptive & Random Modes:** automatically picks a style matching the song's pace and language, or shuffles on every track.
- **Translation, Phonetics & Japanese Ruby:** real-time translation, optional per-line phonetic pronunciation (German, English, French, Italian, Spanish), and Furigana/Romaji for Japanese tracks.
- **Smooth Picture-in-Picture (Mini):** draggable 16:9 floating lyrics window with translation and romaji visible over other apps. Pressing **Back**, **Home**, or **Recents** smoothly transitions into PiP.
- **1–120 Hz GPU Rendering & Forced Landscape:** hardware-accelerated WebView (`LAYER_TYPE_HARDWARE`), high refresh rate support, and 1-tap **Landscape mode**.
- **Multilingual UI:** built-in **Portuguese**, **English**, and **Spanish** interface.

---

## 📱 How to use

1. Download and install the latest APK from [**Releases**](https://github.com/RinaudHz/LyricFlow/releases).
2. Open **LyricFlow** and grant the required permissions:
   - **Notification access** *(used only to read media playback metadata and position; never reads personal notifications)*;
   - **Display over other apps** *(for the floating bubble, overlay panel, and PiP window)*;
   - Optional: **Notifications** (Android 13+) and **Usage access**.
   - *On Android 13+, if a permission is grayed out: App Info ▸ ⋮ ▸ **Allow restricted settings**.*
3. Toggle **Enable lyrics**, play a song in YouTube Music, and tap the floating button.

---

## 📺 TV / Samsung DeX Mode *(Experimental)*

> ⚠️ **Experimental:** TV / Samsung DeX mode is still in active development and behavior may vary across displays and DeX versions.

---

## ⚖️ Notices & License

- **Disclaimer:** **LyricFlow** is an independent project and is **not affiliated with, endorsed by, or maintained by Google, YouTube, or YouTube Music**.
- **Privacy:** no personal data is collected or uploaded. Network requests are strictly for lyrics (`lrclib.net`), translations, and Japanese readings.
- **Bundled Fonts:** *Bricolage Grotesque*, *Instrument Sans*, *Anton*, *Archivo Black*, *Nunito*, and *Dancing Script* are licensed under the **SIL Open Font License (OFL)**.
- **License:** released under the [MIT License](LICENSE) — please preserve the copyright and author attribution in any copy or derivative work.

---

<div align="center">
  Made with Vibe code by <a href="https://github.com/RinaudHz"><b>@RinaudHz</b></a> · Co-Authored-By: Antigravity · <a href="https://github.com/RinaudHz/LyricFlow">github.com/RinaudHz/LyricFlow</a>
</div>
