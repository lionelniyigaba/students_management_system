import { useState, useEffect, useCallback } from 'react';
import './App.css';
import StudentForm from './components/StudentForm';
import StudentDashboard from './components/StudentDashboard';
import LoginPage from './components/LoginPage';

const API_URL = '/api/students';

function getStoredAuth() {
  try {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      return { token, user: JSON.parse(user) };
    }
  } catch {}
  return null;
}

function App() {
  const stored = getStoredAuth();
  const [user, setUser] = useState(stored ? stored.user : null);
  const [token, setToken] = useState(stored ? stored.token : null);
  const [currentView, setCurrentView] = useState('dashboard');
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  const authHeaders = useCallback(() => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  }), [token]);

  const handleLogin = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    addToast(`Welcome back, ${userData.username}!`, 'success');
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentView('dashboard');
    addToast('You have been logged out.', 'success');
  };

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
    if (!token) return;
    try {
      setLoading(true);
      const response = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        handleLogout();
        return;
      }
      if (!response.ok) throw new Error('Failed to fetch students');
      const data = await response.json();
      setStudents(data);
    } catch (error) {
      console.error('Error fetching students:', error);
      addToast('Failed to load students. Is the server running?', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, addToast]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleAddStudent = async (studentData) => {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(studentData),
      });

      if (response.status === 401) {
        handleLogout();
        return false;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add student');
      }

      setStudents(prev => [data, ...prev]);
      addToast(`Student "${data.student_name}" registered successfully!`, 'success');
      setSelectedStudent(null);
      setCurrentView('dashboard');
      return true;
    } catch (error) {
      addToast(error.message, 'error');
      return false;
    }
  };

  const handleEditStudent = (student) => {
    setSelectedStudent(student);
    setCurrentView('register');
  };

  const handleUpdateStudent = async (studentData) => {
    if (!selectedStudent) return false;

    try {
      const response = await fetch(`${API_URL}/${selectedStudent.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(studentData),
      });

      if (response.status === 401) {
        handleLogout();
        return false;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update student');
      }

      setStudents(prev => prev.map(s => (s.id === data.id ? data : s)));
      addToast(`Student "${data.student_name}" updated successfully!`, 'success');
      setSelectedStudent(null);
      setCurrentView('dashboard');
      return true;
    } catch (error) {
      addToast(error.message, 'error');
      return false;
    }
  };

  const handleDeleteStudent = async (id, name) => {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        handleLogout();
        return;
      }
      if (!response.ok) throw new Error('Failed to delete student');
      setStudents(prev => prev.filter(s => s.id !== id));
      addToast(`Student "${name}" removed successfully.`, 'success');
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="app">
        <LoginPage onLogin={handleLogin} />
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

  return (
    <div className="app">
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
            onClick={() => {
              setSelectedStudent(null);
              setCurrentView('register');
            }}
          >
            ➕ Register
          </button>
          <button
            className="nav-btn nav-logout"
            onClick={handleLogout}
          >
            🚪 Logout
          </button>
        </div>
        <div className="navbar-user">
          <span className="user-badge">👤 {user.username}</span>
        </div>
      </nav>

      <main className="main-content">
        {currentView === 'dashboard' ? (
          <StudentDashboard
            students={students}
            loading={loading}
            onDelete={handleDeleteStudent}
            onRefresh={fetchStudents}
            onNavigateRegister={() => {
              setSelectedStudent(null);
              setCurrentView('register');
            }}
            onEdit={handleEditStudent}
          />
        ) : (
          <StudentForm
            onSubmit={selectedStudent ? handleUpdateStudent : handleAddStudent}
            initialData={selectedStudent}
            onCancel={() => {
              setSelectedStudent(null);
              setCurrentView('dashboard');
            }}
          />
        )}
      </main>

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
