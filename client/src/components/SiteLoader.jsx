import { motion, useReducedMotion } from 'framer-motion';

export default function SiteLoader() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="site-loader"
      role="status"
      aria-live="polite"
      aria-label="Loading Pentecost Feyiase English Assembly"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.025 }}
      transition={{ duration: reduceMotion ? 0.1 : 0.55, ease: 'easeInOut' }}
    >
      <div className="site-loader__glow" aria-hidden="true" />
      <motion.div
        className="site-loader__logo"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.55, rotate: -9 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: [0.55, 1.08, 1], rotate: [-9, 2, 0] }}
        transition={{ duration: 1.05, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <span className="site-loader__ring" aria-hidden="true" />
        <img src="/assets/branding/pentecost-logo.jpg" alt="Church of Pentecost logo" />
      </motion.div>
      <motion.div
        className="site-loader__copy"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: reduceMotion ? 0 : 0.55 }}
      >
        <span>Welcome to worship</span>
        <strong>Pentecost</strong>
        <p>Feyiase English Assembly</p>
      </motion.div>
      <div className="site-loader__progress" aria-hidden="true">
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: reduceMotion ? 0.1 : 2.25, ease: 'easeInOut' }}
        />
      </div>
    </motion.div>
  );
}
