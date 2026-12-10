## Validação do módulo de diagnóstico local — F04

**Data:** 03/12/2026

### Objetivo

Validar o módulo de logs e a organização modular do código em ambiente nativo, independentemente do hardware.

### Resultados

| Teste | Resultado |
|---|---|
| Compilação modular | Aprovado |
| Código de saída do programa | Aprovado |
| Mensagens INFO | Aprovado |
| Mensagens OK | Aprovado |
| Mensagens WARN | Aprovado |
| Mensagens ERROR | Aprovado |

### Evidências

- Compilação concluída em 7,01 segundos.
- Cinco testes automatizados executados com sucesso.
- Separação entre declaração e implementação do módulo Logger.
- Verificação das saídas padrão e de erro.

### Limitações

Os testes foram realizados exclusivamente no ambiente nativo do computador. Não representam validação do hardware ou do sistema embarcado.

**Issue relacionada:** #23 — F04.

## Validação da interface demonstrativa

### Verificações automatizadas

| Verificação | Resultado |
| --- | --- |
| Build TypeScript e Vite | Aprovado |
| Lint | Aprovado |

### Funcionalidades implementadas

- Apresentação dos indicadores demonstrativos.
- Filtragem dos registros por nível.
- Limpeza e restauração dos eventos.
- Exportação dos registros em formato TXT.
- Componentização da interface.
- Layout responsivo.

### Limitações

A aplicação utiliza dados locais demonstrativos,
sem comunicação com o equipamento físico.

Issues relacionadas: #10, #24 e #25.

## Casos de teste da interface demonstrativa

**Data:** 04/12/2026

| ID | Caso de teste | Resultado |
| --- | --- | --- |
| TC01 | Renderização inicial | Aprovado |
| TC02 | Filtro INFO | Aprovado |
| TC03 | Filtro OK | Aprovado |
| TC04 | Filtro WARN | Aprovado |
| TC05 | Estado vazio no filtro ERROR | Aprovado |
| TC06 | Limpeza dos registros | Aprovado |
| TC07 | Restauração dos registros | Aprovado |
| TC08 | Exportação em TXT | Aprovado |
| TC09 | Responsividade mobile | Aprovado |
| TC10 | Navegação por teclado | Aprovado |

### Evidências visuais

#### Interface desktop

![Interface desktop](assets/interface-desktop.png)

#### Interface mobile

![Interface mobile](assets/interface-mobile.png)

#### Filtragem dos eventos

![Filtragem](assets/interface-filtro.png)

### Resultados consolidados

- Build da interface: aprovado.
- Build do MkDocs: aprovado.
- Oxlint: 0 erros e 0 avisos.
- Testes manuais: 10/10 aprovados.

### Limitações

Os testes foram realizados em ambiente offline,
utilizando dados demonstrativos e sem comunicação
com o equipamento físico.

Issues relacionadas: #24, #25 e #27.