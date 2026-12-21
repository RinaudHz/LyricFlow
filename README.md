# LyricFlow

Mostra letras sincronizadas **por cima do YouTube Music** no Android, com interface moderna, 12 temas, **40 estilos cinéticos acelerados por GPU**, tradução, guia de pronúncia e Picture-in-Picture fluido.

## Recursos

- **Interface focada na letra:** linha atual em destaque com preenchimento palavra por palavra, linhas vizinhas com desfoque progressivo e fundo animado com as cores da capa ou do tema.
- **Motor Cinético (40 estilos em 6 categorias):**
  - Suporte a timestamps por palavra (eLRC / TTML) com fallback automático por sílaba/caractere.
  - Categorias: *Profundidade*, *Movimento*, *Máscaras*, *3D & Óptica*, *AMOLED* e *Atmosfera* (incluindo *Needle Depth*, *Orbit Ring*, *Constellation Web*, *DNA Helix*, *Solar Orbit*, *Silk Thread*, *Radar Sweep*, *Pendulum Arc*, *Neural Pulse*, *Magnetic Field*, *Glass Slab*, *Liquid Fill*, *Brutalist Impact* e mais).
  - Controles rápidos na aba Cinética: **Blur**, **Fonte**, **Espaço**, **Velocidade**, **Fundo (Mesh da capa / AMOLED puro)** e posição da tradução (**Abaixo da letra** ou **Na base**).
  - Acelerado por GPU (`LAYER_TYPE_HARDWARE`) com fluidez independente de taxa de quadros (**1–120 Hz**).
- **Gaveta de ajustes em 5 abas:**
  - **Tema:** 12 temas (Cores da capa, Aurora, Neon, Pôr do sol, Oceano, Sakura, Floresta, Mono, Lavanda, Carmesim, Dourado e Aleatório), controle de fundo em movimento, **Tela e modo** (incluindo **Tela deitada** com 1 toque) e **Desempenho**.
  - **Letra:** modos **Adaptativo** e **Aleatório**, filtro rápido e sub-abas separadas para **Animações**, **Edit** e **Cinética**.
  - **Texto:** fontes empacotadas offline (Bricolage Grotesque, Instrument Sans e opções extras) e controle de tamanho para letra, tradução e pronúncia.
  - **Idioma:** tradução, pronúncia, **pronúncia fonética opcional** por linha (alemão, inglês, francês, italiano e espanhol) e **Furigana / Ruby** para músicas em japonês.
  - **Tempo:** ajuste fino de sincronia por música (`±0,05 s`, `±0,25 s`, `±0,5 s`, `±1 s`), slider, entrada direta, barra de progresso clicável (seek) e detecção automática.
- **Modo Miniatura (PiP) fluido:** janela flutuante 16:9 arrastável que permanece na tela fora do YouTube Music com tradução e romaji visíveis. Apertar **Voltar**, **Home** ou **Recentes** com o painel aberto transiciona suavemente para PiP.

## Como usar

1. Abra o **LyricFlow** e libere as permissões da lista:
   - **Acesso às notificações** (para ler a música e o tempo do player; não lê notificações);
   - **Aparecer sobre outros apps** (para o botão flutuante e o painel);
   - Opcionais: avisos do app (Android 13+) e **Acesso ao uso** (para esconder o botão fora do YouTube Music).
   - Se a opção estiver cinza no Android 13+: Informações do app ▸ ⋮ ▸ **Permitir configurações restritas**.
2. Ligue **Ativar letras**.
3. Abra o YouTube Music e toque uma música: um botão flutuante aparece na tela (arraste para reposicionar).
4. Toque no botão para abrir o painel de letras.

## Modo Tela Deitada (paisagem)

Em **Ajustes ▸ Tema ▸ Orientação**, é possível deixar em **Automática**, forçar **Tela deitada** (mesmo com o giro automático desligado) ou **Em pé**. No modo deitado o painel usa duas colunas: capa, título, botões, chips e controles à esquerda, e a letra ocupando a altura inteira à direita.

## Versão TV / Samsung DeX (Experimental)

> **Fase experimental:** o modo **TV / Samsung DeX** ainda está em desenvolvimento e pode apresentar ajustes pendentes dependendo do modelo de TV, monitor ou versão do DeX.

- Exibe a letra centralizada e ampliada para leitura à distância, com capa e título sempre visíveis e controles que somem automaticamente após alguns segundos.
- Suporta atalhos de teclado/controle (`Espaço`, setas, `T`, `P`, `F`, `C`, `Esc`).

## Limitações

- Requer Android System WebView atualizado (Chrome 111+).
- Traduções e leituras de kanji dependem de conexão com a internet.
- Fontes para escritas específicas (japonês, coreano, etc.) dependem das fontes disponíveis no aparelho.
