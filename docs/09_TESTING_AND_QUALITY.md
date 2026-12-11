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
- estados principais por medidas, conteúdo e estilos computados; revisão visual manual continua recomendada quando houver mudança de apresentação.

Os projetos `chromium`, `firefox` e `webkit` executam a mesma suíte. Use `npx playwright test --project=chromium` para uma execução isolada ou `npm run test:e2e` para a matriz completa após o build. Os testes automatizados não geram screenshots; traces retidos em falhas também desativam capturas.

Testes com `@axe-core/playwright` cobrem regras WCAG A/AA nos estados inicial, diálogos e replay nos dois temas. Testes de teclado verificam foco, atalhos e timeline, e `prefers-reduced-motion` é exercitado. Essas verificações reduzem regressões, mas não substituem revisão com tecnologias assistivas ou auditoria manual completa.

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

## Resultado da matriz em 2026-12-11

A execução final local aprovou **99 de 99 testes Playwright**, sendo 33 em Chromium 160.0.8195.19, 33 em Firefox 162.0 e 33 em WebKit 27.2. Os 19 testes unitários, typecheck e build de produção também passaram. `npm ci --dry-run` validou o lockfile e `npm audit --audit-level=high` não encontrou vulnerabilidades conhecidas no momento da execução.

Esse resultado cobre os fluxos e estados automatizados, incluindo execução Python real, replay, persistência, backup, temas, layout, teclado, movimento reduzido e regras axe nos estados analisados. Não representa certificação completa de acessibilidade, teste com leitores de tela ou compatibilidade com versões anteriores de navegadores.

## Integração contínua

`.github/workflows/ci.yml` executa em pushes e pull requests. O job `quality` roda testes unitários, typecheck e build. A matriz `e2e` instala cada navegador com suas dependências de sistema, gera o build e executa a suíte completa em Chromium, Firefox e WebKit. A pipeline não publica o site nem envia traces como artefatos.

## Critérios de qualidade

- TypeScript sem `any` desnecessário.
- Nenhuma exceção silenciosa.
- Mensagens de erro compreensíveis.
- Componentes pequenos e com responsabilidade clara.
- Nenhuma visualização com estado divergente do trace.
- Preferir acessibilidade e previsibilidade a efeitos excessivos.
