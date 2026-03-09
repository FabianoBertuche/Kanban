# KanbanFlow

Sistema web de organização de tarefas para equipes, inspirado em Trello/Asana/ClickUp, com visual clean e moderno.

## Funcionalidades

- Cadastro e login com conta individual (email/senha).
- Níveis de acesso por usuário: **Administrador**, **Gerente** e **Membro**.
- Criação e seleção de equipes.
- Criação de projetos por equipe.
- Criação e atribuição de atividades para pessoas da equipe.
- Quadro Kanban com status:
  - A fazer
  - Em andamento
  - Revisão
  - Concluído
- Persistência local no navegador via `localStorage`.

## Como executar

Abra o `index.html` diretamente no navegador ou rode um servidor local simples:

```bash
python3 -m http.server 8080
```

Depois acesse `http://localhost:8080`.

## Credenciais demo

Para facilitar testes, o sistema inicia com dados de demonstração:

- **Admin**
  - Email: `admin@kanbanflow.com`
  - Senha: `123456`
- **Membro**
  - Email: `ana@kanbanflow.com`
  - Senha: `123456`
