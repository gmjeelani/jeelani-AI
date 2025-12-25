
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { VOICE_PRESETS, URDU_SAMPLES } from './constants';
import { VoicePreset, TTSState } from './types';
import { generateUrduSpeech } from './services/geminiService';
import { Visualizer } from './components/Visualizer';
import { audioBufferToWav } from './utils/wavExporter';
import { locales } from './locales';

const MAX_CHARS = 2000;

const App: React.FC = () => {
  const [lang, setLang] = useState<'ur' | 'en'>('ur');
  const t = locales[lang];

  const [state, setState] = useState<TTSState>({
    text: '',
    presetId: VOICE_PRESETS[0].id,
    isLoading: false,
    error: null,
    audioBuffer: null,
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const progressIntervalRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);
  const accumulatedTranscript = useRef<string>('');

  const selectedPreset = VOICE_PRESETS.find(p => p.id === state.presetId) || VOICE_PRESETS[0];

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'ur-PK';

      recognition.onresult = (event: any) => {
        if (isPaused) return;

        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript || interimTranscript) {
          const currentText = accumulatedTranscript.current + finalTranscript + interimTranscript;
          setState(prev => ({ ...prev, text: currentText }));
          
          if (finalTranscript) {
            accumulatedTranscript.current += finalTranscript + ' ';
          }
        }
      };

      recognition.onend = () => {
        if (!isPaused && isRecording) {
          try { recognition.start(); } catch(e) {}
        }
      };

      recognition.onerror = (event: any) => {
        if (event.error !== 'no-speech') {
          console.error('Speech recognition error', event.error);
          stopRecording();
          setState(prev => ({ ...prev, error: t.micError }));
        }
      };

      recognitionRef.current = recognition;
    }
  }, [t.micError, isPaused, isRecording]);

  const startRecording = () => {
    if (!recognitionRef.current) {
      alert(t.sttNotSupported);
      return;
    }
    accumulatedTranscript.current = state.text ? state.text + ' ' : '';
    setState(prev => ({ ...prev, error: null }));
    recognitionRef.current.start();
    setIsRecording(true);
    setIsPaused(false);
  };

  const pauseRecording = () => {
    setIsPaused(true);
  };

  const resumeRecording = () => {
    setIsPaused(false);
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
    setIsPaused(false);
  };

  const stopAudio = useCallback(() => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch (e) {}
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const playAudio = async () => {
    if (!state.audioBuffer) return;
    stopAudio();

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000
      });
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = state.audioBuffer;
    source.connect(audioContextRef.current.destination);
    source.onended = () => setIsPlaying(false);
    source.start(0);
    sourceNodeRef.current = source;
    setIsPlaying(true);
  };

  const startProgressSimulation = () => {
    setProgress(0);
    progressIntervalRef.current = window.setInterval(() => {
      setProgress(prev => {
        if (prev < 30) return prev + 5;
        if (prev < 70) return prev + 2;
        if (prev < 95) return prev + 0.5;
        return prev;
      });
    }, 200);
  };

  const stopProgressSimulation = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setProgress(100);
    setTimeout(() => setProgress(0), 500);
  };

  const handleSynthesize = async () => {
    if (!state.text.trim()) {
      setState(prev => ({ ...prev, error: lang === 'ur' ? 'براہ کرم کچھ تحریر کریں' : 'Please write something' }));
      return;
    }

    if (state.text.length > MAX_CHARS) {
      setState(prev => ({ ...prev, error: t.charLimitError }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null, audioBuffer: null }));
    startProgressSimulation();
    stopAudio();

    try {
      const buffer = await generateUrduSpeech(
        state.text,
        selectedPreset.baseVoice,
        selectedPreset.promptPrefix
      );
      setState(prev => ({ ...prev, isLoading: false, audioBuffer: buffer }));
      stopProgressSimulation();
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: err.message || 'Error creating voice.' 
      }));
      stopProgressSimulation();
    }
  };

  const handleDownload = () => {
    if (!state.audioBuffer) return;
    const wavBlob = audioBufferToWav(state.audioBuffer);
    const url = URL.createObjectURL(wavBlob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `jeelani-ai-${selectedPreset.name.split(' ')[0]}.wav`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (state.isLoading) return;
    setState(prev => ({ ...prev, text: '', audioBuffer: null, error: null }));
    accumulatedTranscript.current = '';
    stopAudio();
  };

  useEffect(() => {
    if (state.audioBuffer && !state.isLoading) {
      playAudio();
    }
  }, [state.audioBuffer]);

  return (
    // Global container with significant horizontal padding for "scrolling on both sides" aesthetic
    <div className={`max-w-6xl mx-auto px-6 md:px-20 lg:px-32 py-4 md:py-8 ${lang === 'ur' ? 'rtl' : 'ltr'}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
      {/* Top Bar with Language Switcher */}
      <div className="flex justify-end mb-4">
        <button 
          onClick={() => setLang(l => l === 'ur' ? 'en' : 'ur')}
          className="px-4 py-2 rounded-full bg-slate-900 border border-slate-800 text-xs font-bold text-emerald-400 hover:bg-slate-800 transition-all flex items-center gap-2 shadow-lg"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 5c-1.235-1.133-2.34-2.43-3.309-3.88M9 15V17m0 0a2.4 2.4 0 005.12 1.592G4.2 4.2 0 0018.96 15M9 15a4.8 4.8 0 011.6-4.5M14.72 11a12.13 12.13 0 011.28 3m-1.28-3a12.13 12.13 0 00-1.28 3" />
          </svg>
          {t.langSwitch}
        </button>
      </div>

      {/* Header Section */}
      <header className="text-center mb-8 md:mb-12">
        <div className="flex flex-col items-center justify-center gap-2 md:gap-3">
          <div className="flex items-center gap-3">
             <span className="hidden md:block h-px w-8 md:w-12 bg-emerald-500/30"></span>
             <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white uppercase font-mono bg-slate-900/50 px-4 py-1.5 rounded-lg border border-slate-800">
                Jeelani AI | جیلانی اے آئی
             </h1>
             <span className="hidden md:block h-px w-8 md:w-12 bg-emerald-500/30"></span>
          </div>
          
          <div className="space-y-2 mt-2">
            <h2 className={`text-xl md:text-2xl lg:text-3xl font-bold text-emerald-400 ${lang === 'ur' ? 'urdu-font' : ''}`}>
              {t.mainHeading}
            </h2>
            <p className="text-slate-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed font-medium">
              {t.mainTagline}
            </p>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Input & Controls */}
        <div className={`lg:col-span-2 space-y-6 transition-opacity duration-300 ${state.isLoading ? 'opacity-90' : 'opacity-100'}`}>
          <div className={`bg-slate-900 border rounded-3xl p-5 md:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative transition-all duration-300 ${state.isLoading ? 'border-emerald-500/50 ring-2 ring-emerald-500/10' : 'border-slate-800'}`}>
            <div className="flex justify-between items-center mb-3">
              <button 
                onClick={handleClear}
                disabled={state.isLoading}
                className={`text-xs font-bold uppercase tracking-wider transition-colors ${state.isLoading ? 'text-slate-700 cursor-not-allowed' : 'text-slate-500 hover:text-red-400'}`}
              >
                {t.clear}
              </button>
              <div className="flex flex-col items-end">
                <label className="text-emerald-400 text-xs font-black uppercase tracking-widest">
                  {t.enterText}
                </label>
                <span className={`text-[10px] font-mono tracking-tighter ${state.text.length > MAX_CHARS ? 'text-red-500' : 'text-slate-600'}`}>
                  {state.text.length} / {MAX_CHARS}
                </span>
              </div>
            </div>
            
            <div className="relative group">
              <textarea
                className={`w-full bg-slate-950 border rounded-2xl p-5 md:p-6 text-lg md:text-2xl urdu-font focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none min-h-[180px] md:min-h-[220px] ${state.isLoading ? 'border-emerald-500/20 text-slate-500 cursor-wait animate-pulse' : 'border-slate-800 text-slate-100'} ${lang === 'ur' ? 'text-right' : 'text-left'}`}
                placeholder={t.placeholder}
                dir={lang === 'ur' ? 'rtl' : 'ltr'}
                disabled={state.isLoading}
                value={state.text}
                onChange={(e) => {
                  const val = e.target.value.slice(0, MAX_CHARS + 50);
                  setState(prev => ({ ...prev, text: val }));
                  accumulatedTranscript.current = val;
                }}
              />
              
              {/* Voice Controls Toolbar */}
              <div className={`absolute bottom-5 ${lang === 'ur' ? 'left-5' : 'right-5'} flex items-center gap-2`}>
                {!isRecording ? (
                  <button
                    onClick={startRecording}
                    disabled={state.isLoading}
                    className="p-4 rounded-full bg-slate-800 text-slate-400 hover:text-emerald-400 hover:bg-slate-700 transition-all shadow-xl active:scale-90 disabled:opacity-50"
                    title="Start Recording"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-slate-800/95 backdrop-blur-md p-2 rounded-full border border-slate-700 shadow-2xl">
                    {isPaused ? (
                      <button
                        onClick={resumeRecording}
                        className="p-3 rounded-full bg-emerald-500 text-white hover:bg-emerald-400 transition-all"
                        title={t.resume}
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                      </button>
                    ) : (
                      <button
                        onClick={pauseRecording}
                        className="p-3 rounded-full bg-amber-500 text-white hover:bg-amber-400 transition-all"
                        title={t.pause}
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
                        </svg>
                      </button>
                    )}
                    <button
                      onClick={stopRecording}
                      className="p-3 rounded-full bg-red-500 text-white hover:bg-red-400 transition-all"
                      title={t.stopMic}
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M6 6h12v12H6z"/>
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Samples */}
            <div className="mt-5">
              <p className={`text-[10px] text-slate-600 uppercase font-black tracking-widest mb-3 ${lang === 'ur' ? 'text-right' : 'text-left'}`}>{t.samples}</p>
              <div className={`flex flex-wrap gap-2 ${lang === 'ur' ? 'justify-end' : 'justify-start'}`}>
                {URDU_SAMPLES.map((sample, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setState(prev => ({ ...prev, text: sample.text, error: null }));
                      accumulatedTranscript.current = sample.text;
                    }}
                    disabled={state.isLoading}
                    className="px-4 py-2 rounded-full bg-slate-800/40 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-emerald-400 text-xs urdu-font transition-all active:scale-95 disabled:opacity-50 shadow-sm"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="mt-6 flex flex-col gap-4">
              {state.isLoading && (
                <div className="w-full space-y-2 animate-in fade-in duration-300">
                  <div className="flex justify-between text-[10px] font-black text-emerald-500 uppercase tracking-widest">
                    <span>{t.processing}</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-600 to-blue-500 transition-all duration-300 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {isRecording && (
                <div className="flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] transition-all">
                  <div className={`w-2 h-2 rounded-full ${isPaused ? 'bg-amber-500' : 'bg-red-500 animate-ping'}`} />
                  <span className={isPaused ? 'text-amber-500' : 'text-red-500'}>
                    {isPaused ? t.paused : t.recording}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleSynthesize}
                  disabled={state.isLoading || isRecording}
                  className={`flex-1 min-w-[200px] flex items-center justify-center gap-3 py-4 md:py-5 rounded-2xl font-bold text-base md:text-xl transition-all ${
                    state.isLoading 
                      ? 'bg-emerald-950 text-emerald-500 border border-emerald-500/30 cursor-wait' 
                      : 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white shadow-xl shadow-emerald-500/20 active:scale-95 disabled:grayscale disabled:opacity-50'
                  }`}
                >
                  {state.isLoading ? (
                    <>
                      <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      {t.generating}
                    </>
                  ) : (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                      </svg>
                      {t.generate}
                    </>
                  )}
                </button>

                {state.audioBuffer && !state.isLoading && (
                  <div className="flex gap-3 w-full md:w-auto">
                    <button
                      onClick={isPlaying ? stopAudio : playAudio}
                      className="flex-1 min-w-[120px] px-6 py-4 bg-slate-800 hover:bg-slate-700 rounded-2xl border border-slate-700 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg"
                    >
                      {isPlaying ? (
                        <svg className="w-6 h-6 text-red-400" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                      ) : (
                        <svg className="w-6 h-6 text-emerald-400" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                      )}
                      <span className="text-sm font-black uppercase tracking-wider">{isPlaying ? t.stop : t.play}</span>
                    </button>

                    <button
                      onClick={handleDownload}
                      className="flex-none px-6 py-4 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 rounded-2xl border border-blue-500/20 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      <span className="hidden md:inline text-sm font-black uppercase tracking-wider">{t.save}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            {state.error && (
              <div className="mt-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 animate-bounce-short">
                <p className="text-red-400 text-xs text-center font-black uppercase tracking-tighter">{state.error}</p>
              </div>
            )}
          </div>

          {/* Visualizer Panel */}
          <div className={`bg-slate-900 border border-slate-800 rounded-3xl p-6 transition-all duration-300 ${isPlaying ? 'ring-1 ring-emerald-500/30 bg-slate-900/80 shadow-[0_0_50px_rgba(16,185,129,0.1)]' : ''}`}>
             <Visualizer isPlaying={isPlaying} />
             <div className="mt-5 flex justify-between text-[10px] text-slate-600 font-mono tracking-tighter">
                <span className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-500' : 'bg-slate-700'}`}></span>
                  {isPlaying ? 'STREAMING 24.0 KBPS' : 'IDLE 0.00 KBPS'}
                </span>
                <span>NEURAL ENGINE ACTIVE</span>
                <span>24KHZ PCM HI-FI OUTPUT</span>
             </div>
          </div>
        </div>

        {/* Right Column: Voice Selection */}
        <div className={`space-y-5 transition-all duration-300 ${state.isLoading ? 'opacity-50 pointer-events-none grayscale-[0.5]' : 'opacity-100'}`}>
          <h2 className="text-xl font-black text-slate-300 px-1 flex items-center gap-3 uppercase tracking-widest">
            <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            {t.selectVoice}
          </h2>
          <div className="grid grid-cols-1 gap-4 max-h-[500px] md:max-h-[650px] overflow-y-auto pr-3 custom-scrollbar">
            {VOICE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => setState(prev => ({ ...prev, presetId: preset.id, error: null }))}
                disabled={state.isLoading}
                className={`p-4 md:p-5 rounded-2xl transition-all border ${lang === 'ur' ? 'text-right' : 'text-left'} ${
                  state.presetId === preset.id
                    ? 'bg-emerald-500/10 border-emerald-500 shadow-[0_10px_30px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/20 scale-[1.03] z-10'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex flex-col items-start gap-1.5">
                    <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-[0.2em] ${
                      preset.gender === 'male' ? 'bg-blue-500/20 text-blue-400' : 'bg-pink-500/20 text-pink-400'
                    }`}>
                      {preset.gender}
                    </span>
                    {(preset.id === 'p3' || preset.id === 'p4') && (
                      <span className="text-[8px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded uppercase font-black tracking-[0.1em]">CHILD-VOICE</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {state.isLoading && state.presetId === preset.id && (
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    )}
                    <h3 className="font-bold urdu-font text-lg md:text-xl leading-none text-white">{preset.name}</h3>
                  </div>
                </div>
                <p className="text-[11px] text-emerald-400 font-black opacity-90 tracking-widest uppercase mb-1">{preset.style}</p>
                <p className="text-[10px] text-slate-500 italic leading-snug">{preset.description}</p>
              </button>
            ))}
          </div>
        </div>
      </main>

      <footer className="mt-16 pt-10 border-t border-slate-900/80">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-16 text-[11px] md:text-xs font-black uppercase tracking-[0.3em]">
            <div className="flex flex-col gap-1.5">
              <span className="text-emerald-500/60">{t.devLabel}</span>
              <span className="text-slate-100 text-sm">Ghulam Jeelani</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-blue-500/60">{t.contactLabel}</span>
              <span className="text-slate-100 text-sm">03362004755</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-emerald-500/60">{t.emailLabel}</span>
              <span className="text-slate-100 text-sm lowercase tracking-normal">ghulam.jeelani.pk</span>
            </div>
          </div>
          <div className="mt-6 text-[10px] text-slate-600 font-bold tracking-widest">
            <p>© 2024 {t.appName} &bull; {t.footerText}</p>
          </div>
        </div>
      </footer>

      {/* Styling for scrolling and visuals */}
      <style>{`
        /* Global Custom Scrollbar for the whole screen */
        ::-webkit-scrollbar { 
          width: 8px; 
          height: 8px; 
        }
        ::-webkit-scrollbar-track { 
          background: #020617; 
        }
        ::-webkit-scrollbar-thumb { 
          background: #1e293b; 
          border-radius: 100px;
          border: 2px solid #020617;
        }
        ::-webkit-scrollbar-thumb:hover { 
          background: #334155; 
        }

        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
        
        @keyframes bounce-short {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .animate-bounce-short {
          animation: bounce-short 1.5s infinite ease-in-out;
        }

        /* Support for RTL and LTR smoothly */
        .rtl { direction: rtl; }
        .ltr { direction: ltr; }
      `}</style>
    </div>
  );
};

export default App;
