import { useState, useMemo } from 'react';

function StudentDashboard({ students, loading, onDelete, onRefresh, onNavigateRegister, onEdit }) {
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase();
    return students.filter(
      s =>
        s.student_name.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q) ||
        s.student_class.toLowerCase().includes(q)
    );
  }, [students, search]);

  const stats = useMemo(() => {
    const total = students.length;
    if (total === 0) return { total: 0, avg: 0, highest: 0, passing: 0 };
    const marks = students.map(s => parseFloat(s.student_marks));
    const avg = marks.reduce((a, b) => a + b, 0) / total;
    const highest = Math.max(...marks);
    const passing = marks.filter(m => m >= 50).length;
    return { total, avg: avg.toFixed(1), highest: highest.toFixed(1), passing };
  }, [students]);

  const getMarksBadge = (marks) => {
    const m = parseFloat(marks);
    if (m >= 70) return 'marks-high';
    if (m >= 50) return 'marks-mid';
    return 'marks-low';
  };

  const handleDelete = (student) => {
    if (confirmDelete === student.id) {
      onDelete(student.id, student.student_name);
      setConfirmDelete(null);
    } else {
      setConfirmDelete(student.id);
      setTimeout(() => setConfirmDelete(null), 3000);
    }
  };

  return (
    <div className="animate-in">
      <div className="section-header">
        <h2>📊 Student Dashboard</h2>
        <p>Overview of all registered students and their performance metrics.</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-icon purple">👥</div>
          <div className="stat-info">
            <h3>{stats.total}</h3>
            <p>Total Students</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">📈</div>
          <div className="stat-info">
            <h3>{stats.avg}%</h3>
            <p>Average Marks</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">🏆</div>
          <div className="stat-info">
            <h3>{stats.highest}%</h3>
            <p>Highest Mark</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">✅</div>
          <div className="stat-info">
            <h3>{stats.passing}</h3>
            <p>Passing (≥50%)</p>
          </div>
        </div>
      </div>

      {/* Search & Actions */}
      <div className="search-bar">
        <div className="search-input-wrap">
          <span className="search-icon">🔍</span>
          <input
            id="search-students"
            type="text"
            className="search-input"
            placeholder="Search by name, ID, or class..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={onRefresh}>
          🔄 Refresh
        </button>
        <button className="btn btn-primary btn-sm" onClick={onNavigateRegister}>
          ➕ Add Student
        </button>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <span>Loading students...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📚</div>
            <h3>{search ? 'No matching students' : 'No students registered yet'}</h3>
            <p>
              {search
                ? 'Try adjusting your search terms.'
                : 'Click the "Register" button in the navigation to add your first student.'}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table" id="students-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student Name</th>
                  <th>Student ID</th>
                  <th>Class</th>
                  <th>Marks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student, idx) => (
                  <tr key={student.id}>
                    <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td className="student-name">{student.student_name}</td>
                    <td>
                      <span className="student-id-badge">{student.student_id}</span>
                    </td>
                    <td>{student.student_class}</td>
                    <td>
                      <span className={`marks-badge ${getMarksBadge(student.student_marks)}`}>
                        {parseFloat(student.student_marks).toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => onEdit(student)}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className={`btn btn-danger btn-sm delete-btn`}
                        onClick={() => handleDelete(student)}
                        style={{ marginLeft: '0.75rem' }}
                      >
                        {confirmDelete === student.id ? '⚠ Confirm?' : '🗑 Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentDashboard;
