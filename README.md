<div align="center">

# LyricFlow

### Letras sincronizadas em tempo real para Android — com Motor Cinético GPU, 40 estilos animados, tradução e Picture-in-Picture fluido.

<p>
  <a href="README.md"><b>🇧🇷 Português</b></a> ·
  <a href="README.en.md">🇺🇸 English</a> ·
  <a href="README.es.md">🇪🇸 Español</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Android-8.0%2B%20(API%2026)-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android 8.0+"/>
  <img src="https://img.shields.io/badge/Versão-v1.6-7C5CFF?style=for-the-badge" alt="Versão v1.6"/>
  <img src="https://img.shields.io/badge/Fluidez-1--120%20Hz%20GPU-FF4F8B?style=for-the-badge" alt="1-120Hz GPU"/>
  <img src="https://img.shields.io/badge/Licença-MIT-17121F?style=for-the-badge" alt="Licença MIT"/>
</p>

<p>
  <a href="https://github.com/RinaudHz/LyricFlow/releases/latest"><b>⬇ Baixar último APK</b></a> ·
  <a href="#-galeria">Galeria</a> ·
  <a href="#-recursos">Recursos</a> ·
  <a href="#-como-usar">Como usar</a> ·
  <a href="#-avisos-e-licença">Avisos e Licença</a>
</p>

</div>

---

## ✨ Galeria

<div align="center">

### Experiência principal
<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/01-lyrics-classic.jpg" alt="Letras sincronizadas com tradução" width="290"/><br/><br/>
      <b>Letra sincronizada + tradução</b><br/>
      <sub>Preenchimento palavra por palavra com desfoque progressivo</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/02-kinetic-mode.jpg" alt="Motor Cinético GPU" width="290"/><br/><br/>
      <b>Motor Cinético GPU (40 estilos)</b><br/>
      <sub>Constelações, profundidade 3D e movimento contínuo 1–120 Hz</sub>
    </td>
  </tr>
</table>

### Personalização e Picture-in-Picture
<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/screenshots/06-pip-mode.jpg" alt="Picture-in-Picture flutuante" width="195"/><br/><br/>
      <b>Miniatura (PiP)</b><br/>
      <sub>Flutuante 16:9 com tradução</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/03-themes.jpg" alt="12 temas dinâmicos" width="195"/><br/><br/>
      <b>12 Temas</b><br/>
      <sub>Paleta da capa ou temas fixos</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/04-animations.jpg" alt="Animações, Edit e Cinética" width="195"/><br/><br/>
      <b>Estilos de letra</b><br/>
      <sub>Animações, Edit e Cinética</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/05-languages.jpg" alt="Tradução, pronúncia e Furigana" width="195"/><br/><br/>
      <b>Idiomas &amp; Ruby</b><br/>
      <sub>Tradução, fonética e japonês</sub>
    </td>
  </tr>
</table>

</div>

---

## 🚀 Recursos

| Categoria | Destaques |
|---|---|
| **Motor Cinético GPU (40 estilos)** | 6 categorias (*Profundidade*, *Movimento*, *Máscaras*, *3D & Óptica*, *AMOLED*, *Atmosfera*), suporte a timestamps por palavra (eLRC / TTML) com fallback automático, e controles rápidos de **Blur**, **Fonte**, **Espaço**, **Velocidade** e **Fundo AMOLED puro**. |
| **Gaveta inteligente em 5 abas** | **Tema**, **Letra**, **Texto**, **Idioma** e **Tempo** — com alça arrastável para **expandir** ou **minimizar** a gaveta com um gesto. |
| **Modos Adaptativo e Aleatório** | Escolhe automaticamente uma animação que combina com o ritmo e idioma da música, ou sorteia um estilo novo a cada faixa. |
| **Tradução, Pronúncia e Japonês** | Tradução em tempo real, **pronúncia fonética opcional por linha** (alemão, inglês, francês, italiano e espanhol) e **Furigana / Romaji** sobre kanji em músicas japonesas. |
| **Picture-in-Picture (Miniatura) fluido** | Janela flutuante 16:9 arrastável que mantém tradução e romaji visíveis fora do player. Apertar **Voltar**, **Home** ou **Recentes** transiciona suavemente para PiP. |
| **12 Temas + Cores da Capa** | Extrai a paleta de cores da capa do álbum automaticamente ou usa um dos 12 temas integrados (*Capa, Aurora, Neon, Pôr do sol, Oceano, Sakura, Floresta, Mono, Lavanda, Carmesim, Dourado, Aleatório*). |
| **Fluidez 1–120 Hz + Tela Deitada** | WebView acelerada por GPU (`LAYER_TYPE_HARDWARE`), suporte nativo a telas de alta taxa de atualização e opção **Tela deitada** com 1 toque. |
| **Multilíngue** | Interface disponível em **Português**, **English** e **Español**. |

---

## 📱 Como usar

1. Baixe e instale o APK mais recente na aba [**Releases**](https://github.com/RinaudHz/LyricFlow/releases).
2. Abra o **LyricFlow** e libere as permissões solicitadas:
   - **Acesso às notificações** *(usado apenas para ler título, artista e tempo do player; o app não lê suas mensagens nem notificações pessoais)*;
   - **Aparecer sobre outros apps** *(para exibir o botão flutuante, o painel e a Miniatura PiP)*;
   - Opcionais: **Notificações** (Android 13+) e **Acesso ao uso** (para ocultar o botão fora do player).
   - *No Android 13+, se alguma permissão aparecer desativada: Informações do app ▸ ⋮ ▸ **Permitir configurações restritas**.*
3. Ative **Ativar letras** e toque uma música no YouTube Music.
4. Toque no botão flutuante para abrir a letra.

---

## 📺 Versão TV / Samsung DeX *(Experimental)*

> ⚠️ **Fase experimental:** o modo **TV / Samsung DeX** está em desenvolvimento ativo e pode apresentar diferenças dependendo do modelo de TV, monitor ou versão do DeX.

- Letra centralizada e ampliada para leitura à distância.
- Capa e nome da música permanecem sempre visíveis enquanto os botões somem suavemente após inatividade.
- Atalhos de teclado/controle: `Espaço` (play/pause), `← / →` (faixa anterior/próxima), `T` (tradução), `P` (pronúncia), `F` (furigana), `C` (cinema), `Esc` (fechar).

---

## ⚖️ Avisos e Licença

- **Isenção de afiliação:** o **LyricFlow** é um projeto independente e **não é afiliado, endossado ou mantido pelo Google, YouTube ou YouTube Music**. Todas as marcas citadas pertencem aos seus respectivos proprietários.
- **Privacidade:** o aplicativo não coleta, armazena em nuvem nem compartilha dados pessoais. As requisições de rede são feitas apenas para buscar letras (`lrclib.net`), traduções e leituras de kanji.
- **Fontes incluídas:** *Bricolage Grotesque*, *Instrument Sans*, *Anton*, *Archivo Black*, *Nunito* e *Dancing Script* são distribuídas sob a licença **SIL Open Font License (OFL)**.
- **Limitações:** requer Android System WebView atualizado (Chrome 111+); traduções e leituras de kanji dependem de conexão com a internet.
- **Licença:** distribuído sob a [Licença MIT](LICENSE) — mantenha o aviso de copyright e autoria em qualquer cópia, redistribuição ou projeto derivado.

---

<div align="center">
  Feito com Vibe code por <a href="https://github.com/RinaudHz"><b>@RinaudHz</b></a> · Co-Authored-By: Antigravity · <a href="https://github.com/RinaudHz/LyricFlow">github.com/RinaudHz/LyricFlow</a>
</div>
