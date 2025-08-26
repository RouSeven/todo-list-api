const express = require('express');
const { authenticateToken } = require('../auth');
const router = express.Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// GET /tasks - Obtener todas las tareas del usuario
router.get('/', async (req, res) => {
  try {
    const db = require('../database');
    const [results] = await db.promise().execute(
      "SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /tasks/:id - Obtener una tarea por ID
router.get('/:id', async (req, res) => {
  try {
    const db = require('../database');
    const [results] = await db.promise().execute(
      "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    
    if (!results || results.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(results[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /tasks - Crear una nueva tarea
router.post('/', async (req, res) => {
  try {
    const { title, description, due_date } = req.body;
    const db = require('../database');
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    const [result] = await db.promise().execute(
      "INSERT INTO tasks (user_id, title, description, due_date) VALUES (?, ?, ?, ?)",
      [req.user.id, title, description, due_date]
    );
    
    res.status(201).json({ id: result.insertId, title, description, due_date });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /tasks/:id - Actualizar una tarea existente
router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { title, description, due_date, completed } = req.body;
    const db = require('../database');
    
    // Primero obtener la tarea existente
    const [existingTasks] = await db.promise().execute(
      "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    
    if (!existingTasks || existingTasks.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    const existingTask = existingTasks[0];
    const updatedTask = {
      title: title || existingTask.title,
      description: description || existingTask.description,
      due_date: due_date || existingTask.due_date,
      completed: completed !== undefined ? completed : existingTask.completed
    };
    
    await db.promise().execute(
      "UPDATE tasks SET title = ?, description = ?, due_date = ?, completed = ? WHERE id = ? AND user_id = ?",
      [updatedTask.title, updatedTask.description, updatedTask.due_date, updatedTask.completed, id, req.user.id]
    );
    
    res.json({ id, ...updatedTask });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /tasks/:id - Eliminar una tarea
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const db = require('../database');
    
    // Verificar si la tarea existe
    const [existingTasks] = await db.promise().execute(
      "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    
    if (!existingTasks || existingTasks.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    await db.promise().execute(
      "DELETE FROM tasks WHERE id = ? AND user_id = ?",
      [id, req.user.id]
    );
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;