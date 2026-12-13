import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { request } from '../../api';

/* ADMIN LOGIN */

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const nav = useNavigate();

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    try {
      const result = await request<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem('glaj_token', result.token);
      nav('/auth/dashboard/admin');
    } catch (error) {
      setError((error as Error).message);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <Link to="/" className="auth-logo">
          <img src="/image/logo.png" alt="GLAJ News" />
        </Link>

        <h1>Admin Login</h1>
        <p>Sign in to manage GLAJ News</p>

        <label>
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button className="primary">Sign in</button>
        <Link to="/" className="back-home">Back to website</Link>
      </form>
    </main>
  );
}
