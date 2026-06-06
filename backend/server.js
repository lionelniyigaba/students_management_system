require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_key";

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection Pool
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "SMSD",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

db.getConnection((err, connection) => {
  if (err) {
    console.error("Error connecting to MySQL:", err.message);
    return;
  }
  console.log("Connected to MySQL database.");
  connection.release();
});

// Auth Middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
};

// Seed default user
const seedDefaultUser = async () => {
  const checkQuery = "SELECT id FROM users WHERE username = ?";
  db.query(checkQuery, ["YUDA"], async (err, results) => {
    if (err) {
      console.error("Error checking default user:", err.message);
      return;
    }
    if (results.length === 0) {
      const hash = await bcrypt.hash("YUDA1234", 10);
      const insertQuery = "INSERT INTO users (username, password_hash) VALUES (?, ?)";
      db.query(insertQuery, ["YUDA", hash], (err) => {
        if (err) {
          console.error("Error creating default user:", err.message);
          return;
        }
        console.log('Default user created: YUDA / YUDA1234');
      });
    }
  });
};

// Routes

// Signup
app.post("/api/signup", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  if (password.length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters" });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const query = "INSERT INTO users (username, password_hash) VALUES (?, ?)";

    db.query(query, [username, hash], (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ error: "Username already exists" });
        }
        console.error(err);
        return res.status(500).json({ error: "Database error" });
      }

      const token = jwt.sign(
        { id: result.insertId, username },
        JWT_SECRET,
        { expiresIn: "24h" }
      );

      res.status(201).json({
        message: "Account created successfully",
        user: { id: result.insertId, username },
        token,
      });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Login
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  const query = "SELECT id, username, password_hash FROM users WHERE username = ?";

  db.query(query, [username], async (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Database error" });
    }
    if (results.length === 0) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const user = results[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      message: "Login successful",
      user: { id: user.id, username: user.username },
      token,
    });
  });
});

// Get all students (protected)
app.get("/api/students", authenticate, (req, res) => {
  const query = "SELECT * FROM students ORDER BY created_at DESC";
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Database error" });
    }
    res.json(results);
  });
});

// Add a student (protected)
app.post("/api/students", authenticate, (req, res) => {
  const { student_id, student_name, student_class, student_marks } = req.body;

  if (!student_id || !student_name || !student_class || student_marks === undefined) {
    return res.status(400).json({ error: "Please provide all required fields" });
  }

  const query = 'INSERT INTO students (student_id, student_name, student_class, student_marks) VALUES (?, ?, ?, ?)';
  db.query(query, [student_id, student_name, student_class, student_marks], (err, result) => {
    if (err) {
      console.error(err);
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: "Student ID already exists" });
      }
      return res.status(500).json({ error: "Database error" });
    }

    const fetchQuery = 'SELECT * FROM students WHERE id = ?';
    db.query(fetchQuery, [result.insertId], (err, newStudent) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: "Student created but failed to fetch" });
      }
      res.status(201).json(newStudent[0]);
    });
  });
});

const sendDatabaseError = (res, err) => {
  console.error(err);
  return res.status(500).json({ error: "Database error" });
};

// Delete a student (protected)
app.delete("/api/students/:id", authenticate, (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM students WHERE id = ?";

  db.query(query, [id], (err, result) => {
    if (err) {
      return sendDatabaseError(res, err);
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student not found" });
    }
    res.json({ message: "Student deleted successfully" });
  });
});

// Get a single student by ID (protected)
app.get("/api/students/:id", authenticate, (req, res) => {
  const { id } = req.params;
  const query = "SELECT * FROM students WHERE id = ?";

  db.query(query, [id], (err, results) => {
    if (err) {
      return sendDatabaseError(res, err);
    }
    if (results.length === 0) {
      return res.status(404).json({ error: "Student not found" });
    }
    res.json(results[0]);
  });
});

// Update a student (protected)
app.put("/api/students/:id", authenticate, (req, res) => {
  const { id } = req.params;
  const { student_id, student_name, student_class, student_marks } = req.body;

  if (!student_id || !student_name || !student_class || student_marks === undefined) {
    return res.status(400).json({ error: "Please provide all required fields" });
  }

  const query = `UPDATE students SET student_id = ?, student_name = ?, student_class = ?, student_marks = ? WHERE id = ?`;
  db.query(query, [student_id, student_name, student_class, student_marks, id], (err, result) => {
    if (err) {
      console.error(err);
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: "Student ID already exists" });
      }
      return sendDatabaseError(res, err);
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student not found" });
    }

    const fetchQuery = 'SELECT * FROM students WHERE id = ?';
    db.query(fetchQuery, [id], (err, updatedStudent) => {
      if (err) {
        return sendDatabaseError(res, err);
      }
      res.json(updatedStudent[0]);
    });
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  seedDefaultUser();
});
