const API_BASE = '/api';
const username = 'user';
const password = 'password';
const basicAuth = btoa(`${username}:${password}`);

// Función para hacer peticiones autenticadas
async function fetchWithAuth(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Basic ${basicAuth}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (response.status === 401) {
    alert('No autorizado. Por favor, inicie sesión again.');
    window.location.href = '/';
    return;
  }
  
  return response;
}

// Cargar tareas desde la API
async function loadTasks() {
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks`);
    const tasks = await response.json();
    renderTasks(tasks);
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

// Renderizar tareas en el DOM
function renderTasks(tasks) {
  const tasksContainer = document.querySelector('.list-group');
  tasksContainer.innerHTML = '';
  
  tasks.forEach(task => {
    const taskElement = document.createElement('div');
    taskElement.className = 'list-group-item';
    taskElement.innerHTML = `
      <div class="d-flex w-100 justify-content-between">
        <h6 class="mb-1">${task.title}</h6>
        <small class="text-muted">Expira: ${task.expires_at}</small>
      </div>
      <small class="text-muted">Creado: ${task.created_at}</small>
      <p class="collapse mt-2" id="desc${task.id}">
        ${task.description || 'Sin descripción'}
      </p>
      <a class="text-decoration-none small" data-bs-toggle="collapse" href="#desc${task.id}">
        Ver descripción
      </a>
      <div class="mt-2">
        <button class="btn btn-sm btn-outline-success me-1" onclick="completeTask(${task.id})">
          ✔️ Completar
        </button>
        <button class="btn btn-sm btn-outline-warning me-1" onclick="postponeTask(${task.id})">
          ⏸️ Posponer
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteTask(${task.id})">
          🗑️ Eliminar
        </button>
      </div>
    `;
    tasksContainer.appendChild(taskElement);
  });
}

// Crear una nueva tarea
async function createTask(taskData) {
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks`, {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
    
    if (response.ok) {
      loadTasks(); // Recargar la lista de tareas
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error creating task:', error);
    return false;
  }
}

// Completar una tarea
async function completeTask(id) {
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: true })
    });
    
    if (response.ok) {
      loadTasks();
    }
  } catch (error) {
    console.error('Error completing task:', error);
  }
}

// Eliminar una tarea
async function deleteTask(id) {
  if (!confirm('¿Estás seguro de que quieres eliminar esta tarea?')) return;
  
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      loadTasks();
    }
  } catch (error) {
    console.error('Error deleting task:', error);
  }
}

// Posponer una tarea (ejemplo: añadir un día)
async function postponeTask(id) {
  try {
    // Primero obtener la tarea actual
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`);
    const task = await response.json();
    
    // Calcular nueva fecha (añadir un día)
    const currentDate = new Date(task.expires_at);
    currentDate.setDate(currentDate.getDate() + 1);
    const newDate = currentDate.toISOString().split('T')[0];
    
    // Actualizar la tarea
    const updateResponse = await fetchWithAuth(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ expires_at: newDate })
    });
    
    if (updateResponse.ok) {
      loadTasks();
    }
  } catch (error) {
    console.error('Error postponing task:', error);
  }
}

// Inicializar cuando se cargue la página de tareas
if (document.querySelector('.list-group')) {
  document.addEventListener('DOMContentLoaded', function() {
    loadTasks();
    
    // Manejar el formulario de nueva tarea
    const taskForm = document.querySelector('#modalNuevaTarea form');
    if (taskForm) {
      taskForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const title = this.querySelector('input[type="text"]').value;
        const description = this.querySelector('textarea').value;
        const expires_at = this.querySelector('input[type="date"]').value;
        
        const success = await createTask({ title, description, expires_at });
        
        if (success) {
          // Cerrar el modal y resetear el formulario
          bootstrap.Modal.getInstance(document.getElementById('modalNuevaTarea')).hide();
          this.reset();
        } else {
          alert('Error al crear la tarea');
        }
      });
    }
  });
}