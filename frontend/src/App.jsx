import { useState, useEffect, useCallback } from 'react';
import './App.css';
import StudentForm from './components/StudentForm';
import StudentDashboard from './components/StudentDashboard';

const API_URL = 'http://localhost:5000/api/students';

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error('Failed to fetch students');
      const data = await response.json();
      setStudents(data);
    } catch (error) {
      console.error('Error fetching students:', error);
      addToast('Failed to load students. Is the server running?', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleAddStudent = async (studentData) => {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add student');
      }

      setStudents(prev => [data, ...prev]);
      addToast(`Student "${data.student_name}" registered successfully!`, 'success');
      setCurrentView('dashboard');
      return true;
    } catch (error) {
      addToast(error.message, 'error');
      return false;
    }
  };

  const handleDeleteStudent = async (id, name) => {
    try {
      const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete student');
      setStudents(prev => prev.filter(s => s.id !== id));
      addToast(`Student "${name}" removed successfully.`, 'success');
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  return (
    <div className="app">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="navbar-logo">SM</div>
          <span className="navbar-title">Student Manager</span>
        </div>
        <div className="navbar-nav">
          <button
            id="nav-dashboard"
            className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
            onClick={() => setCurrentView('dashboard')}
          >
            📊 Dashboard
          </button>
          <button
            id="nav-register"
            className={`nav-btn ${currentView === 'register' ? 'active' : ''}`}
            onClick={() => setCurrentView('register')}
          >
            ➕ Register
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        {currentView === 'dashboard' ? (
          <StudentDashboard
            students={students}
            loading={loading}
            onDelete={handleDeleteStudent}
            onRefresh={fetchStudents}
            onNavigateRegister={() => setCurrentView('register')}
          />
        ) : (
          <StudentForm onSubmit={handleAddStudent} />
        )}
      </main>

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span className="toast-icon">
              {toast.type === 'success' ? '✅' : '❌'}
            </span>
            <span className="toast-message">{toast.message}</span>
            <button className="toast-close" onClick={() => removeToast(toast.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
