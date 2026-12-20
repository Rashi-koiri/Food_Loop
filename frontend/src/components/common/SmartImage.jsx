import { useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf } from 'lucide-react';

/**
 * Editorial image wrapper with graceful fallback, lazy loading, and subtle reveal.
 */
export default function SmartImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  lazy = true,
  animate = true,
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#164B35] to-[#2E7650] text-[#EAF2E8] ${containerClassName} ${className}`}
      >
        <Leaf className="h-8 w-8 text-[#8ABF69]" />
        <span className="mt-2 px-4 text-center text-xs font-medium opacity-80">{alt}</span>
      </div>
    );
  }

  if (animate) {
    return (
      <motion.img
        src={src}
        alt={alt}
        loading={lazy ? 'lazy' : 'eager'}
        onError={() => setFailed(true)}
        initial={{ opacity: 0, scale: 1.02 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
