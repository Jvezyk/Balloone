# Arquitetura de software

## Visão geral

O projeto utiliza uma arquitetura monorepo, centralizando
a documentação, o firmware e a aplicação web.

## Tecnologias

- React e TypeScript.
- Vite.
- CSS modularizado por responsabilidade.
- C++ e PlatformIO.
- Python para testes automatizados.

## Organização da aplicação web

| Camada | Responsabilidade |
| --- | --- |
| Layout | Estrutura visual da aplicação |
| Dashboard | Apresentação das informações |
| UI | Componentes reutilizáveis |
| Types | Definição dos tipos de dados |
| Mocks | Dados demonstrativos |
| Styles | Identidade visual |

## Decisões arquiteturais

- Separação entre apresentação e dados.
- Componentização da interface.
- Centralização das variáveis de estilo.
- Desenvolvimento independente do hardware.
- Utilização de dados simulados na versão demonstrativa.

## Limitações atuais

A aplicação funciona localmente e não possui comunicação
com o equipamento físico.

## Rastreabilidade

- #10 — Arquitetura de software.
- #24 — Interface demonstrativa.
- #25 — Build da interface.