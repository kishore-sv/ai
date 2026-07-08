import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { cn } from '@/utils';

interface FloatingButtonProps {
  onClick: () => void;
  isDark: boolean;
  position: { x: number; y: number };
  onPositionChange: (pos: { x: number; y: number }) => void;
}

export function FloatingButton({
  onClick,
  isDark,
  position,
  onPositionChange,
}: FloatingButtonProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ripple = {
      id: Date.now(),
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    setRipples((prev) => [...prev, ripple]);
    setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== ripple.id)), 600);
    onClick();
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const startX = e.clientX;
    const startY = e.clientY;
    const startPos = { ...position };
    let moved = false;

    const onMove = (ev: MouseEvent) => {
      const dx = startX - ev.clientX;
      const dy = startY - ev.clientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      onPositionChange({
        x: Math.max(0, startPos.x + dx),
        y: Math.max(0, startPos.y + dy),
      });
    };

    const onUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      if (moved) {
        (window as unknown as { __aiDragged?: boolean }).__aiDragged = true;
        setTimeout(() => {
          (window as unknown as { __aiDragged?: boolean }).__aiDragged = false;
        }, 100);
      }
    };

    setIsDragging(true);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  return (
    <Tooltip.Provider delayDuration={300}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <motion.button
            className={cn(
              'ai-no-select fixed z-[2147483646] flex items-center justify-center rounded-full',
              'cursor-pointer overflow-hidden border-0 outline-none',
              isDark ? 'ai-glass-dark shadow-float' : 'ai-glass shadow-float',
              isDragging ? 'cursor-grabbing' : 'cursor-grab',
            )}
            style={{ bottom: position.y, right: position.x, width: 22, height: 22 }}
            onMouseDown={handleMouseDown}
            onClick={(e) => {
              if ((window as unknown as { __aiDragged?: boolean }).__aiDragged) {
                e.preventDefault();
                return;
              }
              handleClick(e);
            }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            aria-label="Open AI Assistant"
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-600/20"
              animate={{ opacity: [0.5, 0.8, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <Sparkles className="relative h-2 w-2 text-indigo-500/30" />
            {ripples.map((r) => (
              <span
                key={r.id}
                className="pointer-events-none absolute rounded-full bg-indigo-400/40 animate-ripple"
                style={{
                  left: r.x - 8,
                  top: r.y - 8,
                  width: 16,
                  height: 16,
                }}
              />
            ))}
          </motion.button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            className={cn(
              'z-[2147483647] rounded-lg px-3 py-1.5 text-xs font-medium shadow-lg',
              isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-800',
            )}
            sideOffset={8}
          >
            Ask AI
            <Tooltip.Arrow className={isDark ? 'fill-gray-800' : 'fill-white'} />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
