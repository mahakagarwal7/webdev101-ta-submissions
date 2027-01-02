(() => {
    "use strict";

    const STORAGE_KEY = "task-management-app-v1";

    let allProjects = [];
    let activeProject = null;
    let nextTicketId = 1;
    let editingTicketId = null;
    let modalOpen = false;

    const $ = (selector, root = document) => root.querySelector(selector);

    const projectList = $(".projects");
    const projectNameInput = $(".project-name");
    const createProjectBtn = $(".create-project");
    const activeProjectName = $(".active-project-name");
    const ticketList = $(".tickets");
    const ticketCount = $(".ticket-count");
    const emptyState = $(".empty-state");
    const modal = $(".create-ticket-modal");
    const closeModalBtn = $(".close-modal-btn");
    const openModalBtn = $(".open-modal-btn");
    const ticketForm = $(".ticket-input-form");
    const modalHeading = $("#modal-heading");
    const submitTicketBtn = $(".create-ticket");

    if (![projectList, projectNameInput, createProjectBtn, activeProjectName,
        ticketList, ticketCount, emptyState, modal, closeModalBtn,
        openModalBtn, ticketForm, modalHeading, submitTicketBtn].every(Boolean)) {
        console.error("Task Management: required starter HTML elements are missing.");
        return;
    }

    const titleInput = $("#title", ticketForm);
    const descriptionInput = $("#description", ticketForm);
    const priorityInputs = [...ticketForm.querySelectorAll('input[name="priority"]')];

    function addStyles() {
        const style = document.createElement("style");
        style.textContent = `
            .tm-message{font-size:.85rem;margin:6px 0 0;color:#b91c1c;min-height:1em}
            .tm-toolbar{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:18px 0}
            .tm-toolbar input,.tm-toolbar select,.tm-project-actions input{padding:10px 12px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#172033}
            .tm-toolbar input{flex:1;min-width:180px}
            .tm-project-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
            .tm-project-actions button,.tm-toolbar button,.ticket-actions button,.tm-status-btn{cursor:pointer;border:0;border-radius:7px;padding:9px 12px}
            .tm-secondary{background:#eef2ff;color:#3730a3}
            .tm-danger{background:#fee2e2;color:#991b1b}
            .tm-summary{display:flex;gap:14px;flex-wrap:wrap;margin:10px 0 16px;color:#475569;font-size:.9rem}
            .tm-summary strong{color:#172033}
            .tm-status{display:inline-flex;align-items:center;gap:6px;margin:10px 0;color:#475569;font-size:.85rem}
            .tm-status.completed{color:#15803d}
            .tm-status-btn{background:#ecfdf5;color:#166534;margin:8px 8px 0 0}
            .tm-status-btn.pending{background:#f1f5f9;color:#334155}
            .ticket-card.is-completed .ticket-title,.ticket-card.is-completed .ticket-description{text-decoration:line-through;opacity:.65}
            .tm-modal-error{color:#b91c1c;font-size:.85rem;min-height:1.1em;margin:8px 0}
            .tm-project-error{color:#b91c1c;font-size:.85rem;min-height:1.1em;margin:6px 0}
            .tm-toolbar button:disabled,.tm-project-actions button:disabled{opacity:.5;cursor:not-allowed}
            @media(max-width:600px){.tm-toolbar{align-items:stretch}.tm-toolbar input,.tm-toolbar select{width:100%}}
        `;
        document.head.appendChild(style);
    }

    function showMessage(element, message) {
        element.textContent = message;
        element.hidden = !message;
    }

    function validateProjectName(value, currentProject = null) {
        const name = value.trim();
        if (!name) return "Project name is required.";
        if (name.length < 3 || name.length > 30) return "Project name must be 3–30 characters long.";
        const duplicate = allProjects.some(project =>
            project !== currentProject && project.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) return "A project with this name already exists.";
        return "";
    }

    function validateTicket(data) {
        const title = (data.title || "").trim();
        const description = (data.description || "").trim();
        const priority = (data.priority || "").toLowerCase();
        if (title.length < 3 || title.length > 60) return "Title must be 3–60 characters long.";
        if (description.length < 5 || description.length > 300) return "Description must be 5–300 characters long.";
        if (!["high", "medium", "low"].includes(priority)) return "Please select a valid priority.";
        if (!activeProject) return "Select a project first.";
        return "";
    }

    function saveData() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                projects: allProjects,
                nextTicketId
            }));
            return true;
        } catch (error) {
            console.error("Could not save task data:", error);
            alert("Your changes are visible, but could not be saved in this browser. Check storage settings or available space.");
            return false;
        }
    }

    function loadData() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.projects)) throw new Error("Invalid saved project data");

            allProjects = parsed.projects
                .filter(project => project && typeof project.name === "string")
                .map(project => ({
                    name: project.name,
                    tickets: Array.isArray(project.tickets)
                        ? project.tickets.filter(ticket => ticket && Number.isInteger(Number(ticket.id)))
                            .map(ticket => ({
                                id: Number(ticket.id),
                                title: String(ticket.title ?? ""),
                                description: String(ticket.description ?? ""),
                                priority: ["high", "medium", "low"].includes(String(ticket.priority).toLowerCase())
                                    ? String(ticket.priority).toLowerCase() : "medium",
                                status: ticket.status === "Completed" ? "Completed" : "Pending"
                            }))
                        : (Array.isArray(project.tickites) ? project.tickites.map(ticket => ({
                            id: Number(ticket.id),
                            title: String(ticket.title ?? ""),
                            description: String(ticket.description ?? ""),
                            priority: ["high", "medium", "low"].includes(String(ticket.priority).toLowerCase())
                                ? String(ticket.priority).toLowerCase() : "medium",
                            status: ticket.status === "Completed" ? "Completed" : "Pending"
                        })) : [])
                }));

            const largestId = allProjects.reduce((largest, project) =>
                Math.max(largest, ...project.tickets.map(ticket => ticket.id)), 0);
            nextTicketId = Math.max(Number(parsed.nextTicketId) || 1, largestId + 1);
        } catch (error) {
            console.error("Saved task data could not be read:", error);
            allProjects = [];
            nextTicketId = 1;
            alert("Saved task data could not be loaded. The app has started with an empty workspace.");
        }
    }

    function createProject(name) {
        const project = { name: name.trim(), tickets: [] };
        allProjects.push(project);
        saveData();
        renderProjects();
        selectProject(project);
    }

    function renderProjects() {
        projectList.innerHTML = "";
        allProjects.forEach(project => {
            const li = document.createElement("li");
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = project.name;
            button.setAttribute("aria-pressed", String(project === activeProject));
            if (project === activeProject) li.classList.add("active-project");
            button.addEventListener("click", () => selectProject(project));
            li.appendChild(button);
            projectList.appendChild(li);
        });
    }

    function selectProject(project) {
        activeProject = project;
        if (searchInput) searchInput.value = "";
        if (priorityFilter) priorityFilter.value = "all";
        activeProjectName.textContent = project ? project.name : "Select a project";
        openModalBtn.disabled = !project;
        renameProjectBtn.disabled = !project;
        deleteProjectBtn.disabled = !project;
        searchInput.disabled = !project;
        priorityFilter.disabled = !project;
        renderProjects();
        renderTickets();
    }

    const projectError = document.createElement("p");
    projectError.className = "tm-project-error";
    projectError.setAttribute("aria-live", "polite");
    projectNameInput.insertAdjacentElement("afterend", projectError);

    const projectActions = document.createElement("div");
    projectActions.className = "tm-project-actions";
    const renameProjectBtn = document.createElement("button");
    renameProjectBtn.type = "button";
    renameProjectBtn.className = "tm-secondary";
    renameProjectBtn.textContent = "Rename project";
    const deleteProjectBtn = document.createElement("button");
    deleteProjectBtn.type = "button";
    deleteProjectBtn.className = "tm-danger";
    deleteProjectBtn.textContent = "Delete project";
    projectActions.append(renameProjectBtn, deleteProjectBtn);
    activeProjectName.insertAdjacentElement("afterend", projectActions);

    const toolbar = document.createElement("div");
    toolbar.className = "tm-toolbar";
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.placeholder = "Search tickets by title or description…";
    searchInput.setAttribute("aria-label", "Search tickets");
    const priorityFilter = document.createElement("select");
    priorityFilter.setAttribute("aria-label", "Filter tickets by priority");
    [["all", "All priorities"], ["high", "High priority"], ["medium", "Medium priority"], ["low", "Low priority"]]
        .forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            priorityFilter.appendChild(option);
        });
    toolbar.append(searchInput, priorityFilter);
    const panel = ticketList.closest(".panel") || ticketList.parentElement;
    panel.insertBefore(toolbar, ticketList);

    const summary = document.createElement("div");
    summary.className = "tm-summary";
    summary.setAttribute("aria-live", "polite");
    panel.insertBefore(summary, ticketList);

    const modalError = document.createElement("p");
    modalError.className = "tm-modal-error";
    modalError.setAttribute("aria-live", "polite");
    ticketForm.insertBefore(modalError, submitTicketBtn);

    function renderSummary() {
        if (!activeProject) {
            summary.textContent = "Choose a project to see its ticket summary.";
            return;
        }
        const total = activeProject.tickets.length;
        const completed = activeProject.tickets.filter(ticket => ticket.status === "Completed").length;
        summary.innerHTML = "";
        const items = [
            ["Total", total],
            ["Pending", total - completed],
            ["Completed", completed]
        ];
        items.forEach(([label, value]) => {
            const span = document.createElement("span");
            const strong = document.createElement("strong");
            strong.textContent = String(value);
            span.append(document.createTextNode(label + ": "), strong);
            summary.appendChild(span);
        });
    }

    function renderTickets() {
        ticketList.innerHTML = "";
        if (!activeProject) {
            ticketCount.textContent = "0 tickets";
            emptyState.hidden = false;
            emptyState.textContent = "Create or select a project to view tickets.";
            renderSummary();
            return;
        }

        const tickets = activeProject.tickets;
        const query = searchInput.value.trim().toLowerCase();
        const selectedPriority = priorityFilter.value;
        const visible = tickets.filter(ticket => {
            const matchesSearch = !query ||
                ticket.title.toLowerCase().includes(query) ||
                ticket.description.toLowerCase().includes(query);
            const matchesPriority = selectedPriority === "all" || ticket.priority === selectedPriority;
            return matchesSearch && matchesPriority;
        });

        ticketCount.textContent = `Showing ${visible.length} of ${tickets.length} ticket(s)`;
        emptyState.hidden = visible.length > 0;
        if (!visible.length) {
            if (!tickets.length) emptyState.textContent = "No tickets in this project. Create your first ticket!";
            else if (query && selectedPriority !== "all") emptyState.textContent = "No tickets match your search and priority filter.";
            else if (query) emptyState.textContent = "No tickets match your search.";
            else emptyState.textContent = "No tickets match this priority filter.";
        }

        visible.forEach(ticket => ticketList.appendChild(createTicketNode(ticket)));
        renderSummary();
    }

    function createTicketNode(ticket) {
        const card = document.createElement("article");
        card.className = `ticket-card priority-${ticket.priority}${ticket.status === "Completed" ? " is-completed" : ""}`;
        card.innerHTML = `
            <div class="ticket-header">
                <span class="ticket-id"></span>
                <span class="ticket-priority"></span>
            </div>
            <h3 class="ticket-title"></h3>
            <p class="ticket-description"></p>
            <p class="tm-status"></p>
            <div class="ticket-actions">
                <button class="tm-status-btn" type="button"></button>
                <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
                <button class="delete-ticket-btn" type="button">Delete</button>
            </div>`;
        $(".ticket-id", card).textContent = `Ticket #${ticket.id}`;
        $(".ticket-title", card).textContent = ticket.title;
        $(".ticket-description", card).textContent = ticket.description;
        $(".ticket-priority", card).textContent = ticket.priority[0].toUpperCase() + ticket.priority.slice(1);
        const status = $(".tm-status", card);
        status.textContent = ticket.status;
        if (ticket.status === "Completed") status.classList.add("completed");
        const toggle = $(".tm-status-btn", card);
        toggle.textContent = ticket.status === "Completed" ? "Mark pending" : "Mark completed";
        toggle.classList.toggle("pending", ticket.status === "Completed");
        toggle.addEventListener("click", () => {
            ticket.status = ticket.status === "Completed" ? "Pending" : "Completed";
            saveData();
            renderTickets();
        });
        $(".edit-ticket-btn", card).addEventListener("click", () => editTicket(ticket.id));
        $(".delete-ticket-btn", card).addEventListener("click", () => deleteTicket(ticket.id));
        return card;
    }

    function resetModal() {
        ticketForm.reset();
        editingTicketId = null;
        modalHeading.textContent = "Create ticket";
        submitTicketBtn.textContent = "Create ticket";
        showMessage(modalError, "");
        const medium = ticketForm.querySelector('input[name="priority"][value="medium"]');
        if (medium) medium.checked = true;
    }

    function openModal() {
        if (!activeProject) return;
        modal.classList.remove("close-modal");
        modalOpen = true;
        titleInput.focus();
    }

    function closeModal() {
        modal.classList.add("close-modal");
        modalOpen = false;
        resetModal();
        openModalBtn.focus();
    }

    function editTicket(id) {
        if (!activeProject) return;
        const ticket = activeProject.tickets.find(item => item.id === id);
        if (!ticket) return;
        editingTicketId = id;
        modalHeading.textContent = "Edit ticket";
        submitTicketBtn.textContent = "Save changes";
        titleInput.value = ticket.title;
        descriptionInput.value = ticket.description;
        const priority = ticketForm.querySelector(`input[name="priority"][value="${ticket.priority}"]`);
        if (priority) priority.checked = true;
        showMessage(modalError, "");
        openModal();
    }

    function deleteTicket(id) {
        if (!activeProject) return;
        const ticket = activeProject.tickets.find(item => item.id === id);
        if (!ticket || !confirm(`Delete ticket "${ticket.title}"?`)) return;
        activeProject.tickets = activeProject.tickets.filter(item => item.id !== id);
        saveData();
        renderTickets();
    }

    createProjectBtn.addEventListener("click", () => {
        const error = validateProjectName(projectNameInput.value);
        if (error) {
            showMessage(projectError, error);
            projectNameInput.focus();
            return;
        }
        showMessage(projectError, "");
        createProject(projectNameInput.value);
        projectNameInput.value = "";
    });

    projectNameInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            createProjectBtn.click();
        }
    });

    renameProjectBtn.addEventListener("click", () => {
        if (!activeProject) return;
        const nextName = prompt("Enter a new project name:", activeProject.name);
        if (nextName === null) return;
        const error = validateProjectName(nextName, activeProject);
        if (error) {
            alert(error);
            return;
        }
        activeProject.name = nextName.trim();
        saveData();
        renderProjects();
        activeProjectName.textContent = activeProject.name;
    });

    deleteProjectBtn.addEventListener("click", () => {
        if (!activeProject) return;
        const name = activeProject.name;
        if (!confirm(`Delete project "${name}" and all of its tickets? This cannot be undone.`)) return;
        allProjects = allProjects.filter(project => project !== activeProject);
        activeProject = null;
        searchInput.value = "";
        priorityFilter.value = "all";
        saveData();
        selectProject(null);
    });

    openModalBtn.addEventListener("click", openModal);
    closeModalBtn.addEventListener("click", closeModal);
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && modalOpen) closeModal();
    });

    ticketForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!activeProject) return;
        const selected = ticketForm.querySelector('input[name="priority"]:checked');
        const data = {
            title: titleInput.value.trim(),
            description: descriptionInput.value.trim(),
            priority: selected ? selected.value.toLowerCase() : ""
        };
        const error = validateTicket(data);
        if (error) {
            showMessage(modalError, error);
            return;
        }
        showMessage(modalError, "");
        if (editingTicketId !== null) {
            const ticket = activeProject.tickets.find(item => item.id === editingTicketId);
            if (!ticket) return;
            ticket.title = data.title;
            ticket.description = data.description;
            ticket.priority = data.priority;
        } else {
            activeProject.tickets.push({
                id: nextTicketId++,
                title: data.title,
                description: data.description,
                priority: data.priority,
                status: "Pending"
            });
        }
        saveData();
        renderTickets();
        closeModal();
    });

    searchInput.addEventListener("input", renderTickets);
    priorityFilter.addEventListener("change", renderTickets);

    addStyles();
    loadData();
    renderProjects();
    selectProject(null);
})();
