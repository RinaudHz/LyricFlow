# LyricFlow

Mostra letras sincronizadas **por cima do YouTube Music** no Android, com interface moderna, múltiplos temas, modos de animação inteligentes, tradução e guia de pronúncia.

## Recursos

- **Interface focada na letra:** linha atual em destaque com preenchimento palavra por palavra, linhas vizinhas com desfoque progressivo e fundo animado com as cores da capa ou do tema.
- **Gaveta de ajustes em 5 abas:**
  - **Tema:** múltiplos temas (Cores da capa, Aurora, Neon, Pôr do sol, Oceano, Sakura, Floresta, Mono, Lavanda, Carmesim, Dourado e Aleatório), controle de fundo em movimento, **Tela e janela** e **Desempenho**.
  - **Letra:** modos **Adaptativo** (combina com o ritmo e idioma da música) e **Aleatório**, além de menus separados para **Animações** e **Estilos de edit** com filtro rápido.
  - **Texto:** fontes empacotadas offline (Bricolage Grotesque, Instrument Sans e opções extras) e controle individual de tamanho para letra, tradução e pronúncia.
  - **Idioma:** tradução, pronúncia, **pronúncia fonética opcional** para alemão e outras línguas (inglês, francês, italiano e espanhol) e **Furigana / Ruby** para músicas em japonês.
  - **Tempo:** ajuste fino de sincronia por música (`±0,05 s`, `±0,25 s`, `±0,5 s`, `±1 s`), slider, entrada direta e detecção automática.
- **Modo Miniatura (PiP):** janela flutuante 16:9 arrastável que permanece na tela fora do YouTube Music, com controles ao tocar.

## Como usar

1. Abra o **LyricFlow** e libere as permissões da lista:
   - **Acesso às notificações** (para ler a música e o tempo do player; não lê notificações);
   - **Aparecer sobre outros apps** (para o botão flutuante e o painel);
   - Opcionais: avisos do app (Android 13+) e **Acesso ao uso** (para esconder o botão fora do YouTube Music).
   - Se a opção estiver cinza no Android 13+: Informações do app ▸ ⋮ ▸ **Permitir configurações restritas**.
2. Ligue **Ativar letras**.
3. Abra o YouTube Music e toque uma música: um botão flutuante aparece na tela (arraste para reposicionar).
4. Toque no botão para abrir o painel de letras.

## Deitado (paisagem)

Com o celular deitado o painel passa para **duas colunas**: capa, título, botões, chips e controles à esquerda; a letra ocupando a altura toda à direita. A gaveta de ajustes entra pela lateral direita. Largura, altura, posição e modo (tela cheia/janela) são salvos **separadamente** para em pé e deitado.

## Versão TV / Samsung DeX (Experimental)

> **Fase experimental:** o modo **TV / Samsung DeX** ainda está em desenvolvimento e pode apresentar ajustes pendentes dependendo do modelo de TV, monitor ou versão do DeX.

- Exibe a letra centralizada e ampliada para leitura à distância.
- Título, chips e controles aparecem sobre a letra ao tocar e somem automaticamente após alguns segundos (permanecendo visíveis enquanto a gaveta de ajustes estiver aberta).
- Suporta atalhos de teclado/controle (`Espaço`, setas, `T`, `P`, `F`, `C`, `Esc`).

## 120 Hz e desempenho

- O app solicita a maior taxa de atualização suportada pela tela (ex.: 120 Hz), configurável na tela principal ou em **Ajustes ▸ Tema ▸ Desempenho**.
- Os modos de desempenho (**Automático**, **Máximo**, **Equilibrado** e **Leve**) adaptam os efeitos visuais para manter a fluidez em qualquer aparelho.

## Limitações

- Requer Android System WebView atualizado (Chrome 111+).
- Traduções e leituras de kanji dependem de conexão com a internet.
- Fontes para escritas específicas (japonês, coreano, etc.) dependem das fontes disponíveis no aparelho.
