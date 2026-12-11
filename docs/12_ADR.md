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
