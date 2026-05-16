import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Globe2, Layers, ArrowRight } from 'lucide-react';

interface Props {
  onComplete: () => void;
  t: any;
  logoUrl: string;
  uiLang: string;
}

export function Onboarding({ onComplete, t, logoUrl, uiLang }: Props) {
  const [step, setStep] = useState(0);

  const icons = [
    <Globe2 className="w-16 h-16 text-blue-500" />,
    <Sparkles className="w-16 h-16 text-indigo-500" />,
    <Layers className="w-16 h-16 text-purple-500" />
  ];

  const handleNext = () => {
    if (step < t.onboarding.length - 1) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div dir={['ar', 'ku'].includes(uiLang) ? 'rtl' : 'ltr'} className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-50 dark:bg-[#020204] text-slate-900 dark:text-slate-200">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
         <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-500/10 dark:bg-blue-600/20 rounded-full blur-[120px]"></div>
         <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-purple-500/10 dark:bg-indigo-600/20 rounded-full blur-[120px]"></div>
      </div>
      
      <div className="relative z-10 max-w-md w-full px-6 flex flex-col items-center text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-8"
        >
          <img src={logoUrl} alt="DengAI Logo" className="w-24 h-24 rounded-3xl shadow-2xl object-cover mb-4 mx-auto border border-black/5 dark:border-white/10 bg-white dark:bg-white/5" />
        </motion.div>

        <div className="w-full relative h-[250px] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 flex flex-col items-center justify-center"
            >
              <div className="mb-6 p-4 rounded-full bg-white dark:bg-white/5 shadow-xl border border-black/5 dark:border-white/10">
                {icons[step]}
              </div>
              <h2 className="text-2xl font-bold mb-3">{t.onboarding[step].title}</h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.onboarding[step].desc}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 w-full flex flex-col items-center gap-6">
          <div className="flex gap-2">
            {t.onboarding.map((_: any, i: number) => (
              <div 
                key={i} 
                className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-blue-600' : 'w-2 bg-black/10 dark:bg-white/20'}`}
              />
            ))}
          </div>

          <div className="w-full flex items-center justify-between mt-4">
            <button 
              onClick={onComplete}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors px-4 py-2"
            >
              {t.skip}
            </button>
            
            <button 
              onClick={handleNext}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all"
            >
              {step === t.onboarding.length - 1 ? t.getStarted : t.next}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
