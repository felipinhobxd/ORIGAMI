# 15 — Product Form and Deployment

## O que ORIGAMI é

ORIGAMI é uma **aplicação web especializada**, acessada pelo navegador. Sua experiência de uso lembra um pequeno IDE/laboratório interativo, mas não pretende substituir VS Code, PyCharm ou uma IDE de propósito geral.

O produto combina:
- editor de código;
- execução Python no navegador;
- visualização da execução;
- inspector de variáveis e pilha de chamadas;
- timeline para replay;
- exemplos e sessões locais.

## Não é (no MVP)

- Não é um programa desktop instalável.
- Não é um clone completo do VS Code.
- Não é um terminal com acesso livre ao Windows.
- Não executa scripts arbitrários do sistema operacional.
- Não oferece acesso direto à RAM física, processos ou arquivos do computador.
- Não é uma plataforma multiusuário ou serviço de execução em nuvem.

## Como o usuário abre

Durante o desenvolvimento, executar o servidor Vite localmente e abrir a URL local no navegador. A página e os assets são servidos localmente; o runtime Pyodide é inicializado no navegador dentro de Web Worker, seguindo as regras de execução e segurança dos documentos `04` e `07`.

Depois de validado, o frontend pode ser publicado como site estático em hospedagem compatível com Vite, como GitHub Pages ou Vercel. A execução Python permanece no navegador do visitante. Não é necessário backend para o MVP.

## Layout de laboratório

### Desktop
- barra superior com marca, projeto, runtime, idioma e tema;
- coluna esquerda: editor e seletor de exemplos;
- área central: palco de visualização;
- coluna direita: inspector, variáveis e call stack;
- faixa inferior: timeline e console.

### Mobile
Não tentar comprimir todas as colunas. Usar uma navegação por abas/segmentos: Code, Visual, Inspect e Output. Manter controles de execução acessíveis e timeline com gestos/controles apropriados.

## Por que web primeiro

- distribuição simples por URL;
- funciona em Windows, Linux e macOS com navegador compatível;
- não exige instalador;
- facilita demonstração no portfólio e no GitHub;
- Pyodide permite executar Python no navegador sem enviar o código a um backend;
- reduz o número de plataformas que precisam ser mantidas no MVP.

## Possível aplicativo desktop no futuro

Uma versão desktop pode ser considerada depois que o produto web estiver estável, por exemplo empacotando a aplicação com Tauri ou Electron. Isso é uma decisão futura e não deve influenciar a arquitetura do MVP sem necessidade concreta.
