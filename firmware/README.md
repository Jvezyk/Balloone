# Firmware — Balloone Grupo 2

Titans Robotics — Grupo 2 | Trainee 2026.2

## Objetivo

Firmware do Balloone, desenvolvido em C++17, com ambiente de diagnóstico nativo e implementação embarcada para ESP32. Este documento registra a organização, o escopo e as evidências de validação do software.

## Organização

| Caminho | Responsabilidade |
| --- | --- |
| `src/main.cpp` | Diagnóstico local independente do equipamento |
| `src/embedded/` | Implementação embarcada |
| `include/drive/` | Lógica de controle isolada |
| `include/core/` | Identificação de versão |
| `include/diagnostics/` e `src/diagnostics/` | Relatório de diagnóstico |
| `include/logger.h` e `src/logger.cpp` | Registro de eventos |
| `scripts/` | Automação de build e inclusão de recursos do painel |
| `test/` | Testes de software |
| `platformio.ini` | Configuração dos ambientes |

A implementação embarcada inclui comunicação local, painel web, transmissão de imagem e mecanismos de parada. A existência desses recursos no código não comprova sua eficácia no equipamento físico.

## Ambiente de referência

| Ferramenta | Versão ou configuração |
| --- | --- |
| PlatformIO Core | 6.2.0 |
| PlatformIO Native | 1.2.1 |
| GCC e G++ | 16.2.0 (referência registrada anteriormente) |
| Padrão C++ | C++17 |
| IDE | Visual Studio Code |
| Toolchain nativa no Windows | MSYS2 UCRT64 |

O projeto distingue os ambientes `native` (diagnóstico local) e `wrover_cam` (implementação embarcada).

## Validação de diagnóstico local

Na pasta `firmware`, com PlatformIO e G++ disponíveis no PATH:

```powershell
pio run -e native
python test/test_logger.py
```

O relatório textual pode ser consultado no Windows com:

```powershell
.\.pio\build\native\program.exe --report
```

No Linux, o executável não possui a extensão .exe.

A suíte de diagnóstico contém 13 casos, incluindo conteúdo e ordem de mensagens, separação de stdout e stderr, mensagens vazias, caracteres especiais, identificação do relatório e opções inválidas. O arquivo `test/test_drive.cpp` contém testes adicionais da lógica isolada; sua execução não foi confirmada nesta revisão.

## Evidências e estado — 10/12/2026

| Verificação | Estado |
| --- | --- |
| Compilação do ambiente nativo | Aprovada, conforme relato do desenvolvedor |
| Suíte de diagnóstico local | Aprovada, conforme relato do desenvolvedor |
| Testes adicionais da lógica isolada | Execução não confirmada nesta revisão |
| Compilação embarcada da revisão final | Não confirmada nesta revisão |
| Integração elétrica e mecânica | Validação física não confirmada |
| Mecanismos de parada no equipamento | Validação física não confirmada |

Em 03/12/2026, a primeira compilação nativa havia sido registrada com duração de 6,06 segundos. Em 10/12/2026, foram resolvidas dificuldades de localização do PlatformIO e do G++ no PATH; o desenvolvedor confirmou a conclusão da compilação nativa e dos testes de diagnóstico.

Esses registros são declarações do desenvolvedor, não logs independentes de CI.

## Limitações e segurança

- O diagnóstico nativo não mede o funcionamento da eletrônica.
- Os valores apresentados pelo painel representam comandos, não velocidade medida nem confirmação física de parada.
- A perda de vídeo e a resposta dos mecanismos de parada permanecem pontos de atenção.
- A avaliação física requer supervisão responsável, ambiente controlado e ausência de acessórios perigosos. Não se deve tratar o resultado dos testes locais como autorização para operação.

## Rastreabilidade

- Issue #8 — F01: Organização do firmware.
- Issue #22 — F03: Base versionada do firmware.
- Issue #23 — F04: Diagnóstico local isolado.
