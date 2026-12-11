<div align="center">
  <img src="public/origami.svg" alt="" width="60" height="60">
  <h1>ORIGAMI</h1>
  <p><strong>See code unfold.</strong></p>
  <p>Um laboratório visual de Python. Execute, pause e inspecione o que mudou a cada passo.</p>
  <p>
    <a href="#comece-em-minutos">Começar</a> ·
    <a href="#o-laboratório-em-ação">Ver as telas</a> ·
    <a href="#exemplos">Explorar os exemplos</a> ·
    <a href="docs/START_HERE.md">Ler a documentação</a>
  </p>
</div>

![Editor ORIGAMI com um exemplo de Bubble Sort, painel de arquivos e botão de execução](docs/images/editor-desktop.png)

## O laboratório em ação

Execute um exemplo e abra **View results**. A linha do tempo permite voltar a uma comparação, observar a lista naquele instante e conferir a linha de código, as variáveis e o console. A reprodução usa o registro da execução e preserva a posição da página.

![Reprodução de uma comparação real do Bubble Sort, com os dois valores destacados e os detalhes no inspector](docs/images/replay-desktop.png)

| No editor | Durante a execução | Depois da execução |
| :--- | :--- | :--- |
| Crie, renomeie, importe e exclua arquivos Python. As alterações são salvas no navegador. | Pyodide executa o arquivo ativo em um Web Worker. A barra indica que há processamento em andamento. | Avance ou retroceda um passo, altere a velocidade e examine os valores registrados. |

<details>
<summary>Ver a interface em celular</summary>

<br>
<img src="docs/images/editor-mobile.png" alt="Editor e painel de arquivos do ORIGAMI em português brasileiro no celular" width="360">

</details>

## Comece em minutos

Use Node.js 22.12+ na linha 22, Node.js 24 ou Node.js 26+.

```sh
git clone https://github.com/felipinhobxd/ORIGAMI.git
cd ORIGAMI
npm ci
npm run dev
```

1. Abra o endereço exibido pelo Vite.
2. Escolha **Bubble Sort** no seletor de exemplos ou importe um arquivo `.py`.
3. Clique em **Run**. O atalho dentro do editor é `Ctrl+Enter` ou `⌘+Enter`.
4. Use **View results** para abrir a visualização. **Play** no último evento reinicia a reprodução do registro.

O site abre em inglês na primeira visita. O cabeçalho oferece inglês, português brasileiro, espanhol, francês, alemão, hindi, russo, chinês simplificado, japonês e árabe.

### Seus arquivos

- **New file** cria um arquivo com um comentário de boas-vindas no idioma da interface.
- **Import .py** aceita vários arquivos Python em UTF-8 de até 16 KiB cada. Se um nome já existir, a cópia importada recebe um sufixo.
- Os ícones ao lado do nome renomeiam ou excluem o arquivo selecionado. A exclusão exige confirmação e afeta a cópia no navegador.
- **Saved locally** confirma que as alterações chegaram ao armazenamento do navegador. Os arquivos ficam em IndexedDB, por navegador e endereço do site.

## Exemplos

| Exemplo | O que acompanhar |
| :--- | :--- |
| **Bubble Sort** | Comparações adjacentes e trocas que movem os maiores valores para o fim. |
| **Ordenação por inserção** | O deslocamento de cada elemento até sua posição na parte já ordenada. |
| **Quicksort** | As partições em torno de um pivô e as chamadas recursivas. |
| **Fatorial** | A pilha de chamadas e os retornos da recursão. |
| **Busca em largura** | A ordem em que os nós entram na lista de visitados. |

Os eventos de comparação e troca vêm das chamadas explícitas à API `origami`. Eventos genéricos registram linhas, chamadas, retornos, exceções e a parte observada das variáveis.

## Desenvolvimento

| Comando | Ação |
| :--- | :--- |
| `npm test` | Executa os testes unitários. |
| `npm run typecheck` | Verifica os tipos do aplicativo e dos testes. |
| `npm run build` | Monta o site estático em `dist/`. |
| `npm run preview` | Serve o build local para revisão. |
| `npx playwright install chromium` | Instala o navegador dos testes ponta a ponta. |
| `npm run test:e2e` | Testa o build em Chromium. Execute `npm run build` antes. |
| `npm run assets` | Prepara os arquivos locais do Pyodide. Também roda no dev e no build. |

**Stack:** React, TypeScript, Vite, CodeMirror, Pyodide, IndexedDB, Vitest e Playwright.

Cada execução usa apenas o arquivo ativo. O código e os rascunhos ficam no navegador. Os arquivos do Pyodide são servidos junto com o aplicativo. O Web Worker mantém o editor responsivo, e o runtime é voltado para código de confiança. Consulte a [arquitetura](docs/03_ARCHITECTURE.md), o [contrato do trace](docs/05_EVENT_SCHEMA.md) e os [limites do runtime](docs/07_RUNTIME_SECURITY.md).
