'use client';

import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

export default function WelcomePage() {
  return (
    <div className="relative h-screen w-full overflow-hidden bg-white font-sans flex flex-col">
      {/* Shared Bubbly Mesh Gradient Background (Balanced focused) */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Blob 1: Deep Blue (Top Left) */}
        <motion.div 
          animate={{ 
            x: [0, 70, -40, 0],
            y: [0, 60, -20, 0],
            scale: [1, 1.15, 0.9, 1],
          }}
          transition={{ 
            duration: 15, 
            repeat: Infinity, 
            ease: "easeInOut" 
          }}
          className="blob-1 absolute top-[-15%] left-[-15%] w-[85%] h-[65%] bg-[#2563eb] blur-[80px] rounded-full opacity-60" 
        />
        
        {/* Blob 2: Vibrant Lime (Top Right) */}
        <motion.div 
          animate={{ 
            x: [0, -60, 50, 0],
            y: [0, 50, -30, 0],
            scale: [1, 0.85, 1.15, 1],
          }}
          transition={{ 
            duration: 18, 
            repeat: Infinity, 
            ease: "easeInOut" 
          }}
          className="blob-2 absolute top-[5%] right-[-10%] w-[85%] h-[60%] bg-[#bef264] blur-[80px] rounded-full opacity-60" 
        />

        {/* Subtle overlay to soften */}
        <div className="absolute inset-0 bg-white/5 pointer-events-none" />
      </div>

      {/* Content Container */}
      <div className="relative z-10 flex flex-col h-full w-full px-8 lg:px-24 pt-24 pb-16 lg:justify-center max-w-7xl mx-auto">
        
        {/* Pagination indicator at top left (Hidden on desktop for cleaner look or moved) */}
        <div className="flex items-center gap-3 mb-16 lg:mb-12">
          <div className="w-5 h-2.5 rounded-full bg-[#173F7A]" />
          <div className="w-16 h-2.5 rounded-full bg-white border border-slate-100 shadow-sm" />
        </div>

        {/* Text content */}
        <div className="space-y-6 lg:space-y-8 max-w-[300px] lg:max-w-[800px] lg:mt-12">
          <motion.h1 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="text-4xl lg:text-5xl font-black text-[#111] tracking-tight leading-[1.1]"
          >
            CNXOne PAIE®
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-4xl lg:text-5xl font-black text-[#111] tracking-tight leading-[1.1] uppercase"
          >
            PILOTEZ LA PAIE AUTREMENT
          </motion.p>
        </div>

        {/* Spacer to push button to bottom on mobile */}
        <div className="flex-grow" />

        {/* Main CTA Button */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="w-full lg:w-fit lg:absolute lg:bottom-16 lg:right-24"
        >
          <Link href="/login" className="block w-full">
            <Button className="w-full lg:min-w-[300px] bg-[#173F7A] hover:bg-[#102a52] text-white font-bold h-16 lg:h-18 rounded-2xl text-lg lg:text-lg flex items-center justify-between px-8 lg:px-8 shadow-xl shadow-[#173F7A]/30 active:scale-[0.98] transition-transform">
              <span className="flex-grow text-center ml-8">Commencer</span>
              <div className="flex -space-x-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{ 
                      opacity: [0.3, 1, 0.3],
                      x: [0, 4, 0]
                    }}
                    transition={{ 
                      duration: 1.5, 
                      repeat: Infinity, 
                      delay: i * 0.2,
                      ease: "easeInOut"
                    }}
                  >
                    <ChevronRight size={22} strokeWidth={3} />
                  </motion.div>
                ))}
              </div>
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Background Blobs Adjusted for Desktop */}
      <style jsx global>{`
        @media (min-width: 1024px) {
          .blob-1 { width: 50% !important; height: 70% !important; }
          .blob-2 { width: 50% !important; height: 70% !important; }
        }
      `}</style>
    </div>
  );
}

