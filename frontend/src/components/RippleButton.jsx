import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const RippleButton = ({ 
  children, 
  className, 
  onClick, 
  type = 'button', 
  hoverScale = 1.05, 
  tapScale = 0.95, 
  style, 
  disabled 
}) => {
  const [ripples, setRipples] = useState([]);

  const handleClick = (e) => {
    if (disabled) return;
    
    // Create Ripple
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setRipples((prev) => [...prev, { x, y, id: Date.now() }]);
    
    if (onClick) onClick(e);
  };

  return (
    <motion.button
      type={type}
      onClick={handleClick}
      whileHover={{ scale: disabled ? 1 : hoverScale }}
      whileTap={{ scale: disabled ? 1 : tapScale }}
      className={`relative overflow-hidden ${className || ''}`}
      style={{ ...style, position: 'relative', overflow: 'hidden' }}
      disabled={disabled}
    >
      <span style={{ position: 'relative', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
        {children}
      </span>
      
      <AnimatePresence>
        {ripples.map((rip) => (
          <motion.span
            key={rip.id}
            initial={{ scale: 0, opacity: 0.6 }}
            animate={{ scale: 4, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            onAnimationComplete={() => {
              setRipples((prev) => prev.filter((r) => r.id !== rip.id));
            }}
            style={{
              position: 'absolute',
              left: rip.x,
              top: rip.y,
              width: '80px',
              height: '80px',
              background: 'var(--ripple-button-ripple-color, rgba(255, 255, 255, 0.3))',
              borderRadius: '50%',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: 0
            }}
          />
        ))}
      </AnimatePresence>
    </motion.button>
  );
};
