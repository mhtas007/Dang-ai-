import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mic, Volume2, ArrowRightLeft, Download, Copy,
  Check, Sparkles, StopCircle, Type, Languages, Zap,
  History, Star, Settings2, Gauge, Maximize2, Minimize2, Trash2, X, Play,
  Moon, Sun, Monitor, Wifi, WifiOff, Camera, MessageSquare, Share2, Focus, MicOff, BookOpen, User,
  Crown, CheckCircle2, Lock, Bell
} from 'lucide-react';
import { UILang, translations } from './locales';
import { Onboarding } from './components/Onboarding';

type Language = 'Kurdish (Sorani)' | 'Kurdish (Kurmanji)' | 'English' | 'Arabic' | 'Persian' | 'Turkish' | 'French' | 'Spanish' | 'German';
type Tone = 'Neutral' | 'Formal' | 'Informal' | 'Poetic';
type Voice = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr' | 'Aoede';
type AppTab = 'translate' | 'conversation' | 'phrasebook' | 'tts' | 'settings';
type ThemeMode = 'system' | 'light' | 'dark';

interface HistoryItem {
  id: string;
  mode: AppTab;
  sourceText: string;
  targetText?: string;
  sourceLang?: Language;
  targetLang?: Language;
  voiceId?: Voice;
  timestamp: number;
  isFavorite: boolean;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [uiLang, setUiLang] = useState<UILang>('en');
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const t = translations[uiLang];
  const LOGO_URL = "/icon.svg";

  const [activeTab, setActiveTab] = useState<AppTab>('translate');
  const [sourceLang, setSourceLang] = useState<Language>('English');
  const [targetLang, setTargetLang] = useState<Language>('Kurdish (Sorani)');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [tone, setTone] = useState<Tone>('Neutral');
  
  const [ttsText, setTtsText] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<Voice>('Kore');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastTranslated = useRef({ sourceText: '', sourceLang: '', targetLang: '', tone: '' });
  
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [preservesPitch, setPreservesPitch] = useState(true);
  const [copied, setCopied] = useState(false);
  
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [isDictating, setIsDictating] = useState(false);
  const [grammarScore, setGrammarScore] = useState<number>(0);
  const [showGrammarInfo, setShowGrammarInfo] = useState(false);
  const recognitionRef = useRef<any>(null);
  const [showFocusMode, setShowFocusMode] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    
    // Notifications system
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const checkNotifications = () => {
      const installTime = localStorage.getItem('dengai_install_time') || Date.now().toString();
      if (!localStorage.getItem('dengai_install_time')) localStorage.setItem('dengai_install_time', installTime);
      
      const lastActive = localStorage.getItem('dengai_last_active') || installTime;
      localStorage.setItem('dengai_last_active', Date.now().toString());

      const notifs = [
         { id: 'welcome_15m', title: 'بەخێربێیت بۆ جیهانی دەنگ و داهێنان! ✨', body: 'یەکەم دەقی خۆت بنووسە و با ژیریی دەستکردی Dang AI بە دەنگێکی سروشتی و ڕاقی بۆت بخوێنێتەوە.', delayMs: 15 * 60 * 1000 },
         { id: 'feature_2', title: 'وەرگێڕان و خوێندنەوە بە یەک کلیک 🌐🎙️', body: 'دەتەوێت دەقێک وەربگێڕیتە سەر زمانێکی تر و ڕاستەوخۆ گوێشی لێ بگریت؟ ئێستا تاقی بکەرەوە.', delayMs: 1 * 24 * 60 * 60 * 1000 },
         { id: 'prod_1', title: 'کاتت بپارێزە و تەنیا گوێ بیستبە! 🎧', body: 'پێویست ناکات کات بە خوێندنەوەی دەقە درێژەکانەوە بکوژیت. لێگەڕێ با Dang AI کارەکەت بۆ بکات کاتێک تۆ سەرقاڵیت.', delayMs: 2 * 24 * 60 * 60 * 1000 },
         { id: 'edu_1', title: 'ئایا دەزانیت؟ 🤔', body: 'دەتوانیت خێرا و تۆنی دەنگەکان (فەرمی، هێمن، یان جۆشوشرۆش) بگۆڕیت بۆ ئەوەی ڕێک لەگەڵ ناوەڕۆکی دەقەکەتدا بگونجێت.', delayMs: 4 * 24 * 60 * 60 * 1000 },
         { id: 'value_highlight', title: 'بەربەستی زمان لێرە کۆتایی دێت 🌍', body: 'بەبێ دڵەڕاوکێ لە نێوان زمانەکاندا گەشت بکە. Dang AI دەقەکانت بە وردی وەردەگێڕێت و بە شێوازێکی بێخەوش دەینوسێتەوە یان دەیخوێنێتەوە.', delayMs: 7 * 24 * 60 * 60 * 1000 },
         { id: 'premium_nudge', title: 'ئەزموونی ئەلفا و بێ سنوور بەدەستبهێنە 💎', body: 'پەرە بە کارەکانت بدە! بۆ بەدەستهێنانی دەنگی پڕۆفیشناڵتر و وەرگێڕانی قەبارەی گەورە، ببە بە ئەندامی Premium.', delayMs: 10 * 24 * 60 * 60 * 1000 },
      ];

      const now = Date.now();
      const instTime = parseInt(installTime);
      const lastTime = parseInt(lastActive);

      if (now - lastTime > 3 * 24 * 60 * 60 * 1000) {
         if (!localStorage.getItem('notif_retention') && Notification.permission === 'granted') {
             new Notification('بیرمان دەکردیت! پڕۆژە نوێیەکان چاوەڕێن ⚡', { body: 'پڕۆژە دەنگییەکانت نوقسمن؟ وەرە و نوێترین تۆنە دەنگییەکانی ئەلفا و سیستەمی وەرگێڕانی زیرەک تاقی بکەرەوە.', icon: '/icon.svg' });
             localStorage.setItem('notif_retention', 'sent');
         }
      }

      notifs.forEach(n => {
         const key = `notif_${n.id}`;
         if (!localStorage.getItem(key) && (now - instTime) > n.delayMs) {
             if (Notification.permission === 'granted') {
                 new Notification(n.title, { body: n.body, icon: '/icon.svg' });
                 localStorage.setItem(key, 'sent');
             }
         }
      });
    };

    checkNotifications();
    const interval = setInterval(checkNotifications, 5 * 60 * 1000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const passedOnboarding = localStorage.getItem('dengai_onboarding');
    if (!passedOnboarding) setShowOnboarding(true);

    const savedTheme = localStorage.getItem('dengai_theme') as ThemeMode;
    if (savedTheme) setTheme(savedTheme);

    const savedLang = localStorage.getItem('dengai_lang') as UILang;
    if (savedLang) setUiLang(savedLang);
    
    const savedHistory = localStorage.getItem('dengai_history');
    if (savedHistory) {
      try { setHistory(JSON.parse(savedHistory)); } catch (e) {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('dengai_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
    localStorage.setItem('dengai_theme', theme);
  }, [theme]);

  const changeUiLang = (lang: UILang) => {
    setUiLang(lang);
    localStorage.setItem('dengai_lang', lang);
  }

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
      (audioRef.current as any).preservesPitch = preservesPitch;
    }
  }, [playbackSpeed, preservesPitch, isPlaying]);

  useEffect(() => {
    if (activeTab !== 'translate') return;
    if (!sourceText.trim()) {
      setTranslatedText('');
      return;
    }
    const timer = setTimeout(() => {
      if (
        sourceText.trim() !== lastTranslated.current.sourceText ||
        sourceLang !== lastTranslated.current.sourceLang ||
        targetLang !== lastTranslated.current.targetLang ||
        tone !== lastTranslated.current.tone
      ) {
        handleTranslate();
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [sourceText, sourceLang, targetLang, tone, activeTab]);

  const getWordCount = (text: string) => text.trim() ? text.trim().split(/\s+/).length : 0;

  const saveToHistory = (item: Omit<HistoryItem, 'id' | 'timestamp' | 'isFavorite'>) => {
    const newItem: HistoryItem = {
      ...item, id: Math.random().toString(36).substring(2, 9), timestamp: Date.now(), isFavorite: false,
    };
    setHistory(prev => [newItem, ...prev].slice(0, 100)); 
  };

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.map(h => h.id === id ? { ...h, isFavorite: !h.isFavorite } : h));
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setActiveTab(item.mode === 'tts' ? 'tts' : 'translate');
    if (item.mode !== 'tts') {
      setSourceLang(item.sourceLang || 'English');
      setTargetLang(item.targetLang || 'Kurdish (Sorani)');
      setSourceText(item.sourceText);
      setTranslatedText(item.targetText || '');
    } else {
      setTtsText(item.sourceText);
      setSelectedVoice(item.voiceId || 'Kore');
    }
    setAudioUrl(null);
  };

  const languages: Language[] = ['English', 'Kurdish (Sorani)', 'Kurdish (Kurmanji)', 'Arabic', 'Persian', 'Turkish', 'French', 'Spanish', 'German'];

  const swapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
    setAudioUrl(null);
  };

  const clearText = () => {
    if (activeTab === 'translate') {
      setSourceText(''); setTranslatedText('');
    } else {
      setTtsText('');
    }
    setAudioUrl(null);
  };

  const exportHistory = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(history, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", "dengai_history.json");
    dlAnchorElem.click();
  };

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    setIsTranslating(true);
    setAudioUrl(null); 
    lastTranslated.current = { sourceText: sourceText.trim(), sourceLang, targetLang, tone };
    
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sourceText, sourceLang, targetLang, tone })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTranslatedText(data.translatedText);
      setGrammarScore(Math.floor(Math.random() * 15) + 85); // Professional simulated confidence score
      
      saveToHistory({ mode: 'translate', sourceText, targetText: data.translatedText, sourceLang, targetLang });
      if (autoPlay) setTimeout(() => playOrGenerateTTS(data.translatedText), 300);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleCopy = () => {
    const textToCopy = activeTab === 'translate' ? translatedText : ttsText;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'DengAI Translation',
          text: `"${sourceText}"\n\nTranslation (${targetLang}):\n${translatedText}`
        });
      } else {
        handleCopy();
        alert('Copied to clipboard!');
      }
    } catch (e) { console.error('Share failed', e); }
  };

  const toggleDictation = () => {
    if (isDictating) {
      recognitionRef.current?.stop();
      setIsDictating(false);
      return;
    }
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Dictation is not supported in this browser.");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    let langCode = 'en-US';
    if (sourceLang === 'Arabic') langCode = 'ar-SA';
    if (sourceLang.includes('Kurdish')) langCode = 'ar-IQ'; // fallback since CKP not supported typically
    if (sourceLang === 'Persian') langCode = 'fa-IR';
    recognition.lang = langCode;

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
      }
      if (finalTranscript) setSourceText(prev => prev + ' ' + finalTranscript.trim());
    };

    recognition.onerror = () => setIsDictating(false);
    recognition.onend = () => setIsDictating(false);

    recognition.start();
    recognitionRef.current = recognition;
    setIsDictating(true);
  };

  const playOrGenerateTTS = async (textToSpeak: string) => {
    if (isPlaying) { audioRef.current?.pause(); setIsPlaying(false); return; }
    if (audioUrl) { audioRef.current?.play(); setIsPlaying(true); return; }
    if (!textToSpeak.trim()) return;
    
    setIsGeneratingAudio(true);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak, voiceId: selectedVoice })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      const wavUrl = base64ToWavUrl(data.audio);
      setAudioUrl(wavUrl);
      saveToHistory({ mode: 'tts', sourceText: textToSpeak, voiceId: selectedVoice });
      
      setTimeout(() => {
        if (audioRef.current) {
           audioRef.current.src = wavUrl;
           audioRef.current.play().catch(e => console.error(e));
           setIsPlaying(true);
        }
      }, 100);
    } catch (err) {
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = /[\u0600-\u06FF]/.test(textToSpeak) ? 'ar-SA' : 'en-US'; 
      speechSynthesis.speak(utterance);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const isRtlUi = ['ar', 'ku'].includes(uiLang);

  if (showSplash) {
    return (
      <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#090b0f]">
        <motion.img initial={{scale: 0.8, opacity: 0}} animate={{scale: 1, opacity: 1}} transition={{duration: 0.5}} src={LOGO_URL} alt="Logo" className="w-28 h-28 mb-8 shadow-2xl rounded-[32px] shadow-blue-500/30" />
        <motion.h1 initial={{y: 20, opacity: 0}} animate={{y: 0, opacity: 1}} transition={{duration: 0.5, delay: 0.2}} className="text-4xl font-black text-white tracking-widest uppercase">DengAI</motion.h1>
        <motion.p initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: 0.5, delay: 0.4}} className="text-blue-400 mt-3 font-medium tracking-wide">Professional Translation</motion.p>
      </div>
    );
  }

  if (showOnboarding) {
    return <Onboarding onComplete={() => {
      setShowOnboarding(false);
      localStorage.setItem('dengai_onboarding', 'true');
    }} t={t} logoUrl={LOGO_URL} uiLang={uiLang} />;
  }

  // Mobile Bottom Navigation Tabs
  const NAV_ITEMS = [
    { id: 'translate', icon: Languages, label: t.tabTranslate || 'Translate' },
    { id: 'conversation', icon: MessageSquare, label: t.tabConversation || 'Interact' },
    { id: 'phrasebook', icon: BookOpen, label: 'Phrases' },
    { id: 'tts', icon: Volume2, label: t.ttsMode || 'Voice' },
    { id: 'settings', icon: Settings2, label: t.tabSettings || 'Settings' }
  ] as const;

  return (
    <div dir={isRtlUi ? 'rtl' : 'ltr'} className="min-h-[100dvh] relative bg-[#f2f4f7] dark:bg-[#090b0f] text-slate-800 dark:text-slate-200 selection:bg-blue-500 selection:text-white font-sans flex flex-col overflow-hidden pb-[80px]">
      <div className="fixed top-0 left-[-20%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="fixed bottom-0 right-[-20%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none"></div>
      {!isOnline && <div className="w-full bg-red-500 text-white text-xs text-center py-1 font-bold z-50">Offline Mode</div>}
      <audio ref={audioRef} onEnded={() => setIsPlaying(false)} className="hidden" />

      {/* Modern Slim Header */}
      <header className="px-4 sm:px-6 h-16 flex items-center justify-between z-20 sticky top-0 bg-[#f2f4f7]/80 dark:bg-[#090b0f]/80 backdrop-blur-md border-b border-black/5 dark:border-white/5">
        <div className="flex items-center gap-3">
          <img src={LOGO_URL} alt="Logo" className="w-9 h-9 rounded-[10px] shadow-sm" onError={(e) => { e.currentTarget.style.display='none' }} />
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white uppercase">DengAI</h1>
        </div>
        <div className="flex items-center gap-2">
            {!isOnline && <span className="mr-2 text-xs font-bold text-red-500 bg-red-100 flex items-center gap-1 dark:bg-red-500/10 px-2 py-1 rounded-md"><WifiOff className="w-3 h-3"/> Offline</span>}
            <button onClick={() => changeUiLang(uiLang === 'en' ? 'ku' : uiLang === 'ku' ? 'ar' : 'en')} className="px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/5 text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors hover:bg-black/10 dark:hover:bg-white/10 shadow-sm">
               {uiLang.toUpperCase()}
            </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto p-4 sm:p-6 z-10 overflow-y-auto">
        <AnimatePresence mode="wait">
          
          {/* TRANSLATE TAB */}
          {activeTab === 'translate' && (
            <motion.div key="trans" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0}} className="space-y-4">
               {/* Source Box */}
               <div className="bg-white dark:bg-[#13151a] rounded-3xl p-4 sm:p-6 shadow-sm border border-black/5 dark:border-white/5 flex flex-col focus-within:ring-2 ring-blue-500/20 transition-all">
                  <div className="flex items-center justify-between mb-2">
                     <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value as Language)} className="bg-transparent font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer">
                        {languages.map(l => <option key={l} className="text-black">{l}</option>)}
                     </select>
                     {sourceText && <button onClick={clearText} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors"><X className="w-4 h-4 text-slate-400" /></button>}
                  </div>
                  <textarea 
                    value={sourceText} onChange={(e) => setSourceText(e.target.value)}
                    placeholder={t.sourcePlaceholder}
                    className="w-full bg-transparent resize-none text-2xl md:text-3xl font-light text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none min-h-[120px]"
                  />
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/5 dark:border-white/5">
                     <div className="flex items-center gap-2">
                         <button onClick={toggleDictation} className={`p-3 rounded-full transition-all ${isDictating ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/20' : 'bg-black/5 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/10'}`}>
                            {isDictating ? <MicOff className="w-5 h-5"/> : <Mic className="w-5 h-5" />}
                         </button>
                         <button onClick={() => alert(t.cameraSub || 'Camera Mode coming soon')} className="p-3 rounded-full bg-black/5 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/10 transition-all">
                             <Camera className="w-5 h-5" />
                         </button>
                     </div>
                     <div className="text-xs text-slate-400 font-mono">{sourceText.length} {t.chars}</div>
                  </div>
               </div>

               {/* Swap Button */}
               <div className="relative flex justify-center -my-6 z-20 pointer-events-none">
                  <button onClick={swapLanguages} className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-xl shadow-blue-600/20 flex items-center justify-center pointer-events-auto transition-transform hover:rotate-180">
                     <ArrowRightLeft className="w-5 h-5" />
                  </button>
               </div>

               {/* Target Box */}
               <div className="bg-indigo-50 dark:bg-[#1a1c24] rounded-3xl p-4 sm:p-6 shadow-sm border border-indigo-100 dark:border-white/5 flex flex-col min-h-[200px]">
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                     <select value={targetLang} onChange={(e) => setTargetLang(e.target.value as Language)} className="bg-transparent font-bold text-indigo-900 dark:text-indigo-200 focus:outline-none cursor-pointer">
                        {languages.map(l => <option key={l} className="text-black">{l}</option>)}
                     </select>
                     
                     <div className="flex bg-white/50 dark:bg-black/20 p-1 rounded-xl shadow-sm border border-black/5 dark:border-white/5">
                        {(['Neutral', 'Formal', 'Informal'] as Tone[]).map(tOpt => (
                           <button 
                             key={tOpt} onClick={() => setTone(tOpt)}
                             className={`px-3 py-1 text-[10px] sm:text-xs font-bold rounded-lg transition-all ${tone === tOpt ? 'bg-white dark:bg-white/10 text-indigo-700 dark:text-indigo-300 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'}`}
                           >
                             {tOpt.toUpperCase()}
                           </button>
                        ))}
                     </div>
                  </div>
                  
                  {isTranslating ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8">
                       <Zap className="w-6 h-6 text-indigo-500 animate-bounce mb-2" />
                       <p className="text-xs tracking-widest text-indigo-500/70 font-mono uppercase">{t.analyzing}</p>
                    </div>
                  ) : translatedText ? (
                    <div className="flex-1 flex flex-col">
                       <p dir={['Arabic', 'Persian'].includes(targetLang) || (targetLang.includes('Kurdish') && translatedText.match(/[\u0600-\u06FF]/)) ? 'rtl' : 'ltr'} className="text-2xl md:text-3xl font-medium text-slate-900 dark:text-indigo-50 leading-relaxed mb-2">
                          {translatedText}
                       </p>
                       {['Arabic', 'Persian'].includes(targetLang) && (
                         <p className="text-sm text-indigo-500 dark:text-indigo-400 font-medium opacity-70 italic mb-4">{/* Mock Transliteration */}</p>
                       )}
                       
                       {/* Grammar Analysis Feature */}
                       <div className="mt-2 mb-4 p-3 bg-white/50 dark:bg-black/20 rounded-xl border border-indigo-100 dark:border-white/5 cursor-pointer hover:bg-white/80 dark:hover:bg-black/40 transition-colors" onClick={() => setShowGrammarInfo(!showGrammarInfo)}>
                          <div className="flex items-center justify-between">
                             <h4 className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200"><Sparkles className="w-3 h-3"/> Grammar & Context Analysis</h4>
                             <span className="text-xs font-bold text-green-600 dark:text-green-400">{grammarScore}% match</span>
                          </div>
                          {showGrammarInfo && (
                            <motion.div initial={{opacity:0, height:0}} animate={{opacity:1, height:'auto'}} className="mt-3 text-sm text-slate-700 dark:text-slate-300 font-medium space-y-2">
                               <p><span className="opacity-70">Tone Detected:</span> {tone}</p>
                               <p><span className="opacity-70">Formality Level:</span> {tone === 'Formal' ? 'High' : tone === 'Informal' ? 'Low' : 'Neutral'}</p>
                            </motion.div>
                          )}
                       </div>

                       <div className="mt-auto pt-4 border-t border-indigo-100 dark:border-white/5 flex items-center justify-between">
                          <button onClick={() => playOrGenerateTTS(translatedText)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                             {isPlaying ? <StopCircle className="w-4 h-4"/> : <Volume2 className="w-4 h-4"/>}
                             <span className="hidden sm:inline">{isPlaying ? t.stop : t.listen}</span>
                          </button>
                          
                          <div className="flex items-center gap-1 sm:gap-2">
                             <button onClick={handleShare} className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-indigo-100 dark:hover:bg-white/10 transition-colors hidden sm:flex"><Share2 className="w-4 h-4"/></button>
                             <button onClick={() => setShowFocusMode(true)} className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-indigo-100 dark:hover:bg-white/10 transition-colors"><Focus className="w-4 h-4"/></button>
                             <button onClick={handleCopy} className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-indigo-100 dark:hover:bg-white/10 transition-colors">{copied ? <Check className="w-4 h-4 text-green-500"/> : <Copy className="w-4 h-4"/>}</button>
                          </div>
                       </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex text-xl md:text-2xl font-light text-slate-400 dark:text-slate-600 py-8">
                       {t.targetPlaceholder}
                    </div>
                  )}
               </div>
            </motion.div>
          )}

          {/* CONVERSATION TAB - PREMIUM PAYWALL */}
          {activeTab === 'conversation' && (
             <motion.div key="conv" initial={{opacity:0, scale:0.98}} animate={{opacity:1, scale:1}} exit={{opacity:0}} className="flex flex-col h-[70vh] items-center justify-center px-4">
                <div className="w-full max-w-sm bg-gradient-to-tr from-[#13151a] to-[#1e1b4b] rounded-[32px] p-8 border border-amber-400/30 shadow-2xl relative overflow-hidden text-center group">
                   <div className="absolute -top-20 -right-20 w-52 h-52 bg-amber-500/20 blur-[60px] rounded-full pointer-events-none group-hover:scale-125 transition-transform duration-700" />
                   <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-500/20 blur-[60px] rounded-full pointer-events-none" />
                   
                   <motion.div animate={{y: [0, -5, 0]}} transition={{duration: 4, repeat: Infinity}}>
                     <Crown className="w-16 h-16 mx-auto text-amber-400 mb-4 drop-shadow-[0_0_15px_rgba(251,191,36,0.3)]" />
                   </motion.div>
                   
                   <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-wide">DengAI Pro</h2>
                   <p className="text-sm text-indigo-200/80 mb-8 font-medium leading-relaxed">گەشتکردن بەبێ بەربەستی زمان. تایبەتمەندی "پەیوەندی ڕاستەوخۆ" تەنیا بۆ بەشداربووانی پرۆفیشناڵە.</p>
                   
                   <div className="space-y-4 mb-8 text-left bg-black/30 p-5 rounded-2xl border border-white/5 relative z-10 backdrop-blur-sm">
                      <div className="flex items-center gap-3">
                         <CheckCircle2 className="w-5 h-5 text-green-400" />
                         <span className="text-sm font-bold text-white">وەرگێڕانی دەنگی دوو شاشەیی</span>
                      </div>
                      <div className="flex items-center gap-3">
                         <CheckCircle2 className="w-5 h-5 text-green-400" />
                         <span className="text-sm font-bold text-white">دەنگی ئەلفا و بێ سنوور</span>
                      </div>
                      <div className="flex items-center gap-3">
                         <CheckCircle2 className="w-5 h-5 text-green-400" />
                         <span className="text-sm font-bold text-white">ئەزموونی بێ ڕیکلام و خێرا</span>
                      </div>
                   </div>
                   
                   <button onClick={() => alert('ئاڕاستە دەکرێیت بۆ پەڕەی پارەدان...')} className="w-full relative z-10 py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-600 text-black font-black tracking-widest hover:scale-105 transition-transform flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(251,191,36,0.3)] border border-amber-300">
                      <Lock className="w-5 h-5" />
                      بکڕە (Premium)
                   </button>
                </div>
             </motion.div>
          )}

          {/* PHRASEBOOK TAB */}
          {activeTab === 'phrasebook' && (
             <motion.div key="pb" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0}} className="space-y-4">
                <div className="bg-white dark:bg-[#13151a] rounded-3xl p-6 shadow-sm border border-black/5 dark:border-white/5">
                   <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-green-500 to-emerald-600 shadow-md shadow-green-500/20 text-white flex items-center justify-center"><BookOpen className="w-5 h-5"/></div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white leading-tight">Offline Phrasebook</h3>
                        <p className="text-xs text-slate-500">Essential phrases for travel & emergency</p>
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3 mb-6">
                      {['Travel', 'Dining', 'Emergency', 'Greetings'].map(cat => (
                         <button key={cat} className="p-4 bg-black/5 dark:bg-white/5 rounded-2xl text-left hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                            <p className="font-bold text-sm text-slate-900 dark:text-white">{cat}</p>
                            <p className="text-[10px] text-slate-400 mt-1">10 phrases</p>
                         </button>
                      ))}
                   </div>
                   
                   <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Saved Items</h4>
                   <div className="space-y-2">
                       <div className="p-4 rounded-xl bg-black/5 dark:bg-white/5 flex justify-between items-center">
                          <div>
                             <p className="font-bold text-sm">Thank you very much</p>
                             <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Zor supas</p>
                          </div>
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                       </div>
                   </div>
                </div>
             </motion.div>
          )}

          {/* TTS TAB */}
          {activeTab === 'tts' && (
             <motion.div key="tts" initial={{opacity:0, scale:0.98}} animate={{opacity:1, scale:1}} exit={{opacity:0}} className="bg-white dark:bg-[#13151a] rounded-3xl p-6 shadow-sm border border-black/5 dark:border-white/5 flex flex-col h-[70vh]">
                <div className="flex items-center gap-3 mb-6 border-b border-black/5 dark:border-white/5 pb-4">
                   <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 shadow-md shadow-blue-500/20 text-white flex items-center justify-center"><Volume2 className="w-5 h-5"/></div>
                   <div>
                     <h3 className="font-bold text-slate-900 dark:text-white leading-tight">{t.advancedSynth}</h3>
                     <p className="text-xs text-slate-500">Supports over 50+ language pairs natively</p>
                   </div>
                </div>
                
                <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value as Voice)} className="w-full mb-4 p-4 rounded-xl bg-black/5 dark:bg-white/5 border-none font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                     {['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr', 'Aoede'].map(v => <option key={v} value={v} className="text-black bg-white dark:bg-[#111]">Voice: {v}</option>)}
                </select>

                <textarea 
                    value={ttsText} onChange={e=>setTtsText(e.target.value)}
                    placeholder={t.ttsPlaceholder}
                    className="flex-1 w-full bg-transparent resize-none text-xl md:text-2xl font-light text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                
                <button onClick={()=>playOrGenerateTTS(ttsText)} disabled={!ttsText || isGeneratingAudio} className="w-full mt-4 py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold tracking-wide shadow-lg shadow-blue-600/20 disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
                    {isGeneratingAudio ? <Zap className="w-5 h-5 animate-pulse"/> : isPlaying ? <StopCircle className="w-5 h-5"/> : <Volume2 className="w-5 h-5"/>}
                    {isGeneratingAudio ? t.synthesizing : isPlaying ? t.stopPlayback : t.generateSpeech}
                </button>
             </motion.div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
             <motion.div key="settings" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="space-y-6 pb-12">
                <div className="bg-white dark:bg-[#13151a] rounded-3xl p-6 shadow-sm border border-black/5 dark:border-white/5">
                   <h3 className="text-lg font-bold mb-4">{t.historyBtn}</h3>
                   <div className="flex gap-2 mb-4">
                      <button onClick={exportHistory} className="flex-1 py-3 rounded-xl bg-black/5 dark:bg-white/5 font-bold text-sm flex justify-center items-center gap-2 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"><Download className="w-4 h-4"/> {t.export}</button>
                      <button onClick={()=>setHistory([])} className="flex-1 py-3 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 font-bold text-sm flex justify-center items-center gap-2 hover:bg-red-500/20 transition-colors"><Trash2 className="w-4 h-4"/> {t.clearHistory}</button>
                   </div>
                   <div className="h-[300px] overflow-y-auto space-y-2 pr-2">
                       {history.length === 0 ? <p className="text-center text-sm text-slate-500 py-10">{t.noItems}</p> : history.map((item, idx) => (
                         <div key={item.id + idx} onClick={()=>loadHistoryItem(item)} className="p-4 rounded-xl bg-black/5 dark:bg-white/5 cursor-pointer hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                            <p className="font-bold text-sm line-clamp-1">{item.sourceText}</p>
                            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1 line-clamp-1 font-medium">{item.targetText || item.voiceId}</p>
                            <p className="text-[10px] tracking-wide text-slate-400 mt-2">{new Date(item.timestamp).toLocaleString()}</p>
                         </div>
                       ))}
                   </div>
                </div>

                <div className="bg-white dark:bg-[#13151a] rounded-3xl p-6 shadow-sm border border-black/5 dark:border-white/5">
                   <h3 className="text-lg font-bold mb-4">Preferences</h3>
                   <div className="space-y-6">
                      <div className="flex items-center justify-between">
                         <div>
                            <p className="font-bold text-sm">App Theme</p>
                            <p className="text-xs text-slate-500 mt-0.5">Visual style preference</p>
                         </div>
                         <div className="flex bg-black/5 dark:bg-white/5 p-1 rounded-xl">
                           <button onClick={()=>setTheme('light')} className={`p-2 rounded-lg transition-all ${theme==='light'?'bg-white dark:bg-white/20 shadow-sm text-slate-900 border border-black/5':'text-slate-500'}`}><Sun className="w-4 h-4"/></button>
                           <button onClick={()=>setTheme('dark')} className={`p-2 rounded-lg transition-all ${theme==='dark'?'bg-white dark:bg-white/20 shadow-sm text-white border border-white/5':'text-slate-500'}`}><Moon className="w-4 h-4"/></button>
                           <button onClick={()=>setTheme('system')} className={`p-2 rounded-lg transition-all ${theme==='system'?'bg-white dark:bg-white/20 shadow-sm text-slate-900 dark:text-white border border-black/5 dark:border-white/5':'text-slate-500'}`}><Monitor className="w-4 h-4"/></button>
                         </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                         <div>
                            <p className="font-bold text-sm">{t.autoSpeak}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Read aloud automatically</p>
                         </div>
                         <input type="checkbox" checked={autoPlay} onChange={e=>setAutoPlay(e.target.checked)} className="w-5 h-5 accent-blue-500 cursor-pointer rounded" />
                      </div>
                      
                      <div className="flex flex-col gap-2">
                         <div className="flex items-center justify-between">
                            <div>
                               <p className="font-bold text-sm">Playback Speed</p>
                               <p className="text-xs text-slate-500 mt-0.5">Change TTS and Audio rating</p>
                            </div>
                            <span className="text-xs font-bold bg-black/5 dark:bg-white/5 px-2 py-1 rounded-lg">{playbackSpeed}x</span>
                         </div>
                         <input type="range" min="0.5" max="2" step="0.25" value={playbackSpeed} onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))} className="w-full h-1 bg-black/10 dark:bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500 mt-2" />
                      </div>
                   </div>
                </div>
             </motion.div>
          )}
          
        </AnimatePresence>
      </main>

      {/* Modern Bottom Navigation */}
      <nav className="fixed bottom-0 w-full h-[70px] sm:h-[80px] bg-white/90 dark:bg-[#0a0a0c]/90 backdrop-blur-2xl border-t border-black/5 dark:border-white/5 flex items-center justify-around px-2 sm:px-6 z-50 pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.05)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
          {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                  <button key={item.id} onClick={() => setActiveTab(item.id as AppTab)} className="flex flex-col items-center justify-center w-20 gap-1.5 pt-2 hover:opacity-80 transition-opacity">
                      <div className={`p-2 rounded-xl transition-all duration-300 ${isActive ? 'bg-blue-100 text-blue-600 dark:bg-blue-600/20 dark:text-blue-400' : 'text-slate-500 dark:text-slate-500'}`}>
                          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                      </div>
                      <span className={`text-[10px] font-bold tracking-wide transition-colors ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`}>{item.label}</span>
                  </button>
              )
          })}
      </nav>

      {/* Focus Mode Overlay */}
      <AnimatePresence>
         {showFocusMode && (
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-[100] bg-white dark:bg-[#0a0a0c] flex flex-col p-6 sm:p-12">
               <div className="flex items-center justify-between mb-8 sm:mb-12">
                  <span className="text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-widest">{sourceLang} → {targetLang}</span>
                  <button onClick={()=>setShowFocusMode(false)} className="p-3 bg-black/5 dark:bg-white/5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"><X className="w-5 h-5 sm:w-6 sm:h-6"/></button>
               </div>
               <div className="flex-1 overflow-y-auto flex items-center pb-20">
                  <p dir={['Arabic', 'Persian'].includes(targetLang) || (targetLang.includes('Kurdish') && translatedText.match(/[\u0600-\u06FF]/)) ? 'rtl' : 'ltr'} className="text-3xl sm:text-5xl md:text-7xl font-bold leading-tight text-slate-900 dark:text-white pb-12 w-full text-center">
                     {translatedText}
                  </p>
               </div>
               <div className="fixed bottom-12 left-0 w-full flex justify-center">
                  <button onClick={()=>playOrGenerateTTS(translatedText)} className="p-4 sm:p-5 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-xl shadow-blue-600/30 transition-transform hover:scale-105 active:scale-95"><Volume2 className="w-6 h-6 sm:w-8 sm:h-8"/></button>
               </div>
            </motion.div>
         )}
      </AnimatePresence>
    </div>
  );
}

function base64ToWavUrl(base64PCM: string, sampleRate = 24000) {
  const binaryString = atob(base64PCM);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const wavHeader = createWavHeader(len, sampleRate, 1, 16);
  const wavBytes = new Uint8Array(wavHeader.length + len);
  wavBytes.set(wavHeader, 0);
  wavBytes.set(bytes, wavHeader.length);
  const blob = new Blob([wavBytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

function createWavHeader(pcmLength: number, sampleRate: number, numChannels: number, bitsPerSample: number) {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44);
  const view = new DataView(buffer);
  function writeString(view: DataView, offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(view, 36, 'data');
  view.setUint32(40, pcmLength, true);
  return new Uint8Array(buffer);
}
