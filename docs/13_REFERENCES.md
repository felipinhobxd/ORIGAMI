# 13 — References

Documentação oficial consultada em 11/12/2026. Verificar novamente versões e compatibilidade durante a implementação.

## Pyodide

- Uso do Pyodide: https://pyodide.org/en/stable/usage/index.html
- Uso em Web Worker: https://pyodide.org/en/stable/usage/webworker.html
- Interrupção de execução: https://pyodide.org/en/stable/usage/keyboard-interrupts.html

Observações utilizadas na arquitetura:
- Pyodide pode rodar em navegadores.
- Web Workers ajudam a executar tarefas Python sem bloquear a UI.
- Pyodide requer worker do tipo module na documentação atual.
- A interrupção WASM exige configuração específica; terminar o worker pode ser o mecanismo de cancelamento mais previsível no MVP.

## Vite

- Guia oficial: https://vite.dev/guide/

Vite oferece templates React + TypeScript e pipeline para desenvolvimento/build. Verificar versão de Node.js exigida no momento de scaffold.

## GitHub do projeto

- Perfil: https://github.com/felipinhobxd

## Nota

Essas referências justificam escolhas iniciais, não substituem testes no ambiente real. Não fixar versões com base apenas neste documento. Registrar versões instaladas no lockfile e validar compatibilidade do navegador.
