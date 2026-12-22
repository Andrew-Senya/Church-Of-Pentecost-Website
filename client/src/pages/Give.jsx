import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gooeyToast } from 'goey-toast';

const API = import.meta.env.VITE_API_URL || '/api';

export default function Give() {
  const { member } = useAuth();
  const [status, setStatus] = useState('');
  const submit = async event => {
    event.preventDefault();
    setStatus('Preparing secure checkout…');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const endpoint = member ? '/member/payments/initialize' : '/payments/initialize';
      const response = await fetch(`${API}${endpoint}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Checkout is unavailable.');
      if (result.data?.authorization_url) window.location.assign(result.data.authorization_url);
      else throw new Error('Checkout link was not returned.');
    } catch (error) { setStatus(error.message); gooeyToast.error('Payment could not start', { description: error.message }); }
  };

  return <main className="give-page"><div className="container give-page__grid"><div><p className="eyebrow eyebrow--light"><span /> Generosity</p><h1>Give securely.<br />Make a difference.</h1><p>Your generosity supports worship, discipleship, mission and compassionate care through Pentecost Feyiase English Assembly.</p><div className="give-page__trust"><LockKeyhole /><span><strong>Secure Paystack checkout</strong><small>Payment details are handled by Paystack, not stored on this website.</small></span></div></div><form className="give-form" onSubmit={submit}><h2>Make a contribution</h2>{member ? <p className="give-form__member">Giving as <strong>{member.fullName}</strong></p> : <p className="give-form__member">Offering is open to everyone. <Link to="/login" state={{ from: '/give' }}>Sign in or register</Link> to pay tithe.</p>}<label>Giving type<select name="category" required>{member && <option value="Tithe">Tithe</option>}<option value="Offering">Offering</option><option value="Welfare">Welfare contribution</option></select></label>{!member && <label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label>}<label>Amount (GHS)<input name="amount" type="number" min="1" step="0.01" required placeholder="100.00" /></label><button className="button button--yellow">Continue to secure payment</button>{status && <p className="form-status" role="status">{status}</p>}</form></div></main>;
}
