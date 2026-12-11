# 03 — Architecture

## Decisão de alto nível

Aplicação web local-first, sem backend obrigatório no MVP.

### Stack proposta

- Vite + React + TypeScript.
- CodeMirror 6 para edição.
- Pyodide executado em Web Worker module.
- SVG/Canvas 2D para os primeiros visualizadores.
- IndexedDB para persistência.
- Vitest e Playwright.

Antes de instalar, verificar documentação, compatibilidade e versões atuais. Fixar dependências no lockfile.

## Componentes lógicos

```mermaid
flowchart LR
  UI[React UI] --> Store[Workspace / Session State]
  UI --> Protocol[Typed Worker Protocol]
  Protocol <--> Worker[Python Runtime Worker]
  Worker --> Pyodide[Pyodide]
  Pyodide --> Trace[Trace Collector]
  Trace --> Events[Versioned Event Trace]
  Events --> Replay[Replay / State Reducer]
  Replay --> Views[Visualizer Registry]
  Views --> UI
  Store <--> IDB[IndexedDB]
```

## Camadas

### Presentation

Componentes React não devem conhecer detalhes internos de Pyodide. Recebem estado serializado e eventos tipados.

### Application

Casos de uso: criar projeto, iniciar execução, cancelar, carregar sessão, reproduzir trace, exportar/importar.

### Runtime adapter

Gerencia Worker, inicialização Pyodide, mensagens, timeout, cancelamento e erros.

### Instrumentation

Registra eventos genéricos e eventos semânticos emitidos pela API `origami`.

### Trace domain

Valida, ordena, limita e armazena eventos; cria checkpoints para acesso rápido.

### Visualization

Registra adaptadores por `event type` e mantém estado renderizável derivado do trace.

### Persistence

Abstrai IndexedDB e import/export. Componentes não acessam IndexedDB diretamente.

## Estrutura sugerida

```text
src/
  app/
  components/
  features/
    editor/
    execution/
    timeline/
    inspector/
    visualizers/
    examples/
    sessions/
  domain/
    events/
    trace/
    projects/
  runtime/
    worker/
    protocol/
    pyodide/
  storage/
  styles/
  i18n/
  test/
public/
  examples/
docs/
```

A estrutura final pode mudar se houver razão técnica; manter limites de responsabilidade.

## Worker protocol

Mensagens devem ter `protocolVersion`, `requestId` e `type`.

UI → worker:
- `runtime.initialize`
- `execution.run`
- `execution.cancel`
- `runtime.dispose`

Worker → UI:
- `runtime.ready`
- `runtime.progress`
- `trace.batch`
- `execution.stdout`
- `execution.stderr`
- `execution.completed`
- `execution.failed`
- `execution.timed_out`
- `execution.truncated`

Validar mensagens nas duas pontas. Ignorar respostas de `requestId` antigo.

## Fluxo de execução

1. UI valida tamanho e estado do código.
2. Worker recebe `execution.run`.
3. Pyodide executa o código instrumentado.
4. Trace collector gera eventos serializáveis e aplica limites.
5. Worker envia lotes ao frontend.
6. O frontend monta trace e checkpoints.
7. Replay reducer calcula estado para o índice escolhido.
8. Visualizadores recebem o estado/evento apropriado.

## Estado

Separar:
- `workspaceState`: arquivo, código, exemplos e painéis.
- `runtimeState`: readiness, execução e erros.
- `traceState`: eventos, checkpoints, índice e status de truncamento.
- `visualizerState`: visualizador ativo e preferências.
- `preferences`: tema, idioma, velocidade e acessibilidade.

## Decisões de arquitetura

- Sem backend no MVP.
- Sem envio de código para IA.
- Trace é dado imutável depois de concluído; replay é derivado.
- Visualizadores não executam código.
- O runtime não importa componentes React.
- Eventos versionados para permitir evolução de formato.
