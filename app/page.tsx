'use client';

import React, { useState, useRef } from 'react';
import { Play, BookOpen, RotateCcw, Sparkles, Save, ArrowRight, X, Volume2, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- Configuración ---

// ¡CAMBIA EL NOMBRE DE TU APP AQUÍ! 👇
const APP_NAME = "LingoPop V1"; 

const LANGUAGES = [
  "English", "Spanish", "Mandarin", "Hindi", "Arabic", 
  "Portuguese", "Bengali", "Russian", "Japanese", "German", "French", "Italian", "Korean"
];

export default function LingoPopDictionary() {
  const [mode, setMode] = useState('search'); // 'search', 'notebook', 'study'
  const [nativeLang, setNativeLang] = useState('English');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [notebook, setNotebook] = useState<any[]>([]);
  const [story, setStory] = useState('');
  
  // --- Manejadores ---

  const handleSearch = async () => {
    if (!input) return;
    setLoading(true);
    setResult(null);
    
    try {
      const response = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'lookup',
          text: input, 
          nativeLang, 
          targetLang 
        }),
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);
      
      // Añadir la palabra misma al objeto de datos para guardarla más fácilmente
      setResult({ ...data, word: input });
    } catch (e) {
      console.error("Error en la búsqueda:", e);
      alert("¡Ups! La IA está tomando una siesta. Revisa tu clave de API o inténtalo de nuevo.");
    }
    
    setLoading(false);
  };

  const generateStory = async () => {
    if (notebook.length === 0) return;
    setLoading(true);
    setStory('');

    try {
      const response = await fetch('/api/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'story',
          words: notebook.map(n => n.word),
          targetLang,
          nativeLang
        }),
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error); // Capturar errores del backend
      setStory(data.story);
    } catch (e) {
      console.error(e);
      alert("No se pudo escribir la historia en este momento. ¡Asegúrate de que tu archivo Backend esté actualizado!");
    }
    setLoading(false);
  };

  const playAudio = (textOrUrl: string, isBase64: boolean = false) => {
    // 1. Detener cualquier audio que esté sonando para evitar caos
    window.speechSynthesis.cancel();

    if (isBase64) {
      // --- AUDIO DE LA IA (La palabra principal) ---
      const audio = new Audio(`data:audio/mp3;base64,${textOrUrl}`);
      // Si la IA también te suena rápida, cambia 1.0 a 0.9
      audio.playbackRate = 1.0; 
      audio.play().catch(e => console.error("Error al reproducir audio", e));
      
    } else {
      // --- AUDIO DEL NAVEGADOR (Las frases de ejemplo) ---
      const utterance = new SpeechSynthesisUtterance(textOrUrl);

      // --- AQUÍ ESTÁ EL TRUCO PARA LA VELOCIDAD ---
      // 0.9 es un poco más lento que normal, pero sin distorsionar tanto como 0.8
      utterance.rate = 0.9; 
      
      // Aseguramos un tono neutral (1 es normal)
      utterance.pitch = 1.0;

      // Mapeo preciso de idiomas para evitar acentos extraños
      const langMap: Record<string, string> = { 
        'Spanish': 'es-MX', 
        'English': 'en-US', 
        'French': 'fr-FR', 
        'German': 'de-DE', 
        'Italian': 'it-IT', 
        'Japanese': 'ja-JP',
        'Mandarin': 'zh-CN', 
        'Russian': 'ru-RU', 
        'Portuguese': 'pt-BR',
        'Korean': 'ko-KR'
      };
      
      utterance.lang = langMap[targetLang] || 'en-US';

      // Intentamos forzar la MEJOR voz disponible (Google o Microsoft suelen ser las mejores)
      const voices = window.speechSynthesis.getVoices();
      
      // Buscamos una voz que coincida con el idioma Y que sea de alta calidad si es posible
      const bestVoice = voices.find(v => 
        v.lang === utterance.lang && (v.name.includes("Google") || v.name.includes("Microsoft") || v.name.includes("Premium"))
      );
      
      // Si encontramos una buena voz, la usamos. Si no, dejamos que el navegador decida (voz de respaldo)
      if (bestVoice) {
         utterance.voice = bestVoice;
      }

      window.speechSynthesis.speak(utterance);
    }
  };

  const saveToNotebook = () => {
    if (result && !notebook.find(n => n.word === result.word)) {
      setNotebook([...notebook, result]);
    }
  };

  // --- Componentes ---

  const ResultCard = ({ data }: { data: any }) => {
    // Estado local para manejar error de imagen
    const [imgError, setImgError] = useState(false);
    // Estado para forzar la recarga de la imagen
    const [retryKey, setRetryKey] = useState(0);

    const handleRetryImage = () => {
      setImgError(false);
      setRetryKey(prev => prev + 1);
    };

    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-xl overflow-hidden mt-6 border-4 border-black"
      >
        {/* Encabezado de Imagen */}
        <div className="h-48 bg-indigo-100 relative overflow-hidden group">
          {!imgError ? (
            <img 
              key={retryKey}
              src={data.imageUrl} 
              alt="Concepto de IA" 
              className="w-full h-full object-cover" 
              onError={() => setImgError(true)}
            />
          ) : (
            // Respaldo si la imagen falla, ahora con botón de reintentar
            <div className="w-full h-full flex flex-col items-center justify-center bg-indigo-50 p-4 text-center">
               <ImageIcon className="w-10 h-10 text-indigo-300 mb-2"/>
               <p className="text-indigo-500 text-sm font-bold mb-1">No se pudo cargar la imagen</p>
               <p className="text-gray-400 text-xs mb-3">Es posible que tu antivirus la esté bloqueando.</p>
               <button 
                onClick={handleRetryImage}
                className="px-4 py-2 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full hover:bg-indigo-200 transition-colors flex items-center gap-2"
               >
                <RefreshCw size={12} /> Reintentar
               </button>
            </div>
          )}
          <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-4 pt-12 pointer-events-none">
            <h2 className="text-4xl font-black text-white tracking-tighter drop-shadow-md">{data.word}</h2>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Definición */}
          <div>
            <span className="text-xs font-bold text-indigo-500 uppercase tracking-wide">Definición</span>
            <p className="text-lg text-gray-800 font-medium leading-relaxed">{data.definition}</p>
          </div>

          {/* Botón de Audio */}
          <button 
            onClick={() => playAudio(data.audioBase64, true)}
            className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-lg uppercase tracking-wide rounded-xl flex items-center justify-center gap-3 transition-transform active:scale-95 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-2 border-black"
          >
            <Volume2 size={24} fill="black" /> Escucharlo
          </button>

          {/* Ejemplos */}
          <div className="bg-gray-50 p-5 rounded-xl border-2 border-dashed border-gray-300">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 block">En Contexto</span>
            <div className="space-y-4">
              {data.examples.map((ex: any, i: number) => (
                <div key={i} className="cursor-pointer group hover:bg-white p-2 rounded-lg transition-colors" onClick={() => playAudio(ex.target)}>
                  <p className="text-indigo-600 font-bold group-hover:underline flex items-center gap-2 text-lg">
                    {ex.target} <span className="text-xs bg-indigo-100 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">🔊</span>
                  </p>
                  <p className="text-gray-500 text-sm font-medium">{ex.native}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Nota de Uso (La parte divertida) */}
          <div className="bg-purple-100 p-5 rounded-xl border-2 border-purple-500 relative mt-4">
            <div className="absolute -top-3 -right-2 bg-purple-500 text-white text-xs font-bold px-3 py-1 -rotate-2 rounded shadow-sm border border-black">
              VIBE CHECK ✨
            </div>
            {/* CORREGIDO: Usamos &quot; en lugar de " */}
            <p className="text-purple-900 text-base font-medium italic">&quot;{data.usage_note}&quot;</p>
          </div>

          <button 
            onClick={saveToNotebook}
            disabled={notebook.some(n => n.word === data.word)}
            className="w-full py-3 bg-black text-white font-bold rounded-xl disabled:bg-gray-200 disabled:text-gray-400 flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors"
          >
            {notebook.some(n => n.word === data.word) ? "¡Guardado en la Libreta!" : <><Save size={18} /> Guardar para después</>}
          </button>
        </div>
      </motion.div>
    );
  };

  const Flashcard = ({ item }: { item: any }) => {
    const [flipped, setFlipped] = useState(false);

    return (
      <div className="perspective-1000 w-full h-96 cursor-pointer group" onClick={() => setFlipped(!flipped)}>
        <motion.div
          className="relative w-full h-full text-center transition-all duration-500 preserve-3d"
          animate={{ rotateY: flipped ? 180 : 0 }}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Frente */}
          <div className="absolute w-full h-full backface-hidden bg-white border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center justify-center p-6 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] transition-shadow">
            <div className="w-32 h-32 mb-6 rounded-full border-4 border-black overflow-hidden bg-indigo-50">
                <img src={item.imageUrl} alt={item.word} className="w-full h-full object-cover" />
            </div>
            <h3 className="text-4xl font-black text-gray-900 mb-2">{item.word}</h3>
            <div className="mt-4 px-3 py-1 bg-gray-100 rounded-full text-xs font-bold text-gray-500 uppercase">Toca para revelar</div>
          </div>

          {/* Dorso */}
          <div 
            className="absolute w-full h-full backface-hidden bg-yellow-300 border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center justify-center p-6 rotate-y-180"
            style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}
          >
            {/* CORREGIDO: Usamos &quot; en lugar de " */}
            <p className="text-xl font-bold text-black mb-4 leading-snug">&quot;{item.definition}&quot;</p>
            <div className="w-16 h-1 bg-black rounded-full mb-4"></div>
            {/* CORREGIDO: Usamos &quot; en lugar de " */}
            <p className="text-sm text-gray-800 italic bg-white/50 p-2 rounded-lg">&quot;{item.examples[0].target}&quot;</p>
          </div>
        </motion.div>
      </div>
    );
  };

  // --- Diseño Principal ---

  return (
    <div className="min-h-screen bg-yellow-50 font-sans text-gray-900 pb-24">
      
      {/* Encabezado */}
      <header className="p-4 px-6 flex justify-between items-center sticky top-0 bg-yellow-50/95 backdrop-blur-md z-50 border-b border-yellow-100">
        <h1 
            className="text-2xl font-black tracking-tighter text-indigo-600 flex items-center gap-2 cursor-pointer"
            onClick={() => setMode('search')}
        >
          {/* Si tienes un logo.png en public, descomenta la siguiente línea */}
          {/* <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" /> */}
          <Sparkles className="fill-yellow-400 text-black w-6 h-6" /> {APP_NAME}
        </h1>
        <div className="flex gap-2">
          <button 
            onClick={() => setMode('notebook')} 
            className={`p-3 rounded-xl transition-all ${mode === 'notebook' ? 'bg-black text-white shadow-lg scale-105' : 'bg-white text-black border-2 border-gray-100'}`}
          >
            <BookOpen size={20}/>
          </button>
          <button 
            onClick={() => setMode('study')} 
            className={`p-3 rounded-xl transition-all ${mode === 'study' ? 'bg-black text-white shadow-lg scale-105' : 'bg-white text-black border-2 border-gray-100'}`}
          >
            <RotateCcw size={20}/>
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 pt-6">
        
        {/* VISTA: BÚSQUEDA */}
        {mode === 'search' && (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Yo hablo</label>
                    <select 
                    value={nativeLang} onChange={(e) => setNativeLang(e.target.value)}
                    className="w-full p-2 bg-gray-50 rounded-lg font-bold text-sm outline-none border border-transparent focus:border-indigo-500 focus:bg-white transition-all"
                    >
                    {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                    </select>
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Estoy aprendiendo</label>
                    <select 
                    value={targetLang} onChange={(e) => setTargetLang(e.target.value)}
                    className="w-full p-2 bg-indigo-50 rounded-lg text-indigo-700 font-bold text-sm outline-none border border-transparent focus:border-indigo-500 focus:bg-white transition-all"
                    >
                    {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                    </select>
                </div>
                </div>
            </div>

            {/* Área de Entrada */}
            <div className="relative group">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Escribe una palabra..."
                className="w-full p-5 pr-14 text-xl font-bold rounded-2xl border-2 border-gray-200 focus:border-black focus:ring-4 focus:ring-black/5 outline-none shadow-sm transition-all placeholder:text-gray-300"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button 
                onClick={handleSearch}
                disabled={loading}
                className="absolute right-3 top-3 bottom-3 bg-black hover:bg-gray-800 disabled:bg-gray-300 text-white p-3 rounded-xl transition-all active:scale-90"
              >
                {loading ? <div className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full"/> : <ArrowRight size={20} />}
              </button>
            </div>

            {/* Estado de Carga */}
            {loading && (
                <motion.div 
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} 
                  className="py-20 text-center space-y-4"
                >
                    <div className="inline-block relative">
                        <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center text-2xl animate-pulse">✨</div>
                    </div>
                  <p className="font-bold text-indigo-400 animate-pulse">Cocinando algo de conocimiento...</p>
                </motion.div>
            )}

            {/* Visualización del Resultado */}
            <AnimatePresence>
              {result && !loading && <ResultCard data={result} />}
            </AnimatePresence>
          </div>
        )}

        {/* VISTA: LIBRETA */}
        {mode === 'notebook' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-black">Libreta</h2>
              <span className="bg-black text-white px-3 py-1 rounded-full text-sm font-bold">{notebook.length} palabras</span>
            </div>
            
            {notebook.length === 0 ? (
              <div className="text-center py-20 opacity-50 border-2 border-dashed border-gray-300 rounded-3xl">
                <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="font-bold text-gray-400">¡Tu libreta está vacía!</p>
                <button onClick={() => setMode('search')} className="text-indigo-600 font-bold mt-2 hover:underline">Ve a buscar algo</button>
              </div>
            ) : (
              <>
                <div className="bg-white rounded-3xl p-2 shadow-sm border border-gray-100 space-y-2">
                  {notebook.map((item, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-2xl flex justify-between items-center group hover:bg-indigo-50 transition-colors">
                      <div>
                        <span className="font-black text-xl text-gray-800">{item.word}</span>
                        <span className="text-xs text-gray-500 ml-1 font-medium bg-white px-2 py-1 rounded-md border border-gray-100">
                             {item.definition.substring(0, 30)}...
                        </span>
                      </div>
                      <button onClick={() => playAudio(item.audioBase64, true)} className="p-3 bg-white rounded-xl shadow-sm hover:scale-110 transition-transform">🔊</button>
                    </div>
                  ))}
                </div>

                {/* Generador de Historias de IA */}
                <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden">
                  <Sparkles className="absolute -top-6 -right-6 text-indigo-400 opacity-30 w-40 h-40 rotate-12" />
                  
                  <div className="relative z-10">
                    <h3 className="font-black text-2xl mb-2">Generador de Historias de Memoria</h3>
                    <p className="text-indigo-200 text-sm mb-6 leading-relaxed">
                        Tomaré tus {notebook.length} palabras guardadas y las mezclaré en una historia loca para ayudarte a memorizarlas.
                    </p>
                    
                    {story && (
                        <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            className="bg-white text-indigo-900 p-6 rounded-2xl text-md leading-relaxed mb-6 font-medium shadow-lg"
                        >
                        {story}
                        </motion.div>
                    )}

                    <button 
                        onClick={generateStory} 
                        disabled={loading}
                        className="w-full bg-yellow-400 text-black font-black uppercase tracking-wider py-4 rounded-xl hover:bg-yellow-300 transition-colors shadow-lg active:translate-y-1"
                    >
                        {loading ? "Escribiendo Historia..." : "Generar Historia"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* VISTA: ESTUDIO */}
        {mode === 'study' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-black">Tarjetas de Memoria</h2>
              <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">Modo de Repaso</span>
            </div>

            {notebook.length === 0 ? (
               <div className="text-center py-20 opacity-50">¡Añade palabras a tu libreta primero!</div>
            ) : (
              <div className="space-y-8 mt-4 pb-20">
                {notebook.map((item, idx) => (
                  <Flashcard key={idx} item={item} />
                ))}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}