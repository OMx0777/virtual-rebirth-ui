import React, { useRef, useState, Suspense, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, ContactShadows } from '@react-three/drei';

// --- THE NATIVE MATRIX RAIN COMPONENT (ZERO DEPENDENCIES) ---
const MatrixRain = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // The classic Matrix character set
    const characters = 'ॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐॐ69@#$%^&*アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブヅプエェケセテネヘメレゲゼデベペオォコソトノホモヨョロゴゾドボポヴッン';
    const fontSize = 14;
    const columns = canvas.width / fontSize;

    const drops = [];
    for (let x = 0; x < columns; x++) {
      drops[x] = 1;
    }

    const draw = () => {
      // Translucent black background to create the "trail" effect
      ctx.fillStyle = 'rgba(2, 2, 2, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Hacker Green text
      ctx.fillStyle = '#00ff04';
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = characters.charAt(Math.floor(Math.random() * characters.length));
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    const interval = setInterval(draw, 33); // 30fps for that classic terminal feel

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0 opacity-80 pointer-events-none" />;
};

// --- THE 3D AVATAR COMPONENT ---
function CyberTwin({ audioData }) {
  const { scene } = useGLTF('/om_avatar.glb'); 

  useFrame((state, delta) => {
    scene.rotation.y += delta * 0.3; 

    scene.traverse((child) => {
      if (child.isMesh && child.morphTargetDictionary) {
        const mouthIndex = child.morphTargetDictionary['jawOpen'] || 
                           child.morphTargetDictionary['mouthOpen'] || 
                           child.morphTargetDictionary['aa'];

        if (mouthIndex !== undefined) {
          const targetValue = Math.min((audioData / 255) * 1.5, 1.0);
          child.morphTargetInfluences[mouthIndex] += 
            (targetValue - child.morphTargetInfluences[mouthIndex]) * 0.2;
        }
      }
    });
  });

  return (
    <primitive object={scene} position={[0.7, -0.2, -0.7]} scale={1.4} />
  );
}

// --- THE MAIN DASHBOARD ---
export default function App() {
  const [audioVolume, setAudioVolume] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [inputText, setInputText] = useState("");
  const [chatLog, setChatLog] = useState([
    { sender: "System", text: "CONNECTION SECURE. NEURAL LINK ESTABLISHED." }
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const chatEndRef = useRef(null);

  const audioContextRef = useRef(null);
  const analyzerRef = useRef(null);
  const sourceRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || isThinking) return;

    const userMsg = inputText;
    setInputText("");
    setChatLog(prev => [...prev, { sender: "Om", text: userMsg }]);
    setIsThinking(true);

    try {
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg })
      });
      
      const data = await response.json();
      setChatLog(prev => [...prev, { sender: "Twin", text: data.reply }]);
      playAudio(data.audio_url);
      
    } catch (error) {
      console.error("Link severed:", error);
      setChatLog(prev => [...prev, { sender: "System", text: "[!] FATAL ERROR: BRAIN API DISCONNECTED." }]);
    } finally {
      setIsThinking(false);
    }
  };

  const playAudio = (audioUrl) => {
    const audio = new Audio(`${audioUrl}?t=${new Date().getTime()}`);
    audio.crossOrigin = "anonymous"; 
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    analyzerRef.current = audioContextRef.current.createAnalyser();
    analyzerRef.current.fftSize = 256;
    sourceRef.current = audioContextRef.current.createMediaElementSource(audio);
    sourceRef.current.connect(analyzerRef.current);
    analyzerRef.current.connect(audioContextRef.current.destination);

    const dataArray = new Uint8Array(analyzerRef.current.frequencyBinCount);

    const updateVolume = () => {
      analyzerRef.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((acc, val) => acc + val, 0) / dataArray.length;
      setAudioVolume(average);
      
      if (!audio.paused) {
        requestAnimationFrame(updateVolume);
      } else {
        setAudioVolume(0); 
      }
    };

    audio.play();
    setIsListening(true);
    updateVolume();
    
    audio.onended = () => {
      setIsListening(false);
      sourceRef.current.disconnect();
    };
  };

  return (
    <div className="w-full h-screen bg-[#020202] relative overflow-hidden font-mono text-gray-200 selection:bg-white/20">
      
      {/* 1. MATRIX RAIN BACKGROUND (Bottom Layer) */}
      <MatrixRain />
      
      {/* 2. 3D AVATAR CANVAS (Middle Layer) */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <Canvas camera={{ position: [0, 0, 4], fov: 45 }}>
          <ambientLight intensity={1.5} color="#ffffff" />
          <directionalLight position={[0, 2, 5]} intensity={3} color="#ffffff" />
          <spotLight position={[5, 5, -5]} angle={0.5} penumbra={1} intensity={4} color="#e2e8f0" />
          <spotLight position={[-5, 5, -5]} angle={0.5} penumbra={1} intensity={4} color="#94a3b8" />
          <pointLight position={[0, -2, 2]} intensity={2} color="#ffffff" />
          
          <Suspense fallback={null}>
            <group position={[0, 0, 0]}>
              <CyberTwin audioData={audioVolume} />
            </group>
          </Suspense>
          
          <OrbitControls enableZoom={true} enablePan={false} />
          
          {/*<ContactShadows position={[-0.6, -2.9, -0.7]} opacity={0.5} scale={10} blur={2.5} far={4} color="#ffffff" />*/}
        </Canvas>
      </div>

      {/* 3. CINEMATIC VIGNETTE */}
      <div className="absolute inset-0 z-20 pointer-events-none shadow-[inset_0_0_200px_rgba(0,0,0,0.95)]" />

      {/* 4. MAIN UI LAYOUT - NAKED GLASSMORPHISM (Top Layer) */}
      <div className="absolute inset-0 z-30 pointer-events-none flex p-10">
        
        <div className="w-full max-w-lg h-full flex flex-col gap-6 pointer-events-auto">
          
          <div className="bg-black/20 backdrop-blur-2xl border border-white/10 p-6 rounded-2xl shadow-2xl flex justify-between items-center">
            <div>
              <h1 className="font-light text-2xl tracking-[0.3em] text-white">REBIRTH</h1>
              <p className="text-[10px] tracking-[0.2em] text-white/40 mt-1 uppercase">v1.0.5 // Local Matrix</p>
            </div>
            
            <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/5">
              <div className={`w-2 h-2 rounded-full ${
                isThinking ? 'bg-white animate-pulse' : 
                (isListening ? 'bg-green-400 animate-pulse shadow-[0_0_8px_#4ade80]' : 'bg-white/30')
              }`} />
              <p className="text-[10px] tracking-widest uppercase text-white/60">
                {isThinking ? 'Processing' : (isListening ? 'Vocalizing' : 'Standby')}
              </p>
            </div>
          </div>

          <div className="flex-1 flex flex-col bg-black/20 backdrop-blur-2xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
            
            <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-8 scrollbar-hide">
              {chatLog.map((msg, idx) => (
                <div key={idx} className={`flex flex-col ${msg.sender === 'Om' ? 'items-end' : 'items-start'}`}>
                  
                  <span className="text-[9px] tracking-[0.3em] uppercase opacity-30 mb-2">
                    {msg.sender === 'System' ? 'SYS_PROC' : (msg.sender === 'Om' ? 'USER_INPUT' : 'TWIN_OUTPUT')}
                  </span>
                  
                  <div className={`text-sm leading-relaxed ${
                    msg.sender === 'System' 
                      ? 'text-white/30 tracking-widest' 
                      : msg.sender === 'Om' 
                        ? 'text-white/70 max-w-[85%] text-right' 
                        : 'text-white max-w-[90%] border-l border-white/20 pl-5 py-1 bg-gradient-to-r from-white/5 to-transparent'
                  }`}>
                    {msg.text}
                  </div>

                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-5 border-t border-white/10 bg-black/40">
              <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus-within:border-white/30 focus-within:bg-white/10 transition-all duration-300">
                <span className="text-white/30 text-xs">❯</span>
                <input 
                  type="text" 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={isThinking ? "Awaiting neural generation..." : "Execute command..."}
                  disabled={isThinking}
                  className="flex-1 bg-transparent text-sm text-white focus:outline-none placeholder:text-white/30 disabled:opacity-50"
                />
                <button 
                  type="submit" 
                  disabled={isThinking || !inputText.trim()}
                  className="text-[10px] tracking-[0.2em] font-bold text-white/50 hover:text-white uppercase transition-colors disabled:opacity-30 disabled:hover:text-white/50"
                >
                  {isThinking ? '...' : 'Send'}
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>

    </div>
  );
}