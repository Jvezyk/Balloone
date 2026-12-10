# Balloone — Titans Grupo 2

Projeto do processo Trainee Titans 2026.2, desenvolvido pelo Grupo 2 da UnB/FCTE. O repositório reúne documentação técnica, software web e firmware.

## Organização do repositório

| Área | Descrição |
| --- | --- |
| [Software](software/README.md) | Interface web em React e TypeScript, visualização e diagnósticos |
| [Firmware](firmware/README.md) | Código C++17, diagnóstico nativo e implementação embarcada |
| Documentação MkDocs | Histórico, registros e documentação do projeto |

## Estado de desenvolvimento — 10/12/2026

A implementação de software e firmware encontra-se em fase de estabilização. A compilação nativa, os testes de diagnóstico, os testes do frontend, o lint e o build web foram aprovados segundo relato do desenvolvedor. Não houve coleta independente dos logs nesta revisão.

A validação física completa, a confirmação dos mecanismos de parada e a verificação da integração elétrica e mecânica permanecem pendentes de evidência. Os testes de software não equivalem à aprovação para operação física.

## Documentação do projeto

O site de documentação utiliza [MkDocs](https://www.mkdocs.org/) e [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/).

## Pré-requisitos

- Python 3.10 ou superior.
- `pip` disponível no terminal.
- Git instalado.

## Rodando localmente

Entre na pasta do repositório:

```bash
cd /caminho/para/Balloone
```

Crie o ambiente virtual:

```bash
python -m venv .venv
```

No Linux ou macOS, caso o comando `python` não esteja disponível, use:

```bash
python3 -m venv .venv
```

Ative o ambiente virtual.

No Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Se o PowerShell bloquear a ativação, libere apenas para a sessão atual:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

No Linux ou macOS:

```bash
source .venv/bin/activate
```

Instale as dependências:

```bash
pip install -r requirements.txt
```

Suba o servidor local:

```bash
mkdocs serve
```

Acesse no navegador:

```text
http://127.0.0.1:8000
```

## Validando a documentação

Antes de abrir um pull request, rode:

```bash
mkdocs build --strict
```

Esse comando gera o site estático e falha caso existam problemas relevantes de configuração, navegação ou links internos.

## Atalhos com Make

Se você tem o `make` instalado, os comandos acima ficam:

```bash
make help     # lista comandos
make setup    # cria venv e instala dependencias
make serve    # mkdocs serve em http://127.0.0.1:8000
make build    # mkdocs build --strict
make deploy   # mkdocs gh-deploy (cuidado: publica no GitHub Pages)
```
