const mysql = require('mysql2');

// Configuración de la conexión a MySQL sin contraseña
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // Cadena vacía para sin contraseña
  database: 'todo_db',
  insecureAuth: true // Permite conexión con autenticación antigua
});

// Conectar a la base de datos
connection.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL database:', err);
    
    // Intentar crear la base de datos si no existe
    if (err.code === 'ER_BAD_DB_ERROR') {
      console.log('La base de datos no existe. Intentando crearla...');
      createDatabase();
      return;
    }
    
    return;
  }
  console.log('Connected to MySQL database');
  
  // Verificar si las tablas existen, si no, crearlas
  checkAndCreateTables();
});

// Función para crear la base de datos si no existe
function createDatabase() {
  const tempConnection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    insecureAuth: true
  });
  
  tempConnection.connect((err) => {
    if (err) {
      console.error('Error connecting to MySQL server:', err);
      return;
    }
    
    tempConnection.query('CREATE DATABASE IF NOT EXISTS todo_db', (err) => {
      if (err) {
        console.error('Error creating database:', err);
        return;
      }
      
      console.log('Database todo_db created successfully');
      tempConnection.end();
      
      // Reconectar a la base de datos recién creada
      connection.changeUser({ database: 'todo_db' }, (err) => {
        if (err) {
          console.error('Error switching to database:', err);
          return;
        }
        console.log('Switched to todo_db database');
        checkAndCreateTables();
      });
    });
  });
}

// Función para verificar y crear tablas si no existen
function checkAndCreateTables() {
  // Crear tabla de usuarios si no existe
  connection.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      email VARCHAR(100) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB
  `, (err) => {
    if (err) {
      console.error('Error creating users table:', err);
      return;
    }
    console.log('Users table ready');
  });
  
  // Crear tabla de tareas si no existe
  connection.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(100) NOT NULL,
      description TEXT,
      due_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed TINYINT(1) DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB
  `, (err) => {
    if (err) {
      console.error('Error creating tasks table:', err);
      // Intentar crear sin foreign key primero
      createTasksTableWithoutFK();
      return;
    }
    console.log('Tasks table ready');
  });
  
  // Verificar si existe el usuario por defecto
  connection.execute('SELECT COUNT(*) as count FROM users WHERE username = "user"', (err, results) => {
    if (err) {
      console.error('Error checking default user:', err);
      return;
    }
    
    if (results[0].count === 0) {
      // Insertar usuario por defecto (contraseña: "password" encriptada)
      connection.execute(
        'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
        ['user', 'user@example.com', '$2a$10$rOzZRf4oVtmses6kFZcMc.F/hjOc6p.7q1aNDGe/J5vZkrZ6UcDdW'],
        (err) => {
          if (err) {
            console.error('Error creating default user:', err);
            return;
          }
          console.log('Default user created: user/password');
        }
      );
    }
  });
}

// Función alternativa para crear tabla tasks sin foreign key
function createTasksTableWithoutFK() {
  connection.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(100) NOT NULL,
      description TEXT,
      due_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB
  `, (err) => {
    if (err) {
      console.error('Error creating tasks table without FK:', err);
      return;
    }
    console.log('Tasks table ready (without foreign key)');
  });
}

// Promisificar las consultas para usar async/await - FORMATO CORREGIDO
connection.promise = () => {
  return {
    execute: (sql, params) => {
      return new Promise((resolve, reject) => {
        connection.execute(sql, params, (err, results, fields) => {
          if (err) reject(err);
          else resolve([results, fields]);
        });
      });
    },
    query: (sql, params) => {
      return new Promise((resolve, reject) => {
        connection.query(sql, params, (err, results, fields) => {
          if (err) reject(err);
          else resolve([results, fields]);
        });
      });
    }
  };
};

module.exports = connection;