let allProjects = []
let activeProject = null;
let ticketId = 1;
let editingId=null;

// create
function createProject(name) {
    let newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    return newProject;
}

// validate input
function validateInput(input, currentProject) {
    // TODO: Validate empty inputs, spaces and length.
    let name=input.trim();
    if (name==="") {
      return "Project name cannot be empty.";
    }
    if(name.length<3 || name.length >30) {
      return "Name must be 3-30 characters.";
    }


    let duplicate = allProjects.some(
      (project) => project !== currentProject &&
        project.name.toLowerCase() === name.toLowerCase()
    );

    if(duplicate){
      return "This project already exists.";
    }
    return "";
      
    
}

// dom
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let createProjectBtn = document.querySelector(".create-project");
let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let emptyState = document.querySelector(".empty-state");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let createTicketBtn = document.querySelector(".create-ticket");
let searchInput = document.querySelector(".search");

searchInput.addEventListener("input", () => {
    renderTickets();
});

let priorityFilter = document.querySelector(".filter");

priorityFilter.addEventListener("change", () => {
    renderTickets();
});


let renameBtn = document.querySelector(".rename-project");

renameBtn.addEventListener("click", () => {
    let input = prompt("New project name:", activeProject.name);
    if (input === null) return; // user clicked Cancel

    let error = validateInput(input, activeProject);
    if (error !== "") {
        alert(error);
        return;
    }

    activeProject.name = input.trim();
    saveData();
    activeProjectName.innerText = activeProject.name;
    document.querySelector(".projects li.active-project button").innerText =
        activeProject.name;
});


let deleteProjectBtn = document.querySelector(".delete-project");

deleteProjectBtn.addEventListener("click", () => {
    let ok = confirm("Delete this project and all its tickets?");
    if (!ok) return;

    allProjects = allProjects.filter((p) => p !== activeProject);
    saveData();
    document.querySelector(".projects li.active-project").remove();
    activeProject = null;

   
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    ticketList.innerHTML = "";
    document.querySelector(".completion-summary").innerText = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;

    searchInput.value = "";
    priorityFilter.value = "all";
    searchInput.disabled = true;
    priorityFilter.disabled = true;
    openModalBtn.disabled = true;
    renameBtn.disabled = true;
    deleteProjectBtn.disabled = true;
});


function saveData() {
    localStorage.setItem("taskData", JSON.stringify({ allProjects, ticketId }));
}

function loadData() {
    let data = JSON.parse(localStorage.getItem("taskData"));
    if (data === null) return; // first visit

    allProjects = data.allProjects;
    ticketId = data.ticketId;

    allProjects.forEach((project) => {
        renderProjects(project.name, project);
    });
}


// create a project node
function createProjectNode(name) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

// render projects
function renderProjects(name, project) {
    let projectNode = createProjectNode(name);
    projectList.appendChild(projectNode);

    projectNode.addEventListener("click", () => {
        selectProject(project, projectNode);
    });
}

createProjectBtn.addEventListener("click", () => {
    let projectName = projectNameInput.value.trim();
    let errorText=document.querySelector(".project-error");

    errorText.innerText=validateInput(projectName);

    if(errorText.innerText !== "") {
      return;
    }
    

    let newProject = createProject(projectName);
    saveData();
    console.log(allProjects);
    renderProjects(projectName, newProject);
    projectNameInput.value = "";
});

// select the active project
function selectProject(project, projectNode) {
    activeProject = project;
    activeProjectName.innerText = activeProject.name;
    openModalBtn.disabled = false;

    let allProjectNodes = document.querySelectorAll(".projects li");
    allProjectNodes.forEach((node) => {
        node.classList.remove("active-project");
        node.querySelector("button").setAttribute("aria-pressed", "false");
    });

    projectNode.classList.add("active-project");
    projectNode.querySelector("button").setAttribute("aria-pressed", "true");
    searchInput.disabled=false;
    searchInput.value="";

    priorityFilter.disabled = false;
    priorityFilter.value = "all"; 
    renameBtn.disabled = false;
    deleteProjectBtn.disabled = false;
    renderTickets();
}

// open and close modal
function openModal() {
    if (activeProject === null) return;
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    ticketInfo.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    ticketInfo.reset();
    openModalBtn.focus();
    document.querySelector(".ticket-error").innerText = "";
    editingId = null;
    document.querySelector("#modal-heading").innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
}

openModalBtn.addEventListener("click", () => {
    openModal();
});

closeModalBtn.addEventListener("click", () => {
    closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && createTicketModalFlag) {
        closeModal();
    }
});

// create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        completed: false
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
}


function validateTicket(data) {
  if(activeProject === null) {
    return "Select a project first.";
  }
    if(data.title.length <3 || data.title.length > 60) {
      return "title must be 3-60 characters.";
    }

    if (data.description.length <5 || data.description.length >300) {
      return "Description must be 5-300 characters.";
    }
    if(!["high", "medium", "low"].includes(data.priority)) {
      return "Choose a priority.";
    }
    return "";

  
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    const ticketData =Object.fromEntries(new FormData(ticketInfo));
    ticketData.title = ticketData.title.trim();
    ticketData.description=ticketData.description.trim();

    let errorText = document.querySelector(".ticket-error");
    errorText.innerText = validateTicket(ticketData);
    if (errorText.innerText !== "") return;
    

    if (editingId === null) {
        createTicket(ticketData);
    } else {
        let ticket = activeProject.tickites.find((t) => t.id === editingId);
        ticket.title = ticketData.title;
        ticket.description = ticketData.description;
        ticket.priority = ticketData.priority;
    }

    saveData();
    
    renderTickets();
    closeModal();
});

// create a ticket node
function createTicketNode(ticket) {
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);

    // Only static HTML here. Add user input using innerText.
    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    if (ticket.completed) ticketNode.classList.add("completed");

    let label = document.createElement("label");
    let checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = ticket.completed === true;
    label.append(checkbox, ticket.completed ? " Completed" : " Pending");
    ticketNode.querySelector(".ticket-actions").prepend(label);

    checkbox.addEventListener("change", () => {
        ticket.completed = checkbox.checked;
        saveData();
        renderTickets();
    });
    let editTicketBtn = ticketNode.querySelector(".edit-ticket-btn");
    let deleteTicketBtn = ticketNode.querySelector(".delete-ticket-btn");

    editTicketBtn.addEventListener("click", () => {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

// render tickets of the active project only
function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;
    let query = searchInput.value.trim().toLowerCase();
    let priority = priorityFilter.value;

    let visible = activeProject.tickites.filter((ticket) => {
        let matchesSearch =
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);
        let matchesPriority = priority === "all" || ticket.priority === priority;
        return matchesSearch && matchesPriority;
    });

    let total = activeProject.tickites.length;
    ticketCount.innerText = `Showing ${visible.length} of ${total} tickets`;
    let done = activeProject.tickites.filter((t) => t.completed).length;
    document.querySelector(".completion-summary").innerText =
        `${done} of ${total} tickets completed`;

    if (total === 0) {
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
    } else if (query !== "") {
        emptyState.innerText = "No matching tickets found";
    } else {
        emptyState.innerText = "No tickets match the selected priority.";
    }
    emptyState.hidden = visible.length !== 0;

    visible.forEach((ticket) => {
        ticketList.appendChild(createTicketNode(ticket));
    });
    

    
}

function editTicket(id) {
    // TODO: Find the ticket in activeProject.tickites using its id.
    // TODO: Open the modal and prefill title, description and priority.
    // TODO: Update the existing object instead of creating a new ticket.
    // TODO: Render tickets again.
    let ticket=activeProject.tickites.find((t) => t.id === id);

    editingId= id;
    document.querySelector("#modal-heading").innerText ="Edit ticket";
    createTicketBtn.innerText="Save changes";

    ticketInfo.elements.title.value = ticket.title;
    ticketInfo.elements.description.value = ticket.description;
    ticketInfo.elements.priority.value = ticket.priority;

    openModal();
}
    

function deleteTicket(id) {
    // TODO: Remove the ticket with the given id from activeProject.tickites.
    // TODO: Render tickets again.
    let ok=confirm("Delete this ticket");
    if(!ok) {
      return;
    }
    activeProject.tickites=activeProject.tickites.filter(
      (ticket) => ticket.id !== id
    );
    saveData();
    renderTickets();
}
loadData();