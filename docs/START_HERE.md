# ORIGAMI — Start Here

Este documento organiza a leitura e evita que o agente tente implementar tudo ao mesmo tempo.

## Ordem de leitura

1. `../AGENTS.md` — regras obrigatórias de trabalho.
2. `00_PRODUCT_VISION.md` — propósito, princípios e não objetivos.
3. `01_REQUIREMENTS.md` — requisitos funcionais e critérios de aceitação.
4. `02_UX_AND_DESIGN_SYSTEM.md` — experiência, telas e identidade visual.
5. `03_ARCHITECTURE.md` — arquitetura e limites entre módulos.
6. `04_EXECUTION_AND_INSTRUMENTATION.md` — execução e instrumentação Python.
7. `05_EVENT_SCHEMA.md` — contrato dos eventos e replay.
8. `06_VISUALIZER_SYSTEM.md` — visualizadores e API semântica.
9. `07_RUNTIME_SECURITY.md` — limites de segurança e isolamento.
10. `08_LOCAL_DATA_AND_PRIVACY.md` — persistência e privacidade.
11. `09_TESTING_AND_QUALITY.md` — estratégia de qualidade.
12. `10_ROADMAP.md` — etapas e definição do MVP.
13. `11_AI_MODEL_WORKFLOW.md` — divisão do trabalho entre modelos.
14. `12_ADR.md` — decisões e alternativas.
15. `13_REFERENCES.md` — documentação externa consultada.

## Resumo executivo

ORIGAMI transforma execuções instrumentadas em uma sequência de eventos que pode ser explorada visualmente. A primeira versão suporta Python no navegador via Pyodide em Web Worker. O usuário escolhe um exemplo ou escreve código, executa, vê eventos reais, inspeciona valores e navega no trace.

## Escopo do primeiro MVP

- Python apenas.
- Execução no navegador, sem backend.
- Trace limitado e reproduzível.
- Visualizador genérico de variáveis e linhas.
- Visualizador semântico de arrays/ordenação via API `origami`.
- Visualizador de pilha de chamadas.
- Timeline com scrub e replay.
- Persistência local e exportação/importação.

## Fora do MVP

- Execução de código hostil em serviço multiusuário.
- Suporte universal a linguagens.
- Inferência automática perfeita de qualquer algoritmo.
- Visualização completa de memória física do computador.
- Colaboração em tempo real.
- Conta, backend, cloud sync ou cobrança.
- Plugin marketplace público.
- 3D como requisito da primeira versão.

## Definition of Done do MVP

Um usuário consegue abrir o site, selecionar um exemplo Python, executar em worker, ver o array mudar a partir de eventos verdadeiros, navegar para qualquer passo do trace, inspecionar variáveis, ver erros de execução e exportar a sessão. O build e os testes automatizados passam e o site não envia o código para um servidor.
