import { Code2, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import ChurchLogo from './ChurchLogo';

export default function Footer() {
  return <footer className="footer">
    <div className="container footer__grid">
      <div className="footer__about"><ChurchLogo light /><p>A welcoming Pentecost family where people encounter God, find belonging and grow in purpose.</p><div className="socials"><a href="#" aria-label="Facebook"><Facebook /></a><a href="#" aria-label="YouTube"><Youtube /></a><a href="#" aria-label="Instagram"><Instagram /></a></div></div>
      <div><h3>Explore</h3><Link to="/about">About us</Link><Link to="/sermons">Sermons</Link><Link to="/events">Events</Link><Link to="/give">Give online</Link></div>
      <div><h3>Visit</h3><p><MapPin /> Pentecost Junction, Feyiase, Ashanti Region</p><p>Service schedule is managed from the church settings.</p></div>
      <div><h3>Stay connected</h3><p>Receive ministry news and event updates.</p><form className="footer__form" onSubmit={e => e.preventDefault()}><label className="sr-only" htmlFor="footer-email">Email address</label><input id="footer-email" type="email" placeholder="Email address" required /><button aria-label="Subscribe"><Mail /></button></form></div>
    </div>
    <div className="container footer__creator"><Code2 /><div><small>Designed &amp; developed by</small><strong>Andrew Owusu Senya</strong></div><div className="footer__creator-links"><a href="mailto:andrewsenya48@gmail.com"><Mail /> andrewsenya48@gmail.com</a><a href="tel:+233550344702"><Phone /> 0550344702</a><a href="tel:+233509127285"><Phone /> 0509127285</a></div></div>
    <div className="container footer__bottom"><span>© {new Date().getFullYear()} Pentecost — Feyiase English Assembly.</span><span>Privacy · Terms</span></div>
  </footer>;
}
