import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import SimplePage from './pages/SimplePage';
import Give from './pages/Give';
import AuthPage from './pages/AuthPage';
import MemberDashboard from './pages/MemberDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import MotionEffects from './components/MotionEffects';
import AdminDashboard from './pages/AdminDashboard';
import SiteLoader from './components/SiteLoader';

export default function App() {
  const reduceMotion = useReducedMotion();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), reduceMotion ? 250 : 2400);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <AnimatePresence mode="wait">
      {loading ? (
        <SiteLoader key="site-loader" />
      ) : (
    <motion.div
      className="app-shell"
      key="site-content"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0.1 : 0.55, ease: 'easeOut' }}
    >
      <MotionEffects />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<SimplePage eyebrow="Our story" title="A family of faith for every generation" copy="Pentecost Feyiase English Assembly is a welcoming Christian community committed to worship, discipleship, fellowship and service." />} />
        <Route path="/sermons" element={<SimplePage eyebrow="Grow in the word" title="Sermon library" copy="Messages from our worship services will appear here as they are published." />} />
        <Route path="/events" element={<SimplePage eyebrow="Life together" title="Events & gatherings" copy="Discover upcoming worship services, ministry programmes and community gatherings." />} />
        <Route path="/live" element={<SimplePage eyebrow="Join from anywhere" title="Live worship" copy="When a service is live, the stream will be available on this page." />} />
        <Route path="/give" element={<Give />} />
        <Route path="/contact" element={<SimplePage eyebrow="We would love to hear from you" title="Contact us" copy="Send a message or prayer request and a member of the church team will respond." />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/member" element={<ProtectedRoute><MemberDashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="*" element={<SimplePage eyebrow="404" title="This page could not be found" copy="The page may have moved or is not yet available." />} />
      </Routes>
      <Footer />
    </motion.div>
      )}
    </AnimatePresence>
  );
}
