# 05 — Event Schema

## Objetivo

Definir um formato pequeno, versionado, serializável e estável para eventos de execução.

## Envelope comum

```json
{
  "schemaVersion": 1,
  "runId": "run-example-001",
  "seq": 12,
  "timeMs": 18.42,
  "type": "algorithm.swap",
  "source": {
    "file": "main.py",
    "line": 8,
    "column": 4
  },
  "scope": ["<module>", "bubble_sort"],
  "payload": {
    "collectionId": "values",
    "leftIndex": 0,
    "rightIndex": 1,
    "before": [8, 3],
    "after": [3, 8]
  }
}
```

O exemplo é ilustrativo. O contrato TypeScript real deve ser a fonte de verdade e validado em runtime.

## Campos

- `schemaVersion`: versão do contrato.
- `runId`: identificador da execução.
- `seq`: inteiro crescente e sem duplicatas dentro da execução.
- `timeMs`: tempo decorrido monotônico desde o início, não relógio de parede.
- `type`: discriminador do evento.
- `source`: localização de origem opcional.
- `scope`: pilha de escopos/caminhos lógicos, limitada.
- `payload`: payload serializável específico do tipo.

## Categorias iniciais

### Execução genérica

- `execution.started`
- `execution.completed`
- `execution.failed`
- `execution.cancelled`
- `execution.truncated`
- `execution.line`
- `execution.call`
- `execution.return`
- `execution.exception`

### Estado

- `state.snapshot`
- `state.delta`
- `output.stdout`
- `output.stderr`

### Eventos semânticos

- `algorithm.compare`
- `algorithm.swap`
- `graph.visit`
- `stack.push`
- `stack.pop`
- `queue.enqueue`
- `queue.dequeue`

Não emitir todos os tipos em todas as execuções. Visualizadores devem declarar os tipos que suportam.

## Regras de integridade

1. `seq` sempre crescente.
2. Payloads não contêm objetos Python vivos, funções, referências de runtime ou valores não serializáveis.
3. Payloads respeitam limites de tamanho.
4. `source` pode ser ausente se não houver mapeamento confiável.
5. Evento não suportado não deve ser convertido em outro tipo semanticamente diferente.
6. Trace truncado deve ter um marcador terminal claro.
7. O schema deve ser validado por testes e por validação no import de arquivos.

## Snapshots e checkpoints

- Eventos `state.snapshot` podem guardar estado serializado de variáveis suportadas.
- Checkpoints de replay podem ser derivados no frontend a cada N eventos ou após eventos de mutação.
- Checkpoints são auxiliares e não substituem os eventos originais.
- Armazenamento deve evitar duplicação de snapshots enormes.

## Import/export

Arquivo exportado deve conter:
- `format`: `origami-session`;
- `formatVersion`;
- metadados mínimos do projeto;
- código-fonte;
- parâmetros de execução;
- eventos;
- status de trace completo/truncado;
- versão do runtime, quando disponível.

Validar versão, tamanho total e schema antes de importar. Não restaurar execução a partir de um arquivo: importar apenas dados de sessão e trace.
