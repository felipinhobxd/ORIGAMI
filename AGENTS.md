# AGENTS.md — ORIGAMI

## Missão

Construir ORIGAMI conforme a documentação em `docs/`. É um laboratório de visualização de execução de código, começando por Python no navegador.

## Antes de alterar código

1. Leia `docs/START_HERE.md`.
2. Leia os documentos relacionados à tarefa.
3. Inspecione a estrutura existente, `package.json`, lockfile, testes e alterações locais.
4. Preserve trabalho existente. Não sobrescreva arquivos sem compreender sua função.
5. Se houver conflito entre código existente e documentação, descreva o conflito e proponha uma decisão antes de mudanças destrutivas.

## Regras inegociáveis

- Não inventar funcionalidades, benchmarks, números, resultados ou compatibilidade.
- Não afirmar que código arbitrário está seguro apenas por rodar em Pyodide/Web Worker.
- Não enviar código do usuário para APIs externas. Execução e armazenamento são locais no MVP.
- Não executar código Python no thread principal da interface.
- Não deixar execução ilimitada: aplicar limites de tempo, eventos, saída e tamanho de entrada; permitir encerrar o worker.
- Não confundir eventos de linha com eventos semânticos. Só afirmar `swap`, `compare`, `push`, `pop` ou `visit` quando forem observados de forma confiável ou emitidos explicitamente.
- Não acessar introspecção irrestrita de objetos para gerar snapshots. Serializar somente tipos suportados, com limites de profundidade, itens e bytes.
- Não usar `eval` ou `new Function` no frontend para carregar regras visuais fornecidas pelo usuário.
- Não adicionar backend, autenticação, telemetria, analytics ou serviço pago ao MVP sem justificativa aprovada.
- Não colocar tokens, segredos ou credenciais no repositório.
- Não adicionar controles visuais sem funcionalidade real.
- Respeitar acessibilidade, navegação por teclado e `prefers-reduced-motion`.
- Não fazer push, publicar em produção, alterar repositórios externos ou apagar dados sem autorização explícita.

## Processo de implementação

- Trabalhe em fatias verticais pequenas e funcionais.
- Antes de uma mudança grande, liste arquivos afetados, risco e plano de validação.
- Implemente contratos e testes antes de adicionar efeitos visuais complexos.
- Rode os testes relevantes após cada etapa.
- Revise o diff procurando regressões, dados incorretos e código morto.
- Atualize a documentação quando contratos, limitações ou comandos mudarem.
- Registre decisões arquiteturais relevantes em `docs/12_ADR.md`.

## Direção técnica

- Frontend: React + TypeScript + Vite.
- Runtime Python: Pyodide em module Web Worker.
- Comunicação: mensagens tipadas e versionadas entre UI e worker.
- Execução: produzir um trace limitado; a UI reproduz o trace sem reexecutar o programa para cada passo.
- Estado de sessão: IndexedDB, com exportação/importação JSON.
- Visualizações: componentes isolados que consomem eventos tipados.
- Primeiro renderer: SVG/Canvas 2D. Não introduzir 3D até haver necessidade concreta.

## Segurança e honestidade

Pyodide/Web Worker reduz o acesso direto ao DOM e evita bloquear a UI, mas não deve ser descrito como sandbox inviolável. A primeira versão destina-se a experimentos locais e exemplos confiáveis. Documente limitações de rede, imports, memória e interrupção. Para execução de código hostil em ambiente compartilhado, seria necessário isolamento reforçado e revisão de segurança independente.

## Critérios de conclusão de uma tarefa

- Requisito atendido e demonstrável.
- Testes automatizados relevantes adicionados/atualizados.
- Typecheck e build aprovados, quando aplicáveis.
- Interface verificada visualmente em viewport desktop e mobile, quando houver UI.
- Sem botões falsos, placeholders ou erros de console conhecidos.
- Limitações e testes executados descritos na entrega.
