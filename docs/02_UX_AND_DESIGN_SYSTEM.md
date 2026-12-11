# 02 — UX and Design System

## Direção

ORIGAMI deve parecer um laboratório criativo de computação: técnico, elegante, calmo e explorável. Evitar dashboard genérico, estética de IDE clonada ou excesso de sci-fi.

## Paleta

| Token | Valor | Uso |
|---|---|---|
| `bg-950` | `#050914` | fundo global |
| `bg-900` | `#081426` | superfícies principais |
| `surface-800` | `#0B1730` | painéis e cards |
| `blue-900` | `#12366A` | superfícies selecionadas |
| `blue-600` | `#2563EB` | ação principal |
| `blue-400` | `#60A5FA` | destaque e foco |
| `text-primary` | `#EAF2FF` | texto principal |
| `text-muted` | `#9AABC4` | texto secundário |
| `border-subtle` | `#233653` | divisores e bordas |
| `danger` | token vermelho acessível | erros |
| `warning` | token âmbar acessível | avisos |
| `success` | token verde discreto | sucesso; não usar como destaque de marca |

O tema claro deve preservar contraste e hierarquia, não apenas inverter cores.

O laboratório inicia em tema escuro. O botão com Sol/Lua na barra superior alterna para o tema claro e mantém a escolha em `localStorage` na origem do laboratório. A página de ajuda usa a mesma preferência. Um pequeno inicializador no HTML aplica a escolha antes dos estilos para evitar uma troca visível ao recarregar.

Cores de superfícies, texto, estados, visualizadores, timeline e sintaxe do CodeMirror usam tokens compartilhados em `src/styles.css`. O tema claro possui valores próprios para seleção, foco, erros e destaques; não é produzido por inversão ou filtro. O `meta[name="theme-color"]` e o esquema de controles nativos acompanham a seleção. Não há modo automático pelo sistema nesta etapa.

## Tipografia

- Sans-serif legível para interface.
- Monoespaçada para editor, terminal, valores e eventos.
- Usar poucos pesos e uma escala consistente.
- Evitar títulos enormes que reduzam espaço útil do workspace.

## Layout principal desktop

1. Barra superior com identidade ORIGAMI e seletor de idioma.
2. Painel lateral com arquivos e exemplos, ao lado de um editor amplo com os controles de execução.
3. Resultados abaixo do editor após executar. A timeline acompanha visualização, inspector e console.

O usuário pode redimensionar ou recolher painéis, mas o MVP pode começar com proporções fixas responsivas.

## Layout mobile

- Uma coluna com arquivos, editor e controles de execução no início da página.
- Após executar, um atalho no editor leva aos resultados na mesma página.
- Timeline horizontal com alvo de toque confortável.
- Não reduzir o editor a uma faixa ilegível.
- Garantir que diálogos e menus caibam na viewport.

## Componentes essenciais

- `AppShell`
- `TopBar`
- `CodeWorkspace`
- `ExamplePicker`
- `RunControls`
- `VisualizerStage`
- `VariableInspector`
- `CallStackPanel`
- `OutputConsole`
- `ExecutionTimeline`
- `EventDetails`
- `ImportExportDialog`
- `ToastRegion`

## Estados de interface

Todo componente assíncrono deve contemplar loading, vazio, erro e sucesso. A execução deve exibir estados distintos para concluída, cancelada, timeout e trace truncado.

## Motion

- Movimento deve explicar transições, não distrair.
- Usar transições curtas e consistentes.
- Timeline pode reproduzir animações; scrub deve atualizar o estado diretamente sem reproduzir todos os frames intermediários.
- Respeitar `prefers-reduced-motion`, substituindo deslocamentos por mudanças de estado mais simples.
- Evitar animações infinitas de fundo.

## Acessibilidade

- Navegação por teclado.
- Labels e nomes acessíveis nos controles.
- Foco visível.
- Não depender apenas de cores para identificar eventos.
- Diálogos com foco gerenciado e Escape para fechar quando adequado.
- Contraste WCAG AA como meta.
- Estado atual anunciado de forma não intrusiva quando necessário.

## Identidade

Logo inicial pode ser um símbolo geométrico de dobras/planos que sugira código se desdobrando. Não copiar logos de outras ferramentas. O símbolo deve funcionar em favicon e tamanho pequeno.
