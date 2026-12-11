# 08 — Local Data and Privacy

## Princípio

ORIGAMI é local-first. No MVP, não precisa de login, banco remoto ou API de terceiros.

## Dados locais

Usar IndexedDB por meio de uma camada de storage isolada. Dados possíveis:
- projetos nomeados;
- código-fonte;
- idioma/tema;
- traces exportáveis;
- histórico curto de execuções, configurável;
- preferências do usuário.

O editor salva os nomes e o conteúdo dos arquivos Python, os rascunhos de exemplos e o arquivo ativo em IndexedDB na origem do laboratório. Idioma e tema usam preferências separadas em `localStorage` e não fazem parte do backup da sessão. Limpar os dados do site remove esses rascunhos e preferências. O runtime recebe uma cópia apenas do arquivo executado, e os traces continuam em memória.

O indicador de salvamento reflete a conclusão das transações. O seletor de arquivos importa apenas fontes Python UTF-8 de até 16 KiB. Nomes em conflito recebem um sufixo. A exclusão por confirmação remove o arquivo virtual em uma transação, junto com o ajuste da seleção quando necessário. Importar e excluir operam sobre cópias no navegador.

## Dados que não devem ser persistidos por padrão

- credenciais;
- cookies;
- tokens;
- variáveis de ambiente;
- conteúdo de diretórios locais;
- informações pessoais desnecessárias.

Snapshots de variáveis podem incluir dados sensíveis digitados no código. A UI deve avisar que sessões exportadas podem conter código e valores capturados.

## Exportação/importação

- Exportar sessão JSON versionada.
- Mostrar nome e tamanho antes de importar.
- Validar schema, versão e limites.
- Não executar código automaticamente ao importar.
- O usuário precisa acionar Run para executar.
- Permitir apagar projetos/sessões locais.

Na versão 1, o botão **Session** exporta todos os arquivos, o arquivo ativo e, quando existe, o trace atual com sua posição, velocidade e ritmo da timeline. O documento usa `format: "origami-session"` e `schemaVersion: 1`. O backup contém código-fonte e valores capturados nos snapshots; essa advertência aparece antes da exportação.

O arquivo tem limite total de 32 MiB, com até 100 arquivos de 16 KiB cada. A importação valida versão, campos, IDs e nomes únicos, seleção, eventos, sequência, timestamps, terminal, saída acumulada, arquivo-fonte e posição da timeline antes de apresentar a confirmação. A prévia mostra nome, tamanho, quantidade de arquivos e eventos. Substituir a sessão exige uma ação explícita e grava arquivos e seleção em uma única transação do IndexedDB; uma falha não altera o workspace atual.

A importação nunca executa Python e sempre restaura o replay pausado. Arquivos e seleção ficam no IndexedDB. O trace importado volta apenas para a memória da aba, como os traces produzidos localmente; após recarregar, os arquivos permanecem, mas o resultado precisa ser exportado previamente ou gerado por uma nova execução para voltar a aparecer.

## Backup

O MVP não sincroniza com a nuvem. Usuário pode exportar arquivos manualmente. Uma futura sincronização exigiria decisão explícita, modelo de criptografia, autenticação, retenção e política de exclusão.

## Transparência

Mostrar uma indicação discreta: `Runs locally in your browser`. Não usar isso como promessa absoluta de isolamento. Explicar que o runtime pode baixar assets e que o código executado pode conter operações que não são totalmente observáveis.
