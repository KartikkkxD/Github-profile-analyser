"use client";

import { motion } from "framer-motion";
import RepoInput from "@/components/RepoInput";

export default function Home() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-paper selection:bg-hot selection:text-paper">
      {/* Decorative background grid */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.03]" 
        style={{ backgroundImage: 'linear-gradient(#0a0a0a 1px, transparent 1px), linear-gradient(90deg, #0a0a0a 1px, transparent 1px)', backgroundSize: '40px 40px' }} 
      />

      {/* Decorative acid block */}
      <motion.div 
        initial={{ rotate: -5, opacity: 0 }}
        animate={{ rotate: 3, opacity: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="absolute right-[-10%] top-[15%] w-[400px] h-[600px] bg-acid -z-10 mix-blend-multiply opacity-80 pointer-events-none brut-border"
      />
      
      {/* Decorative electric line */}
      <motion.div 
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.5, ease: "easeInOut" }}
        className="absolute left-0 top-[60%] w-1/3 h-4 bg-electric -z-10 origin-left brut-border border-l-0"
      />

      <main className="relative z-10 max-w-7xl mx-auto px-6 h-screen flex flex-col justify-center">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-24"
        >
          <div className="flex-1 space-y-6">
            <motion.h1 
              initial={{ x: -40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="font-display font-black text-6xl md:text-8xl leading-[0.85] tracking-tighter uppercase text-ink flex flex-col"
            >
              <span className="inline-block transform -rotate-2">Analyze</span>
              <span className="inline-block transform rotate-1 text-hot">Any</span>
              <span className="inline-block transform -rotate-1">Codebase.</span>
            </motion.h1>
            
            <motion.p
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="font-mono text-ink/70 text-sm md:text-base max-w-md"
            >
              Paste a public GitHub repository URL below. 
              Our chaotic AI will tear it apart, infer the architecture, 
              judge the skill level, and explain it back to you.
            </motion.p>
          </div>

          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6, type: "spring", stiffness: 200, damping: 20 }}
            className="flex-1 w-full"
          >
            <RepoInput />
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
