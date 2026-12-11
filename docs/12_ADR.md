# 12 — Architecture Decision Records

Este documento registra decisões iniciais. Novas decisões devem incluir contexto, alternativas, decisão, consequências e data.

## ADR-001 — Web app local-first

**Decisão:** começar com aplicação web sem backend.

**Motivo:** reduzir custos, implantação e superfície de dados; facilitar uso no navegador.

**Consequências:** persistência local via IndexedDB; sem sincronização multi-dispositivo no MVP.

## ADR-002 — Python antes de outras linguagens

**Decisão:** primeira linguagem suportada é Python.

**Motivo:** escopo inicial viável e alinhado ao objetivo educacional.

**Consequências:** arquitetura deve permitir novos adaptadores, mas não abstrair demais antes de validar Python.

## ADR-003 — Pyodide em Web Worker

**Decisão:** usar Pyodide em worker module.

**Motivo:** Python/WebAssembly executa no navegador; worker evita bloquear o thread principal.

**Consequências:** inicialização pode ser relativamente pesada; interrupção precisa de implementação/teste; não anunciar sandbox inviolável.

## ADR-004 — Trace antes do playback

**Decisão:** capturar trace limitado e reproduzir a sequência depois.

**Motivo:** navegação reversa e scrub determinísticos sem reexecutar o programa.

**Consequências:** o trace pode ser truncado; limite e checkpoints são necessários. Step-debugging cooperativo fica para futuro.

## ADR-005 — Eventos semânticos explícitos

**Decisão:** usar API `origami` para compare/swap/visit/push/pop.

**Motivo:** tracing genérico não consegue inferir de forma confiável a semântica de todas as operações.

**Consequências:** exemplos instrumentados entregam visualizações ricas; código arbitrário recebe visualizações mais genéricas.

## ADR-006 — 2D antes de 3D

**Decisão:** começar com SVG/Canvas 2D.

**Motivo:** foco em legibilidade, acessibilidade, performance e contrato de eventos.

**Consequências:** 3D pode ser avaliado posteriormente sem bloquear o MVP.

## ADR-007 — Modelos de IA como ferramentas de engenharia, não dependência do produto

**Decisão:** GPT-6.2 Sol Medium como agente de implementação principal; Kimi K3.1 Pro Max como revisor/arquiteto seletivo.

**Motivo:** fluxo simples com um agente modificador e um revisor independente.

**Consequências:** verificar disponibilidade e nomes no provedor; nunca deixar os dois editarem a mesma working tree em paralelo.

## ADR-008 — Worker descartável com runtime na mesma origem

**Data:** 2026-12-11.

**Contexto:** a primeira fatia precisa executar exemplos editáveis, permitir interrupção e manter os dados da sessão no navegador.

**Alternativas:** reaproveitar um interpretador com reset cooperativo ou inicializar um novo worker por execução. Servir o runtime por CDN ou com o próprio site.

**Decisão:** usar um worker descartável por execução e copiar os arquivos do pacote Pyodide fixado no lockfile durante a preparação do site. A inicialização e a execução têm relógios independentes. Cancelamento e timeout encerram o worker.

**Consequências:** cada execução inicializa outro interpretador, mesmo com arquivos em cache. O estado Python anterior é descartado. O aplicativo tem controle sobre a origem dos assets e pode preservar os lotes já recebidos quando interrompe uma execução. A decisão não oferece isolamento contra código hostil.

## ADR-009 — Catálogos locais de idioma

**Data:** 2026-12-11.

**Contexto:** a interface deve abrir em inglês e trocar de idioma sem reiniciar o editor, o runtime ou o replay.

**Alternativas:** usar catálogos no build ou depender de tradução em tempo de execução.

**Decisão:** empacotar catálogos tipados no site e persistir apenas o identificador de idioma em armazenamento local. O inglês é o padrão, o árabe usa texto da direita para a esquerda e a ajuda usa o mesmo catálogo.

**Consequências:** a interface troca de idioma sem rede. Idiomas novos exigem um catálogo completo. Os dados emitidos pelo Python preservam o conteúdo original.

## ADR-010 — Arquivos virtuais locais e editor como área principal

**Data:** 2026-12-11.

**Contexto:** rascunhos de arquivos e exemplos precisam sobreviver à navegação e ao recarregamento. A edição ocupa a área principal, com os painéis de execução abaixo dela.

**Alternativas:** um rascunho único da aba ou registros separados por arquivo. Um nome virtual fixo no worker ou o nome editável como origem do trace.

**Decisão:** guardar arquivos por identificador estável e a seleção em IndexedDB. Usar o nome validado do arquivo como origem virtual no Python. A renomeação preserva o rascunho. Um exemplo volta ao mesmo arquivo ao ser aberto novamente. Os resultados aparecem abaixo do editor após a execução.

**Consequências:** os arquivos persistem na mesma origem do navegador. Os traces permanecem em memória. Cada execução avalia o conteúdo do arquivo ativo, sem importar os demais arquivos locais como módulos.

## ADR-011 — Organização de arquivos e rolagem controlada pelo usuário

**Data:** 2026-12-11.

**Contexto:** o laboratório precisa aceitar fontes Python do dispositivo, remover arquivos locais e deixar claro quando uma alteração foi salva. A execução e a reprodução precisam manter a posição da página e do editor.

**Decisão:** importar cópias UTF-8 validadas pelo limite do runtime e atribuir nomes únicos em caso de conflito. A exclusão confirmada atualiza arquivo e seleção em uma transação. O indicador de salvamento acompanha a conclusão das gravações. Durante uma nova execução, o resultado anterior continua visível até a chegada do novo trace.

**Consequências:** arquivos importados ficam disponíveis sem execução automática. Um workspace vazio é preservado após recarregar. O destaque do código acompanha o evento sem rolar o editor. O atalho de resultados rola a página quando acionado.

## ADR-012 — Estruturas instrumentadas e replay de instruções

**Data:** 2026-12-11.

**Contexto:** pilha, fila e lista encadeada precisam ligar operações reais no Python à visualização e ao trecho de código correspondente.

**Decisão:** implementar classes explícitas em `origami` com snapshots pequenos pós-operação e IDs estáveis por execução. A lista usa ponteiros próprios e emite diferenças entre ligações observadas. A timeline lê o trace existente, usa as diferenças de timestamps para reproduzir e reaplica eventos a partir de checkpoints. O painel de código do replay usa as posições UTF-8 fornecidas pelo CPython quando disponíveis.

**Consequências:** estruturas Python comuns continuam disponíveis ao usuário. A visualização semântica usa as classes instrumentadas. A cópia de leitura revela a instrução em rolagem interna, sem deslocar a página ou o editor principal.

## ADR-013 — Ritmo de leitura no replay

**Contexto:** intervalos muito curtos entre eventos registrados tornam as mudanças difíceis de acompanhar.

**Decisão:** usar por padrão o maior valor entre o intervalo observado e o intervalo mínimo de leitura de cada tipo de evento. Operações semânticas e chamadas e retornos recebem mais tempo de leitura. Manter **Tempo gravado** como opção para reproduzir as diferenças de timestamps diretamente.

**Consequências:** ambos os modos usam os mesmos eventos, posições e estados. A velocidade de apresentação fica separada da execução Python e a navegação manual continua imediata.

## ADR-014 — Backup versionado da sessão

**Data:** 2026-12-11.

**Contexto:** os rascunhos locais precisam de portabilidade sem enviar código ou traces a um servidor. Uma sessão útil inclui tanto o workspace quanto o replay atual, mas a importação não pode executar código nem substituir rascunhos silenciosamente.

**Decisão:** usar um documento JSON estrito com formato e versão explícitos, limites próprios e validação de todos os eventos antes da prévia. A confirmação substitui arquivos e seleção em uma transação atômica. O trace restaurado permanece em memória e a timeline volta pausada; arquivos e seleção continuam no IndexedDB.

**Consequências:** backups podem conter código e valores sensíveis capturados, portanto a UI apresenta essa advertência. Arquivos inválidos ou incompatíveis são rejeitados antes de qualquer mutação. Recarregar a página preserva o workspace importado, mas não o trace importado; o backup exportado é necessário para restaurá-lo novamente.

## ADR-015 — Tema claro por tokens compartilhados

**Data:** 2026-12-11.

**Contexto:** o tema claro precisa incluir editor, visualizadores, diálogos e página de ajuda sem depender de inversão de cores nem alterar a aparência escura existente.

**Decisão:** manter os valores escuros como padrão e compartilhar tokens para todas as cores de apresentação, incluindo sintaxe e gradientes. O tema claro redefine esses tokens com valores próprios. A preferência fica em `localStorage`, separada do backup de arquivos e traces, e é aplicada no HTML antes dos estilos.

**Consequências:** componentes React e CodeMirror respondem à mesma troca sem reexecutar código ou recriar o trace. A escolha persiste entre páginas da origem. O modo automático pelo sistema e uma auditoria completa de contraste em todos os estados ficam fora desta etapa; os testes atuais cobrem persistência e pares centrais de texto e fundo.

## ADR-016 — Sincronização entre CodeMirror e React

**Data:** 2026-12-11.

**Contexto:** testes no Firefox mostraram que substituir todo o texto podia produzir notificações intermediárias, inclusive documento vazio. Uma resposta do estado React a uma edição antiga podia sobrescrever o documento mais recente e fazer o worker receber código diferente do editor visível.

**Decisão:** coalescer as notificações de edição do CodeMirror em um frame e registrar valores emitidos para não reaplicar respostas antigas do estado React. Ao executar, ler o documento diretamente do editor e sincronizar esse valor com o workspace. Um bloqueio por referência impede alterações tardias enquanto a execução está ativa, e o indicador de salvamento deve ser aguardado antes de recarregar.

**Consequências:** botão e atalho executam o documento observado no momento da ação, mesmo durante uma sequência rápida de edição. Os testes instrumentam a requisição ao worker para verificar o código recebido e a posição final da timeline.

## ADR-017 — Matriz de compatibilidade e acessibilidade automatizada

**Data:** 2026-12-11.

**Contexto:** a suíte apenas em Chromium não detectava diferenças de edição e foco entre engines. Contraste de hover, regiões roláveis e nomes acessíveis também precisavam de verificação repetível.

**Decisão:** executar a mesma suíte Playwright em Chromium, Firefox e WebKit, sem capturas automáticas. Adicionar axe-core para regras WCAG A/AA, testes explícitos de teclado e movimento reduzido e CI com um job de qualidade e um job E2E por navegador. O painel rolável de leitura é focalizável e os cartões usam seu conteúdo visível como nome acessível.

**Consequências:** regressões de compatibilidade e acessibilidade passam a bloquear pushes e pull requests. A automação não substitui revisão visual, testes manuais com tecnologias assistivas ou garantia de compatibilidade fora dos navegadores e estados exercitados.
