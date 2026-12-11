# 00 — Product Vision

## Nome

**ORIGAMI**

Tagline: **See code unfold.**

## Visão

Criar um ambiente onde a execução de software deixa de ser uma caixa-preta. ORIGAMI registra o que um programa realmente fez e transforma esses acontecimentos em visualizações interativas, permitindo explorar o fluxo de execução, as alterações de estado e as estruturas de dados.

## Problema

Código-fonte e saída final não mostram necessariamente o caminho entre entrada e resultado. Para aprender ou depurar, é preciso compreender chamadas de função, alterações de variáveis, comparações, estruturas de dados e exceções. Ferramentas existentes costumam expor logs, debugger textual ou animações específicas de um algoritmo. ORIGAMI propõe conectar um trace estruturado a várias visualizações coordenadas.

## Proposta de valor

- **Observável:** cada representação precisa ter origem em um evento.
- **Explorável:** a pessoa pode pausar, avançar, retroceder e inspecionar estados.
- **Extensível:** novos eventos podem alimentar novos visualizadores.
- **Local-first:** o código e as sessões permanecem no dispositivo no MVP.
- **Honesto:** o produto mostra limites de instrumentação e não inventa semântica.

## Público inicial

1. Estudantes de programação e Ciência da Computação.
2. Pessoas que estão aprendendo Python e algoritmos.
3. Desenvolvedores que querem inspecionar fluxo e estado em exemplos pequenos.
4. Professores e criadores de material didático.

## Princípios de produto

1. A fidelidade da execução vale mais que a animação.
2. O usuário deve entender por que cada elemento visual apareceu.
3. A experiência deve ser útil mesmo sem IA.
4. Nenhum serviço pago deve ser obrigatório.
5. A interface deve funcionar em telas pequenas, mas priorizar produtividade em desktop.
6. Aumentar o escopo somente depois de validar o núcleo.

## Personalidade visual

Uma ferramenta de laboratório digital, com estética editorial e técnica. Predominância de navy, preto azulado, azul elétrico e branco. Evitar estética infantil, excesso de neon e aparência de painel corporativo genérico.

## Não objetivos

- Substituir IDEs profissionais.
- Ser um debugger completo de produção.
- Garantir visualização semântica de qualquer programa sem instrumentação.
- Ser uma plataforma online para executar código arbitrário de desconhecidos.
- Medir desempenho de produção ou afirmar custos de CPU reais apenas com base no tempo do browser.
- Utilizar IA para inventar uma explicação sobre eventos ausentes.

## Critério de sucesso do MVP

Uma pessoa consegue compreender melhor uma execução Python curta sem precisar interpretar somente logs textuais. O trace pode ser reproduzido para frente e para trás sem reexecutar o código, e todas as visualizações são derivadas dos mesmos eventos.
