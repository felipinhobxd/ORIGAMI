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

O editor salva os nomes e o conteúdo dos arquivos Python, os rascunhos de exemplos e o arquivo ativo em IndexedDB na origem do laboratório. Limpar os dados do site remove esses rascunhos. O runtime recebe uma cópia apenas do arquivo executado, e os traces continuam em memória.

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

## Backup

O MVP não sincroniza com a nuvem. Usuário pode exportar arquivos manualmente. Uma futura sincronização exigiria decisão explícita, modelo de criptografia, autenticação, retenção e política de exclusão.

## Transparência

Mostrar uma indicação discreta: `Runs locally in your browser`. Não usar isso como promessa absoluta de isolamento. Explicar que o runtime pode baixar assets e que o código executado pode conter operações que não são totalmente observáveis.
