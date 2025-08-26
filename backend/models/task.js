const db = require('../database');

class Task {
  static async getAll(userId) {
    const [rows] = await db.promise().execute(
      "SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );
    return rows;
  }

  static async getById(id, userId) {
    const [rows] = await db.promise().execute(
      "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
      [id, userId]
    );
    return rows[0];
  }

  static async create(task, userId) {
    const { title, description, due_date } = task;
    const [result] = await db.promise().execute(
      "INSERT INTO tasks (user_id, title, description, due_date) VALUES (?, ?, ?, ?)",
      [userId, title, description, due_date]
    );
    return { id: result.insertId, ...task };
  }

  static async update(id, task, userId) {
    const { title, description, due_date, completed } = task;
    await db.promise().execute(
      "UPDATE tasks SET title = ?, description = ?, due_date = ?, completed = ? WHERE id = ? AND user_id = ?",
      [title, description, due_date, completed, id, userId]
    );
  }

  static async delete(id, userId) {
    await db.promise().execute(
      "DELETE FROM tasks WHERE id = ? AND user_id = ?",
      [id, userId]
    );
  }
}

module.exports = Task;