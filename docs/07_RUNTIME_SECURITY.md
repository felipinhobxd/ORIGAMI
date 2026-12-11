# 07 — Runtime Security and Limitations

## Objetivo

Executar exemplos e código de aprendizagem sem bloquear a interface e com limites claros. O documento evita falsas promessas de sandbox.

## Pyodide + Web Worker

Pyodide executa Python/WebAssembly no navegador. Um Web Worker mantém computação fora do thread principal e não possui acesso direto ao DOM. ORIGAMI deve usar um worker do tipo `module`, conforme exigido pela distribuição ES module do Pyodide.

## Limite importante

**Web Worker não é, por si só, uma sandbox de segurança completa. Pyodide não deve ser anunciado como ambiente inviolável para executar código hostil.**

O MVP é uma ferramenta local para exemplos e código que o próprio usuário decidiu executar. Não executar código de usuários desconhecidos em um servidor compartilhado.

## Controles mínimos

- Executar somente dentro do Web Worker.
- Limitar tamanho de código.
- Limitar duração da execução.
- Limitar eventos, stdout/stderr e tamanho de payload.
- Encerrar o worker em timeout/cancelamento.
- Não expor DOM ou APIs privadas do host ao código Python.
- Não fornecer tokens, cookies, credenciais ou dados locais ao runtime.
- Não enviar código/traces a APIs externas.
- Não fazer fetch de recursos por conta do código Python no MVP, quando tecnicamente possível; documentar limitações de rede do ambiente.
- Não permitir instalar pacotes arbitrários automaticamente no MVP.
- Sanitizar mensagens apresentadas em HTML; nunca inserir saída Python como HTML confiável.
- Validar importação de arquivos e limitar tamanho/quantidade de eventos.

## Interrupção

A documentação do Pyodide explica que interrupção de execução WebAssembly exige configuração específica com `SharedArrayBuffer` e headers de isolamento cross-origin. Se isso não estiver configurado, terminar o Web Worker é o fallback mais previsível. A implementação deve testar o comportamento real e não prometer cancelamento instantâneo sem validação.

## Próxima etapa de segurança

Antes de oferecer execução de código enviado por terceiros, seria necessária uma análise separada incluindo:
- isolamento mais forte;
- política de rede explícita;
- limites de CPU e memória no nível do sistema;
- atualização e verificação de runtime;
- testes de escape;
- política de abuso;
- revisão de segurança independente.

Não implementar serviço remoto de execução como extensão casual do MVP.

## Privacidade

Código e traces ficam localmente no browser. Os arquivos do runtime Pyodide podem ser baixados para inicialização; isso não significa que o código-fonte do usuário seja enviado ao provedor do runtime. Preferir hospedar assets do runtime junto com o site ou documentar claramente o host usado. Nenhuma telemetria de código deve existir por padrão.

## Controles da primeira fatia

| Recurso | Limite padrão |
| --- | --- |
| Código-fonte | 16 KiB UTF-8 |
| Carregamento do Pyodide | 30 s |
| Execução após o carregamento | 2,5 s |
| Trace | Até 2.200 eventos de execução mais o marcador terminal |
| Evento e lote | 12 KiB por evento, até 16 eventos e 64 KiB por lote |
| Saída textual Python | 8 KiB combinados entre stdout e stderr |
| Snapshots | 24 entradas por contêiner, três níveis de contêiner e orçamento aproximado de 4 KiB para os locais |

O aplicativo serve os arquivos do runtime na mesma origem e não carrega dependências Python sob demanda. A biblioteca padrão disponível é a contida na distribuição empacotada. O módulo `js` recebe um objeto sem as APIs globais do navegador. Isso reduz acesso acidental à rede. Não constitui uma política de rede independente para código hostil. Não há cota rígida de memória nem isolamento em nível de sistema operacional. Use apenas código de confiança.

Cancelar ou atingir o timeout termina o worker. Os eventos que já chegaram à interface permanecem disponíveis. O lote que ainda estiver no worker pode ser perdido. O limite de eventos ou saída interrompe a captura com um terminal de truncamento. Saída significa escrita textual via `sys.stdout` e `sys.stderr`. Escritas de baixo nível e entrada interativa ficam fora do contrato.
