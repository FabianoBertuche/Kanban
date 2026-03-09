const STORAGE_KEY = "kanbanflow-data-v1";

const defaultData = {
  users: [],
  sessionUserId: null,
  teams: [],
  projects: [],
  tasks: [],
};

const state = loadData();

const views = {
  auth: document.getElementById("auth-view"),
  dashboard: document.getElementById("dashboard-view"),
};

const refs = {
  tabs: document.querySelectorAll(".tab"),
  loginForm: document.getElementById("login-form"),
  registerForm: document.getElementById("register-form"),
  authMessage: document.getElementById("auth-message"),
  welcomeText: document.getElementById("welcome-text"),
  teamsList: document.getElementById("teams-list"),
  projectsList: document.getElementById("projects-list"),
  projectTitle: document.getElementById("project-title"),
  projectMeta: document.getElementById("project-meta"),
  board: document.getElementById("board"),
  newTeamBtn: document.getElementById("new-team-btn"),
  newProjectBtn: document.getElementById("new-project-btn"),
  newTaskBtn: document.getElementById("new-task-btn"),
  logoutBtn: document.getElementById("logout-btn"),
  modal: document.getElementById("modal"),
  modalTitle: document.getElementById("modal-title"),
  modalFields: document.getElementById("modal-fields"),
  modalForm: document.getElementById("modal-form"),
};

let activeTab = "login";
let selectedTeamId = null;
let selectedProjectId = null;

setupAuthTabs();
setupAuthForms();
setupDashboardActions();
bootstrapDemoIfEmpty();
render();

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(defaultData);
  return { ...structuredClone(defaultData), ...JSON.parse(raw) };
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function setupAuthTabs() {
  refs.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeTab = tab.dataset.tab;
      refs.tabs.forEach((other) => other.classList.toggle("active", other === tab));
      refs.loginForm.classList.toggle("hidden", activeTab !== "login");
      refs.registerForm.classList.toggle("hidden", activeTab !== "register");
      refs.authMessage.textContent = "";
    });
  });
}

function setupAuthForms() {
  refs.loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const password = document.getElementById("login-password").value;

    const user = state.users.find((u) => u.email === email && u.password === password);
    if (!user) {
      refs.authMessage.textContent = "Credenciais inválidas.";
      return;
    }

    state.sessionUserId = user.id;
    saveData();
    render();
  });

  refs.registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const user = {
      id: crypto.randomUUID(),
      name: document.getElementById("register-name").value.trim(),
      email: document.getElementById("register-email").value.trim().toLowerCase(),
      password: document.getElementById("register-password").value,
      role: document.getElementById("register-role").value,
    };

    if (state.users.some((existing) => existing.email === user.email)) {
      refs.authMessage.textContent = "Email já cadastrado.";
      return;
    }

    state.users.push(user);
    state.sessionUserId = user.id;
    refs.authMessage.textContent = "Conta criada com sucesso.";
    saveData();
    render();
  });
}

function setupDashboardActions() {
  refs.logoutBtn.addEventListener("click", () => {
    state.sessionUserId = null;
    saveData();
    render();
  });

  refs.newTeamBtn.addEventListener("click", () => {
    openModal("Nova equipe", [
      { key: "name", label: "Nome da equipe", type: "text", required: true },
      { key: "description", label: "Descrição", type: "text", required: true },
    ], (values) => {
      const team = {
        id: crypto.randomUUID(),
        name: values.name,
        description: values.description,
        ownerId: state.sessionUserId,
        members: [{ userId: state.sessionUserId, access: currentUser().role }],
      };
      state.teams.push(team);
      selectedTeamId = team.id;
      saveData();
      render();
    });
  });

  refs.newProjectBtn.addEventListener("click", () => {
    if (!selectedTeamId) {
      alert("Selecione ou crie uma equipe primeiro.");
      return;
    }
    openModal("Novo projeto", [
      { key: "name", label: "Nome do projeto", type: "text", required: true },
      { key: "description", label: "Descrição", type: "text", required: true },
    ], (values) => {
      const project = {
        id: crypto.randomUUID(),
        teamId: selectedTeamId,
        name: values.name,
        description: values.description,
        createdBy: state.sessionUserId,
      };
      state.projects.push(project);
      selectedProjectId = project.id;
      saveData();
      render();
    });
  });

  refs.newTaskBtn.addEventListener("click", () => {
    if (!selectedProjectId) return;
    const assigneeOptions = teamMembers(selectedTeamId).map((m) => ({
      value: m.id,
      label: `${m.name} (${m.roleLabel})`,
    }));

    openModal("Nova atividade", [
      { key: "title", label: "Título", type: "text", required: true },
      { key: "description", label: "Descrição", type: "text", required: true },
      { key: "priority", label: "Prioridade", type: "select", options: ["Baixa", "Média", "Alta"] },
      { key: "assigneeId", label: "Responsável", type: "select", options: assigneeOptions },
    ], (values) => {
      state.tasks.push({
        id: crypto.randomUUID(),
        projectId: selectedProjectId,
        title: values.title,
        description: values.description,
        priority: values.priority,
        assigneeId: values.assigneeId,
        status: "todo",
      });
      saveData();
      renderBoard();
    });
  });
}

function bootstrapDemoIfEmpty() {
  if (state.users.length) return;

  const admin = {
    id: crypto.randomUUID(),
    name: "Admin Demo",
    email: "admin@kanbanflow.com",
    password: "123456",
    role: "admin",
  };

  const member = {
    id: crypto.randomUUID(),
    name: "Ana Produto",
    email: "ana@kanbanflow.com",
    password: "123456",
    role: "member",
  };

  const team = {
    id: crypto.randomUUID(),
    name: "Equipe Produto",
    description: "Planejamento e execução do roadmap",
    ownerId: admin.id,
    members: [
      { userId: admin.id, access: "admin" },
      { userId: member.id, access: "member" },
    ],
  };

  const project = {
    id: crypto.randomUUID(),
    teamId: team.id,
    name: "App Mobile 2.0",
    description: "Entrega da nova versão com foco em UX",
    createdBy: admin.id,
  };

  const seedTasks = [
    {
      id: crypto.randomUUID(),
      projectId: project.id,
      title: "Mapear jornadas críticas",
      description: "Entrevistar usuários e documentar insights.",
      priority: "Alta",
      assigneeId: member.id,
      status: "doing",
    },
    {
      id: crypto.randomUUID(),
      projectId: project.id,
      title: "Definir backlog trimestral",
      description: "Priorizar iniciativas com liderança.",
      priority: "Média",
      assigneeId: admin.id,
      status: "todo",
    },
  ];

  state.users.push(admin, member);
  state.teams.push(team);
  state.projects.push(project);
  state.tasks.push(...seedTasks);
  saveData();
}

function currentUser() {
  return state.users.find((u) => u.id === state.sessionUserId);
}

function render() {
  const loggedIn = Boolean(currentUser());
  views.auth.classList.toggle("hidden", loggedIn);
  views.dashboard.classList.toggle("hidden", !loggedIn);

  if (!loggedIn) return;

  const user = currentUser();
  refs.welcomeText.textContent = `${user.name} • acesso ${labelRole(user.role)}`;

  const userTeams = state.teams.filter((team) =>
    team.members.some((member) => member.userId === user.id)
  );

  if (!selectedTeamId || !userTeams.some((team) => team.id === selectedTeamId)) {
    selectedTeamId = userTeams[0]?.id ?? null;
  }

  renderTeams(userTeams);
  renderProjects();
  renderBoard();
}

function renderTeams(teams) {
  refs.teamsList.innerHTML = "";
  teams.forEach((team) => {
    const li = document.createElement("li");
    li.classList.toggle("active", team.id === selectedTeamId);
    li.innerHTML = `<strong>${team.name}</strong><br><small>${team.description}</small>`;
    li.addEventListener("click", () => {
      selectedTeamId = team.id;
      selectedProjectId = null;
      renderProjects();
      renderBoard();
      renderTeams(teams);
    });
    refs.teamsList.appendChild(li);
  });
}

function renderProjects() {
  refs.projectsList.innerHTML = "";
  const projects = state.projects.filter((project) => project.teamId === selectedTeamId);

  if (!selectedProjectId || !projects.some((p) => p.id === selectedProjectId)) {
    selectedProjectId = projects[0]?.id ?? null;
  }

  projects.forEach((project) => {
    const li = document.createElement("li");
    li.classList.toggle("active", project.id === selectedProjectId);
    li.innerHTML = `<strong>${project.name}</strong><br><small>${project.description}</small>`;
    li.addEventListener("click", () => {
      selectedProjectId = project.id;
      renderProjects();
      renderBoard();
    });
    refs.projectsList.appendChild(li);
  });
}

function renderBoard() {
  refs.board.innerHTML = "";
  const project = state.projects.find((p) => p.id === selectedProjectId);

  refs.newTaskBtn.classList.toggle("hidden", !project);

  if (!project) {
    refs.projectTitle.textContent = "Selecione um projeto";
    refs.projectMeta.textContent = "Crie projetos para começar a distribuir atividades.";
    return;
  }

  const team = state.teams.find((t) => t.id === project.teamId);
  refs.projectTitle.textContent = project.name;
  refs.projectMeta.textContent = `${project.description} • ${team?.name ?? "Sem equipe"}`;

  const statusMap = {
    todo: "A fazer",
    doing: "Em andamento",
    review: "Revisão",
    done: "Concluído",
  };

  Object.entries(statusMap).forEach(([status, title]) => {
    const column = document.createElement("section");
    column.className = "column";
    column.innerHTML = `<h4>${title}</h4><div class="tasks"></div>`;
    const list = column.querySelector(".tasks");

    state.tasks
      .filter((task) => task.projectId === project.id && task.status === status)
      .forEach((task) => list.appendChild(renderTaskCard(task)));

    refs.board.appendChild(column);
  });
}

function renderTaskCard(task) {
  const template = document.getElementById("task-template");
  const card = template.content.firstElementChild.cloneNode(true);
  const assignee = state.users.find((user) => user.id === task.assigneeId);

  card.querySelector("h4").textContent = task.title;
  card.querySelector(".description").textContent = task.description;

  const chips = card.querySelector(".chips");
  chips.innerHTML = [
    `<span class="chip">Prioridade: ${task.priority}</span>`,
    `<span class="chip">Responsável: ${assignee?.name ?? "Não definido"}</span>`,
  ].join("");

  const statusSelect = card.querySelector(".status-select");
  statusSelect.value = task.status;
  statusSelect.addEventListener("change", () => {
    task.status = statusSelect.value;
    saveData();
    renderBoard();
  });

  return card;
}

function teamMembers(teamId) {
  const team = state.teams.find((item) => item.id === teamId);
  if (!team) return [];

  return team.members
    .map((member) => {
      const user = state.users.find((item) => item.id === member.userId);
      if (!user) return null;
      return { ...user, roleLabel: labelRole(member.access) };
    })
    .filter(Boolean);
}

function labelRole(role) {
  const labels = { admin: "Administrador", manager: "Gerente", member: "Membro" };
  return labels[role] ?? role;
}

function openModal(title, fields, onSubmit) {
  refs.modalTitle.textContent = title;
  refs.modalFields.innerHTML = "";

  fields.forEach((field) => {
    const label = document.createElement("label");
    label.textContent = field.label;

    if (field.type === "select") {
      const select = document.createElement("select");
      select.name = field.key;
      const options = field.options.map((option) =>
        typeof option === "string" ? { value: option, label: option } : option
      );
      options.forEach((option) => {
        const opt = document.createElement("option");
        opt.value = option.value;
        opt.textContent = option.label;
        select.appendChild(opt);
      });
      label.appendChild(select);
    } else {
      const input = document.createElement("input");
      input.type = field.type;
      input.name = field.key;
      input.required = Boolean(field.required);
      label.appendChild(input);
    }

    refs.modalFields.appendChild(label);
  });

  refs.modalForm.onsubmit = (event) => {
    event.preventDefault();
    const formData = new FormData(refs.modalForm);
    const values = Object.fromEntries(formData.entries());
    onSubmit(values);
    refs.modal.close();
  };

  refs.modal.showModal();
}
