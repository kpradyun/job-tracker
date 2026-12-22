import { useState } from 'react';
import { api } from './api.js';

export default function Auth({ onLogin }) {
  const [isNew, setNew] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const body = Object.fromEntries(new FormData(e.target));
      onLogin(await api(`/auth/${isNew ? 'register' : 'login'}`, 'POST', body));
    } catch (err) { setError(err.message); }
  }
  return (
    <main className="welcome">
      <section className="hero">
        <div className="brand"><b>JT</b> Job Tracker</div>
        <h1>Know where every application stands.</h1>
        <p>Track companies, interview dates and offers on one simple board.</p>
        <ul aria-hidden="true">
          <li className="Applied">Applied<span>Send it, then save it here</span></li>
          <li className="Interview">Interview<span>Keep the date in view</span></li>
          <li className="Offer">Offer<span>See your progress pay off</span></li>
        </ul>
      </section>

      <section className="panel">
        <div>
          <h2>{isNew ? 'Create your account' : 'Welcome back'}</h2>
          <p>{isNew ? 'Start tracking in under a minute.' : 'Log in to see your applications.'}</p>
          <form onSubmit={submit}>
            {isNew && <label>Name<input name="name" autoComplete="name" required /></label>}
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Password<input name="password" type={show ? 'text' : 'password'} minLength="8"
              autoComplete={isNew ? 'new-password' : 'current-password'} placeholder="At least 8 characters" required /></label>
            <label className="check"><input type="checkbox" checked={show} onChange={() => setShow(!show)} /> Show password</label>
            <button>{isNew ? 'Create account' : 'Log in'}</button>
          </form>
          {error && <p role="alert">{error}</p>}
          <button className="link" onClick={() => { setNew(!isNew); setError(''); }}>
            {isNew ? 'I already have an account' : 'Create a new account'}
          </button>
        </div>
      </section>
    </main>
  );
}
