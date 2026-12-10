# Balloone — Interface web

Titans Robotics — Grupo 2 | Trainee 2026.2

## Objetivo

Aplicação web responsiva do Balloone, desenvolvida em React e TypeScript. O projeto possui uma interface de bancada e uma implementação destinada à comunicação com a ESP32, incluindo visualização de imagem e apresentação de diagnósticos.

## Tecnologias

- React e TypeScript
- Vite
- CSS
- Oxlint
- Test runner nativo do Node.js

Ambiente registrado anteriormente: Node.js 24.15.0 e npm 11.12.1.

## Instalação e qualidade

Na raiz do repositório:

```bash
npm --prefix software ci
npm --prefix software run test
npm --prefix software run lint
npm --prefix software run build
```

O ambiente de desenvolvimento local pode ser iniciado com:

```bash
npm --prefix software run dev
```

## Organização

| Caminho | Responsabilidade |
| --- | --- |
| `src/components/dashboard/` | Painel, visualização e componentes de interação |
| `src/components/layout/` | Estrutura da interface |
| `src/styles/` | Estilos e responsividade |
| `src/utils/logs.ts` | Tratamento de registros |
| `tests/` | Testes automatizados |
| `vite.config.ts` | Configuração de build e desenvolvimento |

## Funcionalidades presentes no código

- Interface responsiva com suporte a dispositivos móveis.
- Painel de visualização de câmera e métricas de transmissão.
- Apresentação de estado de comunicação e comandos.
- Controles de interação e mecanismo de solicitação de parada.
- Histórico demonstrativo, filtragem e exportação de registros em TXT.

## Validação — 10/12/2026

| Verificação | Estado |
| --- | --- |
| Testes automatizados do frontend | Aprovados, conforme relato do desenvolvedor |
| Lint | Aprovado, conforme relato do desenvolvedor |
| Build TypeScript/Vite | Aprovado, conforme relato do desenvolvedor |
| Transmissão de vídeo | Observada em testes anteriores, com oscilação de FPS relatada |
| Integração física completa | Não confirmada |

A suíte atual inclui cinco casos de filtragem e exportação de logs. Não constitui teste de ponta a ponta da comunicação ou dos mecanismos de parada. Os resultados de build, lint e testes foram confirmados pelo desenvolvedor, sem coleta independente de logs de CI nesta revisão.

## Limitações

Parte dos indicadores e registros ainda é demonstrativa. Os valores de comando não são medições físicas de velocidade, e a indicação de parada não comprova a imobilização do equipamento. A existência da interface de comunicação não substitui a validação física supervisionada. O desempenho de vídeo não possui garantia de 30 FPS.
