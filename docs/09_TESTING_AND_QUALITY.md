# 09 — Testing and Quality

## Estratégia

A confiabilidade do trace é mais importante que a quantidade de animações. Testar primeiro contratos e estado, depois interface.

## Testes unitários

- Validação do envelope de evento.
- Sequência monotônica de `seq`.
- Limites de payload.
- Snapshot de tipos suportados.
- Truncamento de estruturas grandes/cíclicas.
- Reducers de trace.
- Checkpoints e replay para frente/trás.
- Adaptadores dos visualizadores.
- Export/import e validação de schema.

## Testes do runtime

- Inicialização Pyodide.
- Execução de exemplo válido.
- stdout/stderr.
- Erro de sintaxe.
- Exceção em runtime.
- Timeout e cancelamento por término do worker.
- Limite de eventos.
- Reinicialização sem vazamento de estado entre runs.
- Falha ao baixar/inicializar runtime.

## Testes semânticos

Para Bubble Sort:
- resultado final ordenado;
- comparações registradas nos índices corretos;
- swaps registrados somente quando ocorrem;
- estado após cada evento coerente;
- playback em qualquer direção produz estado esperado.

Para recursão/call stack:
- call e return balanceados em execução normal;
- exceção preserva estado de falha;
- profundidade limitada.

## Testes de UI

- carregar exemplo;
- editar código;
- executar;
- pausar/retomar playback;
- passo anterior/próximo;
- scrub;
- alternar tema e idioma;
- exportar/importar;
- mostrar erro;
- cancelar execução;
- navegação por teclado.

## E2E e responsividade

Playwright em 360px, 768px e 1440px no mínimo. Verificar:
- sem overflow horizontal;
- editor utilizável;
- painéis/abas acessíveis;
- botões funcionais;
- sem erros de console não tratados;
- screenshot/revisão visual de estados principais.

## Comandos

Definir scripts reais no `package.json`; meta sugerida:

```bash
npm run dev
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run preview
```

Não afirmar que um comando existe antes de criá-lo. Registrar no README comandos realmente implementados.

## Critérios de qualidade

- TypeScript sem `any` desnecessário.
- Nenhuma exceção silenciosa.
- Mensagens de erro compreensíveis.
- Componentes pequenos e com responsabilidade clara.
- Nenhuma visualização com estado divergente do trace.
- Preferir acessibilidade e previsibilidade a efeitos excessivos.
