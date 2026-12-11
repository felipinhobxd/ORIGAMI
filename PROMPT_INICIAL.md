# Prompt inicial para Codex / OpenCode — ORIGAMI

Leia integralmente `AGENTS.md`, `docs/START_HERE.md` e os documentos de visão, requisitos, arquitetura, execução, eventos, visualizadores, segurança e roadmap antes de implementar.

Quero que você construa o projeto **ORIGAMI**, um laboratório visual de execução de código. A especificação deste repositório é a fonte principal de verdade.

## Objetivo da primeira entrega

Não quero apenas um plano, mockup ou README. Quero uma primeira fatia vertical que funcione de ponta a ponta:

1. Aplicação React + TypeScript + Vite com identidade visual ORIGAMI.
2. Interface principal responsiva com editor, painel de visualização e inspector.
3. Pyodide inicializado em um Web Worker do tipo module.
4. Execução de um exemplo Python confiável fora do thread principal.
5. Registro de eventos tipados e limitados.
6. Visualizador de lista/array alimentado por eventos reais.
7. Timeline com play/pause, passo anterior/próximo, início/fim e velocidade.
8. Painel de variáveis e saída do programa.
9. Tratamento de erro, timeout e limite de eventos/saída.
10. Testes para o contrato de eventos, runner e controles de timeline.

## Forma de trabalho

- Primeiro inspecione o diretório atual e preserve quaisquer arquivos ou alterações existentes.
- Se o diretório estiver vazio, inicialize o projeto. Se já existir uma aplicação, adapte-a sem apagar trabalho válido.
- Não pare depois de apresentar arquitetura. Implemente a primeira fatia vertical.
- Não tente implementar todas as linguagens nem todos os visualizadores de uma vez.
- Comece por Python e por exemplos explícitos de ordenação instrumentada.
- Use `sys.settrace` apenas para eventos genéricos de execução que forem realmente suportados. Use a API semântica `origami` para eventos como comparação e troca. Não deduza semântica que não foi observada.
- Gere o trace uma vez e reproduza-o na UI; não reexecute o programa ao arrastar a timeline.
- Não execute Python no thread principal.
- Não envie código, arquivos, traces ou dados de usuário para serviços externos.
- Não use tokens ou serviços pagos.
- Não alegue que Pyodide é um sandbox inviolável. Siga `docs/07_RUNTIME_SECURITY.md`.
- Não faça push, publicação, alteração de repositórios externos ou commit automático.

## Design obrigatório

- Direção: premium, editorial e técnica, não um dashboard genérico.
- Cores: navy/azul profundo, preto azulado, azul elétrico e branco.
- Referências de paleta: `#050914`, `#081426`, `#0B1730`, `#12366A`, `#2563EB`, `#60A5FA`, `#EAF2FF`.
- Evitar verde/roxo como cores de destaque, excesso de glassmorphism e brilho em todos os elementos.
- Editor em uma coluna, visualização no centro e inspector à direita em desktop; layout adaptado em telas menores.
- Tipografia legível; espaçamento consistente; foco visível; estados vazios, loading, erro e sucesso desenhados.
- Respeitar `prefers-reduced-motion`.

## Primeiro exemplo obrigatório

Implemente um Bubble Sort instrumentado com:
- array inicial configurável;
- evento `algorithm.compare` a cada comparação;
- evento `algorithm.swap` somente quando ocorre uma troca;
- estado do array após cada operação relevante;
- resultado final verificável por teste.

Inclua também um pequeno exemplo de recursão se a arquitetura permitir sem comprometer o escopo. Se não permitir, deixe-o para a etapa seguinte e registre isso.

## Validação

- Descubra e documente os comandos reais disponíveis no projeto.
- Execute testes, typecheck e build.
- Teste a execução interrompida e traces que atingem o limite.
- Teste timeline em ambas as direções.
- Teste layout em 360px, 768px e 1440px.
- Faça uma revisão visual e corrija problemas evidentes.

Ao terminar, informe exatamente o que foi implementado, quais comandos foram executados, quais testes passaram/falharam e quais limitações permanecem. Não declare etapas futuras como concluídas.
