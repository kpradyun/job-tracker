import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import Auth from './Auth.jsx';
import Board from './Board.jsx';
import './style.css';

function App() {
  const [name, setName] = useState(localStorage.getItem('name'));
  const login = user => {
    localStorage.setItem('token', user.token);
    localStorage.setItem('name', user.name);
    setName(user.name);
  };
  const logout = () => { localStorage.clear(); setName(null); };
  return name ? <Board name={name} onLogout={logout} /> : <Auth onLogin={login} />;
}
createRoot(document.getElementById('root')).render(<App />);
