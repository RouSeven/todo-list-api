const API_BASE = 'http://localhost:3000/api';

// Función para obtener el token
function getAuthToken() {
  return localStorage.getItem('token');
}

// Función para hacer peticiones autenticadas
async function fetchWithAuth(url, options = {}) {
  const token = getAuthToken();
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (response.status === 401) {
    // Token inválido o expirado
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
    return;
  }
  
  return response;
}

// Verificar autenticación al cargar la página
function checkAuth() {
  const token = getAuthToken();
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    window.location.href = '/';
    return;
  }
  
  // Mostrar el nombre de usuario
  const userData = JSON.parse(user);
  document.getElementById('userWelcome').textContent = userData.username;
}

// Cargar tareas desde la API
async function loadTasks() {
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks`);
    
    if (!response) return;
    
    const tasks = await response.json();
    renderTasks(tasks);
  } catch (error) {
    console.error('Error loading tasks:', error);
    showMessage('Error al cargar las tareas', 'danger');
  }
}

// Renderizar tareas en el DOM
function renderTasks(tasks) {
  const tasksContainer = document.getElementById('tasksContainer');
  tasksContainer.innerHTML = '';
  
  if (tasks.length === 0) {
    tasksContainer.innerHTML = `
      <div class="text-center py-4">
        <p class="text-muted">No hay tareas. ¡Crea una nueva!</p>
      </div>
    `;
    return;
  }
  
  tasks.forEach(task => {
    const taskElement = document.createElement('div');
    taskElement.className = `list-group-item ${task.completed ? 'completed' : ''}`;
    taskElement.innerHTML = `
      <div class="d-flex w-100 justify-content-between">
        <h6 class="mb-1">${task.title}</h6>
        <small class="text-muted">Expira: ${task.due_date || 'Sin fecha'}</small>
      </div>
      <small class="text-muted">Creado: ${formatDate(task.created_at)}</small>
      ${task.description ? `
        <p class="collapse mt-2" id="desc${task.id}">
          ${task.description}
        </p>
        <a class="text-decoration-none small" data-bs-toggle="collapse" href="#desc${task.id}">
          Ver descripción
        </a>
      ` : ''}
      <div class="mt-2">
        <button class="btn btn-sm ${task.completed ? 'btn-success' : 'btn-outline-success'} me-1" onclick="toggleTask(${task.id}, ${task.completed})">
          ${task.completed ? '✓ Completada' : '✔️ Completar'}
        </button>
        <button class="btn btn-sm btn-outline-warning me-1" onclick="editTask(${task.id})">
          ✏️ Editar
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteTask(${task.id})">
          🗑️ Eliminar
        </button>
      </div>
    `;
    tasksContainer.appendChild(taskElement);
  });
}

// Formatear fecha
function formatDate(dateString) {
  if (!dateString) return 'Fecha no disponible';
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES');
}

// Crear una nueva tarea
async function createNewTask() {
  const title = document.getElementById('taskTitle').value;
  const description = document.getElementById('taskDescription').value;
  const due_date = document.getElementById('taskDueDate').value;
  
  if (!title) {
    showMessage('El título es obligatorio', 'warning');
    return;
  }
  
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title, description, due_date })
    });
    
    if (response && response.ok) {
      // Cerrar el modal y resetear el formulario
      const modal = bootstrap.Modal.getInstance(document.getElementById('modalNuevaTarea'));
      modal.hide();
      document.getElementById('newTaskForm').reset();
      
      // Recargar las tareas
      loadTasks();
      showMessage('Tarea creada correctamente', 'success');
    } else {
      showMessage('Error al crear la tarea', 'danger');
    }
  } catch (error) {
    console.error('Error creating task:', error);
    showMessage('Error al crear la tarea', 'danger');
  }
}

// Alternar estado de completado
async function toggleTask(id, currentStatus) {
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: currentStatus ? 0 : 1 })
    });
    
    if (response && response.ok) {
      loadTasks();
      showMessage(`Tarea ${currentStatus ? 'reactivada' : 'completada'}`, 'success');
    }
  } catch (error) {
    console.error('Error toggling task:', error);
    showMessage('Error al actualizar la tarea', 'danger');
  }
}

// Editar tarea - Cargar datos en el modal
async function editTask(id) {
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`);
    
    if (!response) return;
    
    const task = await response.json();
    
    // Llenar el formulario modal con los datos de la tarea
    document.getElementById('taskId').value = task.id;
    document.getElementById('editTaskTitle').value = task.title;
    document.getElementById('editTaskDescription').value = task.description || '';
    document.getElementById('editTaskDueDate').value = task.due_date || '';
    document.getElementById('editTaskCompleted').checked = task.completed;
    
    // Mostrar el modal
    const modal = new bootstrap.Modal(document.getElementById('editTaskModal'));
    modal.show();
  } catch (error) {
    console.error('Error loading task for edit:', error);
    showMessage('Error al cargar la tarea', 'danger');
  }
}

// Actualizar tarea
async function updateTask() {
  const id = document.getElementById('taskId').value;
  const title = document.getElementById('editTaskTitle').value;
  const description = document.getElementById('editTaskDescription').value;
  const due_date = document.getElementById('editTaskDueDate').value;
  const completed = document.getElementById('editTaskCompleted').checked ? 1 : 0;
  
  if (!title) {
    showMessage('El título es obligatorio', 'warning');
    return;
  }
  
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, description, due_date, completed })
    });
    
    if (response && response.ok) {
      // Cerrar el modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('editTaskModal'));
      modal.hide();
      
      // Recargar las tareas
      loadTasks();
      showMessage('Tarea actualizada correctamente', 'success');
    } else {
      showMessage('Error al actualizar la tarea', 'danger');
    }
  } catch (error) {
    console.error('Error updating task:', error);
    showMessage('Error al actualizar la tarea', 'danger');
  }
}

// Eliminar una tarea
async function deleteTask(id) {
  if (!confirm('¿Estás seguro de que quieres eliminar esta tarea?')) return;
  
  try {
    const response = await fetchWithAuth(`${API_BASE}/tasks/${id}`, {
      method: 'DELETE'
    });
    
    if (response && response.ok) {
      loadTasks();
      showMessage('Tarea eliminada correctamente', 'success');
    }
  } catch (error) {
    console.error('Error deleting task:', error);
    showMessage('Error al eliminar la tarea', 'danger');
  }
}

// Mostrar mensajes de estado
function showMessage(text, type) {
  // Crear elemento de mensaje
  const messageEl = document.createElement('div');
  messageEl.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
  messageEl.style.top = '20px';
  messageEl.style.right = '20px';
  messageEl.style.zIndex = '1050';
  messageEl.style.minWidth = '300px';
  messageEl.innerHTML = `
    ${text}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  
  // Agregar al cuerpo del documento
  document.body.appendChild(messageEl);
  
  // Auto-eliminar después de 5 segundos
  setTimeout(() => {
    if (messageEl.parentNode) {
      messageEl.remove();
    }
  }, 5000);
}

// Cerrar sesión
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/';
}

// Inicializar cuando se cargue la página
document.addEventListener('DOMContentLoaded', function() {
  checkAuth();
  loadTasks();
  
  // Manejar el formulario de nueva tarea
  document.getElementById('newTaskForm').addEventListener('submit', function(e) {
    e.preventDefault();
    createNewTask();
  });
  
  // Manejar el formulario de edición de tarea
  document.getElementById('editTaskForm').addEventListener('submit', function(e) {
    e.preventDefault();
    updateTask();
  });
});