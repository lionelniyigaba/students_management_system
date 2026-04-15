require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "students_management",
});

db.connect((err) => {
  if (err) {
    console.error("Error connecting to MySQL:", err.message);
  } else {
    console.log("Connected to MySQL database.");
  }
});

// Routes

// Get all students
app.get("/api/students", (req, res) => {
  const query = "SELECT * FROM students ORDER BY created_at DESC";
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Database error" });
    }
    res.json(results);
  });
});

// Add a student
app.post("/api/students", (req, res) => {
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
    
    // Return the newly created student row
    const fetchQuery = 'SELECT * FROM students WHERE id = ?';
    db.query(fetchQuery, [result.insertId], (err, newStudent) => {
         if(err) {
             console.error(err);
             return res.status(501).json({ error: "Student created but failed to fetch" });
         }
         res.status(201).json(newStudent[0]);
    });
  });
});

// Delete a student
app.delete("/api/students/:id", (req, res) => {
  const { id } = req.params;
  const query = "DELETE FROM students WHERE id = ?";
  
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "Database error" });
    }
    if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Student not found" });
    }
    res.json({ message: "Student deleted successfully" });
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
