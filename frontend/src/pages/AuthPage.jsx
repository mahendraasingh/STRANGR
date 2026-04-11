import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { RippleButton } from '../components/RippleButton';

const AuthPage = ({ setUser }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Attempt to load saved credentials from cookies
    const cookies = document.cookie.split(';');
    let savedEmail = '';
    let savedPass = '';
    cookies.forEach((c) => {
      const parts = c.split('=');
      const key = parts[0].trim();
      if (key === 'strangr_email') savedEmail = decodeURIComponent(parts[1]);
      if (key === 'strangr_pass') savedPass = decodeURIComponent(parts[1]);
    });
    if (savedEmail || savedPass) {
      setFormData((prev) => ({ ...prev, email: savedEmail, password: savedPass }));
    }
  }, []);

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const res = await fetch('http://127.0.0.1:5000/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('strangr_user', JSON.stringify(data));
        setUser(data);
        navigate('/chat');
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    try {
      const res = await fetch(`http://127.0.0.1:5000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        // Save credentials mapped to cookies for 1 year
        document.cookie = `strangr_email=${encodeURIComponent(formData.email)}; path=/; max-age=31536000`;
        document.cookie = `strangr_pass=${encodeURIComponent(formData.password)}; path=/; max-age=31536000`;
        
        localStorage.setItem('strangr_user', JSON.stringify(data));
        setUser(data);
        navigate('/chat');
      } else {
        setErrorMsg(data.message || 'Authentication failed');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error, check server.');
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    setErrorMsg('');
  };

  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass-panel"
        style={{ width: '100%', maxWidth: '400px', padding: '40px' }}
      >
        <h2 style={{ fontSize: '32px', marginBottom: '24px', textAlign: 'center' }}>
          {isLogin ? 'Welcome Back' : 'Join Strangr'}
        </h2>

        {errorMsg && (
          <div style={{ background: 'rgba(239, 68, 68, 0.2)', padding: '12px', borderLeft: '4px solid var(--danger)', marginBottom: '16px', borderRadius: '4px' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!isLogin && (
            <input 
              name="name"
              type="text" 
              placeholder="Name" 
              className="input-field" 
              onChange={handleChange}
              required 
            />
          )}
          <input 
            name="email"
            type="email" 
            placeholder="Email" 
            className="input-field" 
            onChange={handleChange}
            required 
          />
          <input 
            name="password"
            type="password" 
            placeholder="Password" 
            className="input-field" 
            onChange={handleChange}
            required 
          />
          <RippleButton type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
            {isLogin ? 'Login' : 'Sign Up'}
          </RippleButton>
        </form>

        <div style={{ margin: '24px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--glass-border)' }}></div>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>OR</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--glass-border)' }}></div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => {
              console.log('Login Failed');
            }}
            theme="filled_black"
            shape="pill"
          />
        </div>

        <p style={{ textAlign: 'center', marginTop: '24px', color: 'var(--text-muted)' }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <span 
            onClick={toggleAuthMode} 
            style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}
          >
            {isLogin ? 'Sign Up' : 'Login'}
          </span>
        </p>

      </motion.div>
    </div>
  );
};

export default AuthPage;
