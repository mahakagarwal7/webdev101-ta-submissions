var allProjects = [];
var activeProject = null;
var ticketId = 1;
var editing = null;

var list = document.querySelector(".projects");
var form = document.querySelector(".ticket-input-form");
var modal = document.querySelector(".create-ticket-modal");
var search = document.querySelector("#search");
var filter = document.querySelector("#filter");
var openButton = document.querySelector(".open-modal-btn");
var projectInput = document.querySelector(".project-name");
var storageKey = "task-management-workspace";

function save() {
    var data = {
        projects: allProjects,
        nextId: ticketId
    };
    try {
        localStorage.setItem(storageKey, JSON.stringify(data));
    } catch (error) {
        document.querySelector("#summary").textContent = "Storage is unavailable in this browser.";
    }
}

function restore() {
    try {
        var saved = localStorage.getItem(storageKey);
        if (!saved) return;
        var data = JSON.parse(saved);
        if (!data || !Array.isArray(data.projects)) return;

        allProjects = data.projects;
        ticketId = data.nextId || 1;
    } catch (error) {
        allProjects = [];
        ticketId = 1;
    }
}

function projectError(name, exclude) {
    if (name.length < 3 || name.length > 30) {
        return "Project name must contain 3–30 characters.";
    }
    for (var i = 0; i < allProjects.length; i++) {
        var project = allProjects[i];
        if (project !== exclude && project.name.toLowerCase() === name.toLowerCase()) {
            return "A project with this name already exists.";
        }
    }
    return "";
}

function resetFilters() {
    search.value = "";
    filter.value = "all";
}

function selectProject(project) {
    activeProject = project;
    resetFilters();
    render();
}

function renderProjects() {
    list.textContent = "";
    for (var i = 0; i < allProjects.length; i++) {
        var li = document.createElement("li");
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = allProjects[i].name;
        button.setAttribute("data-index", i);
        button.setAttribute("aria-pressed", allProjects[i] === activeProject);
        if (allProjects[i] === activeProject) li.className = "active-project";
        li.appendChild(button);
        list.appendChild(li);
    }
}

function deleteTicket(ticket) {
    if (!activeProject || !confirm("Delete this ticket?")) return;
    var tickets = activeProject.tickets;
    for (var i = 0; i < tickets.length; i++) {
        if (tickets[i] === ticket) {
            tickets.splice(i, 1);
            break;
        }
    }
    save();
    renderTickets();
}

function addAction(actions, label, className, action, id) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.setAttribute("data-action", action);
    button.setAttribute("data-id", id);
    actions.appendChild(button);
}

function createTicketCard(ticket) {
    var card = document.createElement("div");
    card.className = "ticket-card priority-" + ticket.priority;
    if (ticket.completed) card.className = card.className + " completed";

    card.innerHTML = '<div class="ticket-header"><span class="ticket-id"></span>' +
        '<span class="ticket-priority"></span></div><h3 class="ticket-title"></h3>' +
        '<p class="ticket-description"></p><p class="status"></p><div class="ticket-actions"></div>';
    card.querySelector(".ticket-id").textContent = "Ticket #" + ticket.id;
    card.querySelector(".ticket-priority").textContent = ticket.priority;
    card.querySelector(".ticket-title").textContent = ticket.title;
    card.querySelector(".ticket-description").textContent = ticket.description;
    card.querySelector(".status").textContent = ticket.completed ? "Completed" : "Pending";

    var actions = card.querySelector(".ticket-actions");
    var label = ticket.completed ? "Mark pending" : "Mark completed";
    addAction(actions, label, "secondary-btn", "status", ticket.id);
    addAction(actions, "Edit", "secondary-btn", "edit", ticket.id);
    addAction(actions, "Delete", "delete-ticket-btn", "delete", ticket.id);
    return card;
}

function renderTickets() {
    var container = document.querySelector(".tickets");
    var empty = document.querySelector(".empty-state");
    var count = document.querySelector(".ticket-count");
    var summary = document.querySelector("#summary");
    container.textContent = "";
    if (!activeProject) {
        count.textContent = "No active project";
        summary.textContent = "";
        empty.hidden = false;
        empty.textContent = "Create or select a project to view its tickets.";
        return;
    }

    var tickets = activeProject.tickets;
    var query = search.value.trim().toLowerCase();
    var visible = 0;
    var completed = 0;
    for (var i = 0; i < tickets.length; i++) {
        var ticket = tickets[i];
        if (ticket.completed) completed++;
        if (filter.value !== "all" && ticket.priority !== filter.value) continue;
        var titleMatches = ticket.title.toLowerCase().indexOf(query) !== -1;
        var descriptionMatches = ticket.description.toLowerCase().indexOf(query) !== -1;
        if (titleMatches || descriptionMatches) {
            container.appendChild(createTicketCard(ticket));
            visible++;
        }
    }
    count.textContent = "Showing " + visible + " of " + tickets.length + " tickets";
    summary.textContent = completed + " of " + tickets.length + " tickets completed";
    empty.hidden = visible > 0;
    if (visible === 0) {
        if (query !== "") {
            empty.textContent = "No matching tickets found.";
        } else if (tickets.length === 0) {
            empty.textContent = "No tickets in this project. Create your first ticket!";
        } else {
            empty.textContent = "No tickets match this priority.";
        }
    }
}

function render() {
    renderProjects();
    document.querySelector(".active-project-name").textContent =
        activeProject ? activeProject.name : "Select a project";
    var disabled = activeProject === null;
    openButton.disabled = disabled;
    search.disabled = disabled;
    filter.disabled = disabled;
    document.querySelector("#rename").disabled = disabled;
    document.querySelector("#delete-project").disabled = disabled;
    renderTickets();
}

function createProject() {
    var name = projectInput.value.trim();
    var error = projectError(name, null);
    document.querySelector("#project-error").textContent = error;
    if (error) return;

    var project = { name: name, tickets: [] };
    allProjects.push(project);
    projectInput.value = "";
    save();
    selectProject(project);
}

function openModal(ticket) {
    if (!activeProject) return;
    editing = ticket || null;
    form.reset();
    document.querySelector("#ticket-error").textContent = "";
    document.querySelector("#modal-heading").textContent = "Create ticket";
    document.querySelector(".create-ticket").textContent = "Create ticket";
    if (editing) {
        document.querySelector("#modal-heading").textContent = "Edit ticket";
        document.querySelector(".create-ticket").textContent = "Save changes";
        document.querySelector("#title").value = editing.title;
        document.querySelector("#description").value = editing.description;
        form.querySelector('input[name="priority"][value="' + editing.priority + '"]').checked = true;
    }
    modal.classList.remove("close-modal");
    document.querySelector("#title").focus();
}

function closeModal() {
    modal.classList.add("close-modal");
    editing = null;
    form.reset();
    document.querySelector("#ticket-error").textContent = "";
    document.querySelector("#modal-heading").textContent = "Create ticket";
    document.querySelector(".create-ticket").textContent = "Create ticket";
    openButton.focus();
}

function saveTicket(event) {
    event.preventDefault();
    if (!activeProject) return;

    var title = document.querySelector("#title").value.trim();
    var description = document.querySelector("#description").value.trim();
    var options = form.querySelectorAll('input[name="priority"]');
    var priority = "";
    for (var i = 0; i < options.length; i++) {
        if (options[i].checked) priority = options[i].value;
    }

    var error = "";
    if (title.length < 3 || title.length > 60) {
        error = error + "Title must contain 3–60 characters. ";
    }
    if (description.length < 5 || description.length > 300) {
        error = error + "Description must contain 5–300 characters. ";
    }
    if (priority !== "high" && priority !== "medium" && priority !== "low") {
        error = error + "Choose a valid priority.";
    }
    document.querySelector("#ticket-error").textContent = error;
    if (error) return;

    if (editing) {
        editing.title = title;
        editing.description = description;
        editing.priority = priority;
    } else {
        var ticket = {
            id: ticketId,
            title: title,
            description: description,
            priority: priority,
            completed: false
        };
        ticketId++;
        activeProject.tickets.push(ticket);
    }
    save();
    renderTickets();
    closeModal();
}

function renameProject() {
    if (!activeProject) return;
    var value = prompt("Enter a new project name", activeProject.name);
    if (value === null) return;
    var name = value.trim();
    var error = projectError(name, activeProject);
    if (error) {
        alert(error);
        return;
    }
    activeProject.name = name;
    save();
    render();
}

function deleteProject() {
    if (!activeProject) return;
    if (!confirm("Delete this project? All tickets inside it will also be deleted.")) return;
    for (var i = 0; i < allProjects.length; i++) {
        if (allProjects[i] === activeProject) {
            allProjects.splice(i, 1);
            break;
        }
    }
    activeProject = null;
    resetFilters();
    save();
    render();
}

list.addEventListener("click", function (event) {
    var button = event.target;
    if (button.tagName !== "BUTTON") return;
    var index = Number(button.getAttribute("data-index"));
    if (index >= 0 && index < allProjects.length) {
        selectProject(allProjects[index]);
    }
});

document.querySelector(".tickets").addEventListener("click", function (event) {
    var button = event.target;
    if (button.tagName !== "BUTTON" || !activeProject) return;
    var action = button.getAttribute("data-action");
    var id = Number(button.getAttribute("data-id"));
    var tickets = activeProject.tickets;
    for (var i = 0; i < tickets.length; i++) {
        if (tickets[i].id !== id) continue;
        var ticket = tickets[i];
        if (action === "status") {
            ticket.completed = !ticket.completed;
            save();
            renderTickets();
        } else if (action === "edit") {
            openModal(ticket);
        } else if (action === "delete") {
            deleteTicket(ticket);
        }
        break;
    }
});

document.querySelector(".create-project").addEventListener("click", createProject);
projectInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") createProject();
});
openButton.addEventListener("click", function () {
    openModal(null);
});
document.querySelector(".close-modal-btn").addEventListener("click", closeModal);
document.querySelector("#cancel").addEventListener("click", closeModal);
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !modal.classList.contains("close-modal")) closeModal();
});
form.addEventListener("submit", saveTicket);
search.addEventListener("input", renderTickets);
filter.addEventListener("change", renderTickets);
document.querySelector("#rename").addEventListener("click", renameProject);
document.querySelector("#delete-project").addEventListener("click", deleteProject);

restore();
render();
