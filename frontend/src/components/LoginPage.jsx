import { useState } from 'react';

function LoginPage({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setError('');
    setSuccess('');
  };

  const toggleMode = () => {
    setIsSignup(prev => !prev);
    resetForm();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      return;
    }

    if (isSignup) {
      if (password.length < 4) {
        setError('Password must be at least 4 characters');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = isSignup ? 'signup' : 'login';
      const res = await fetch(`/api/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (isSignup) {
        setSuccess(`Account created! You can now sign in.`);
        setUsername(username.trim());
        setPassword('');
        setConfirmPassword('');
        setIsSignup(false);
      } else {
        onLogin(data.user, data.token);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">SM</div>
          <h1>Student Manager</h1>
          <p>{isSignup ? 'Create an account to get started' : 'Sign in to access the dashboard'}</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {isSignup && (
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {error && (
            <div className="login-error">
              <span>❌</span> {error}
            </div>
          )}

          {success && (
            <div className="login-success">
              <span>✅</span> {success}
            </div>
          )}

          <button type="submit" className="btn btn-primary login-btn" disabled={loading}>
            {loading ? (
              <><span className="spinner"></span> {isSignup ? 'Creating account...' : 'Signing in...'}</>
            ) : isSignup ? (
              '📝 Create Account'
            ) : (
              '🔐 Sign In'
            )}
          </button>

          <p className="login-toggle">
            {isSignup ? (
              <>Already have an account? <button type="button" className="link-btn" onClick={toggleMode}>Sign in</button></>
            ) : (
              <>Don't have an account? <button type="button" className="link-btn" onClick={toggleMode}>Sign up</button></>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}

export default LoginPage;
