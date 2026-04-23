import './style.css';
import { isAuthenticated, login, logout, getCurrentUser } from './utils/auth.js';

// DOM Elements
const landingContainer = document.getElementById('landing-container');
const authModal = document.getElementById('auth-modal');
const appContainer = document.getElementById('app-container');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');

// Landing Page Handlers
document.getElementById('open-signin-btn').addEventListener('click', () => {
  authModal.classList.remove('hidden');
});
document.getElementById('get-started-btn').addEventListener('click', () => {
  authModal.classList.remove('hidden');
});
document.querySelector('.close-auth-btn').addEventListener('click', () => {
  authModal.classList.add('hidden');
});

// App Logic Flow
function checkAuthAndRender() {
  if (isAuthenticated()) {
    landingContainer.classList.add('hidden');
    authModal.classList.add('hidden');
    appContainer.classList.remove('hidden');
    initApp();
  } else {
    landingContainer.classList.remove('hidden');
    appContainer.classList.add('hidden');
  }
}

// Login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  if (username.trim()) {
    await login(username);
    checkAuthAndRender();
  }
});

// Logout
logoutBtn.addEventListener('click', () => {
  logout();
  checkAuthAndRender();
});

// App Initialization
function initApp() {
  const user = getCurrentUser();
  if (!user) return;
  document.getElementById('current-user-name').textContent = user;
  document.getElementById('current-user-avatar').textContent = user.charAt(0).toUpperCase();

  fetchInitialData();
}

// State
let projects = [];
let currentProjectId = null;
let tasks = [];
let team = [];

async function fetchInitialData() {
  try {
    const res = await fetch('/api/data');
    const data = await res.json();
    projects = data.projects || [];
    tasks = data.tasks || [];
    team = data.team || [];
    
    if (projects.length > 0) {
      currentProjectId = projects[0]._id;
    }
    
    renderProjects();
    renderTeam();
  } catch(err) {
    console.error('Error fetching data:', err);
  }
}

// Modals
const projectModal = document.getElementById('add-project-modal');
document.getElementById('add-project-btn').addEventListener('click', () => {
  projectModal.classList.remove('hidden');
});
document.getElementById('close-modal-btn').addEventListener('click', () => {
  projectModal.classList.add('hidden');
});
document.getElementById('new-project-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('new-project-title').value;
  const deadline = document.getElementById('new-project-deadline').value;
  
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, deadline, status: 'In Progress' })
  });
  const newProject = await res.json();
  projects.push(newProject);
  
  if (!currentProjectId) currentProjectId = newProject._id;
  
  projectModal.classList.add('hidden');
  renderProjects();
});

// Add Member Logic
const memberModal = document.getElementById('add-member-modal');
document.getElementById('add-team-btn').addEventListener('click', () => {
  memberModal.classList.remove('hidden');
});
document.getElementById('close-member-modal-btn').addEventListener('click', () => {
  memberModal.classList.add('hidden');
});
document.getElementById('add-member-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('new-member-name').value;
  const status = document.getElementById('new-member-status').value;
  
  const res = await fetch('/api/team', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, status })
  });
  const newMember = await res.json();
  team.push(newMember);
  
  memberModal.classList.add('hidden');
  renderTeam();
  document.getElementById('add-member-form').reset();
});

// Renders
function renderProjects() {
  const list = document.getElementById('project-list');
  list.innerHTML = '';
  projects.forEach(p => {
    const li = document.createElement('li');
    if (p._id === currentProjectId) li.classList.add('active');
    
    li.innerHTML = `
      <span>${p.title}</span>
      <button class="delete-btn" data-id="${p._id}">×</button>
    `;
    
    li.addEventListener('click', (e) => {
      if(e.target.classList.contains('delete-btn')) {
        projects = projects.filter(proj => proj._id !== p._id);
        if(currentProjectId === p._id && projects.length > 0) currentProjectId = projects[0]._id;
        renderProjects();
      } else {
        currentProjectId = p._id;
        renderProjects();
        updateMainBoard(p);
      }
    });
    list.appendChild(li);
    if(p._id === currentProjectId) updateMainBoard(p);
  });
}

function updateMainBoard(project) {
  document.getElementById('current-project-title').textContent = project.title;
  const deadlineEl = document.getElementById('current-project-deadline');
  deadlineEl.textContent = `Deadline: ${project.deadline}`;
  
  const now = new Date();
  const dl = new Date(project.deadline);
  const diffDays = (dl - now) / (1000 * 60 * 60 * 24);
  
  deadlineEl.className = 'badge';
  if (diffDays < 3) deadlineEl.classList.add('deadline-danger');
  else if (diffDays < 7) deadlineEl.classList.add('deadline-warning');
  
  renderTasks();
}

function renderTeam() {
  const list = document.getElementById('team-list');
  list.innerHTML = '';
  team.forEach(t => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div class="avatar">${t.name.charAt(0)}
        <div class="status-indicator status-${t.status}"></div>
      </div>
      <span>${t.name}</span>
    `;
    list.appendChild(li);
  });
}

function renderTasks() {
  const list = document.getElementById('task-list');
  list.innerHTML = '';
  
  const projectTasks = tasks.filter(t => t.projectId === currentProjectId);
  
  projectTasks.forEach(t => {
    const li = document.createElement('li');
    li.className = `task-item ${t.completed ? 'completed' : ''}`;
    li.innerHTML = `
      <input type="checkbox" ${t.completed ? 'checked' : ''} data-id="${t._id}" />
      <span>${t.text}</span>
    `;
    li.querySelector('input').addEventListener('change', async (e) => {
      t.completed = e.target.checked;
      renderTasks();
      
      try {
        await fetch(`/api/tasks/${t._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: t.completed })
        });
      } catch (err) {
        console.error("Failed to update task", err);
      }
    });
    list.appendChild(li);
  });
}

// Add Tasks
document.getElementById('add-task-btn').addEventListener('click', async () => {
  if (!currentProjectId) {
    alert('Please select or create a project first.');
    return;
  }
  const text = prompt('Task description:');
  if (text) {
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: currentProjectId, text, completed: false })
    });
    const newTask = await res.json();
    tasks.push(newTask);
    renderTasks();
  }
});

// File Sharing (Mock drag list)
const fileInput = document.getElementById('file-input');
const uploadBtn = document.getElementById('upload-btn');
const dropZone = document.getElementById('drop-zone');

uploadBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', (e) => {
  if(e.target.files.length) {
    addFileMock(e.target.files[0].name);
  }
});

function addFileMock(filename) {
  const list = document.getElementById('file-list');
  const li = document.createElement('li');
  li.className = 'file-item';
  li.innerHTML = `<span class="file-icon">📄</span> ${filename}`;
  list.appendChild(li);
}

// AI Typing Mock
const editor = document.getElementById('document-editor');
const typingIndicator = document.getElementById('ai-typing');
const askAIBtn = document.querySelector('.editor-actions .btn-secondary');

let aiTimeout;
editor.addEventListener('input', () => {
  if (Math.random() > 0.8) {
    typingIndicator.classList.remove('hidden');
    clearTimeout(aiTimeout);
    aiTimeout = setTimeout(() => {
      typingIndicator.classList.add('hidden');
    }, 2000);
  }
});

askAIBtn.addEventListener('click', () => {
  editor.value += '\n\n✨ AI Suggestion: Based on your recent notes, you should consider implementing a WebSocket layer for the real-time syncing module to reduce latency.';
  editor.scrollTop = editor.scrollHeight;
});

// Activity Feed Logic
const activityList = document.getElementById('activity-list');
const chatInput = document.getElementById('chat-input');
const sendChatBtn = document.getElementById('send-chat-btn');

function appendActivity(name, text) {
  const li = document.createElement('li');
  li.className = 'activity-msg';
  li.innerHTML = `<strong>${name}</strong>${text}`;
  activityList.appendChild(li);
  activityList.scrollTop = activityList.scrollHeight;
}

sendChatBtn.addEventListener('click', () => {
  const text = chatInput.value.trim();
  if (text) {
    appendActivity(getCurrentUser() || 'You', text);
    chatInput.value = '';
    
    // AI responds
    setTimeout(() => {
      appendActivity('Sarah (AI Bot)', 'I have noted your message. Let me know if you need any document generation!');
    }, 1500);
  }
});

// Init
checkAuthAndRender();

// Progress Report Modal Logic
const progressModal = document.getElementById('progress-modal');
document.getElementById('view-progress-btn').addEventListener('click', () => {
  const p = projects.find(proj => proj._id === currentProjectId);
  if (!p) return;
  
  document.getElementById('progress-project-title').textContent = `${p.title} - Progress`;
  document.getElementById('progress-deadline').textContent = `Deadline: ${p.deadline}`;
  
  const now = new Date();
  const dl = new Date(p.deadline);
  const diffDays = Math.ceil((dl - now) / (1000 * 60 * 60 * 24));
  document.getElementById('progress-days-left').textContent = `${diffDays >= 0 ? diffDays : 0} days left`;
  
  const projectTasks = tasks.filter(t => t.projectId === currentProjectId);
  const total = projectTasks.length;
  const completed = projectTasks.filter(t => t.completed).length;
  
  document.getElementById('progress-task-count').textContent = `${completed} / ${total}`;
  
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  document.getElementById('progress-bar-fill').style.width = `${pct}%`;
  document.getElementById('progress-percentage').textContent = `${pct}%`;
  
  // Fake AI Insight
  const insights = [
    "You are on track to meet your deadline! Keep prioritizing the core implementation.",
    "The development seems slumping. AI recommends tackling the uncompleted tasks early today.",
    "Great work closing those tasks! The AI recognizes a 15% efficiency boost."
  ];
  document.getElementById('progress-ai-insight').textContent = pct === 100 ? "Amazing job! All tasks are completed. Project is ready for launch." : insights[diffDays % 3];
  
  progressModal.classList.remove('hidden');
});

document.getElementById('close-progress-btn').addEventListener('click', () => {
  progressModal.classList.add('hidden');
});
