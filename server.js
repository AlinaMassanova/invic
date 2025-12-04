const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Подключение к базе данных PostgreSQL
// Обратите внимание на настройки подключения
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:375032@localhost:5432/invictus_db',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Middleware (Посредники)
app.use(express.json()); // Позволяет читать JSON из запросов
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public')); // Открывает доступ к папке public

// Настройка сессий (для хранения входа пользователя)
app.use(session({
  secret: process.env.SESSION_SECRET || 'invictus-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// Инициализация Таблицы Пользователей в БД
pool.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    discount_percentage INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).catch(err => console.error('Ошибка БД:', err));

// --- API: Регистрация ---
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Хэшируем пароль (шифруем)
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Сохраняем в базу
    const result = await pool.query(
      'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email, discount_percentage',
      [username, email, hashedPassword]
    );
    
    // Сразу входим в систему
    req.session.userId = result.rows[0].id;
    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Ошибка регистрации (возможно имя занято)' });
  }
});

// --- API: Вход ---
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Ищем пользователя
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Пользователь не найден' });
    }
    
    const user = result.rows[0];
    
    // Проверяем пароль
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Неверный пароль' });
    }
    
    // Сохраняем ID в сессию
    req.session.userId = user.id;
    
    res.json({ 
      success: true, 
      user: { 
        id: user.id, 
        username: user.username, 
        email: user.email, 
        discount_percentage: user.discount_percentage 
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- API: Выход ---
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// --- API: Получить текущего пользователя ---
app.get('/api/user', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, message: 'Не авторизован' });
  }
  try {
    const result = await pool.query(
      'SELECT id, username, email, discount_percentage FROM users WHERE id = $1',
      [req.session.userId]
    );
    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- API: Обновить скидку (после игры) ---
app.post('/api/update-discount', async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, message: 'Нужна авторизация' });
  }
  try {
    const { points } = req.body; // Сколько % добавить
    
    // Получаем текущую скидку
    const result = await pool.query('SELECT discount_percentage FROM users WHERE id = $1', [req.session.userId]);
    const currentDiscount = result.rows[0].discount_percentage;
    
    // Максимум 50%
    const newDiscount = Math.min(currentDiscount + points, 50);
    
    // Обновляем БД
    await pool.query('UPDATE users SET discount_percentage = $1 WHERE id = $2', [newDiscount, req.session.userId]);
    
    res.json({ success: true, discount_percentage: newDiscount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- Маршруты страниц ---
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/game', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'game.html'));
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});