import React, { useState, useEffect } from 'react';
import { Download, RefreshCw, Shuffle, X, Menu, Settings2, Sparkles, ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { PuzzleBoard } from './components/PuzzleBoard';
import { ControlPanel } from './components/ControlPanel';
import { generatePuzzleData, PuzzleData, PuzzleConfig, PALETTE } from './utils/puzzle-logic';

export default function App() {
  const [config, setConfig] = useState<PuzzleConfig>({
    width: 2400,
    height: 1800,
    cellCount: 302,
    relaxationIterations: 3,
    edgeAmplitude: 50,
    edgeComplexity: 6,
    edgeFrequency: 2.5,
    chaos: 0.75,
    seed: Math.random(),
    colorScheme: 'organic',
    spacing: 0.5,
    texturePrompt: 'Organic patterns, wood grain, high contrast, dendrites',
  });

  const [puzzleData, setPuzzleData] = useState<PuzzleData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingTexture, setIsGeneratingTexture] = useState(false);
  const [textureImage, setTextureImage] = useState<string | null>(null);
  const [showColors, setShowColors] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Apply Dark Mode Class
  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      if (e.key.toLowerCase() === 'r') {
        handleRegenerate();
      } else if (e.key.toLowerCase() === 'x') {
        handleRandomizeConfig();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Generation Effect
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    
    const generate = () => {
      setIsGenerating(true);
      setTimeout(() => {
        const data = generatePuzzleData(config);
        setPuzzleData(data);
        setIsGenerating(false);
      }, 10);
    };

    timeoutId = setTimeout(generate, 500);
    return () => clearTimeout(timeoutId);
  }, [
    config.width, 
    config.height, 
    config.cellCount, 
    config.relaxationIterations, 
    config.edgeAmplitude, 
    config.edgeComplexity, 
    config.edgeFrequency, 
    config.chaos,
    config.seed, 
    config.colorScheme
  ]);

  const handleConfigChange = (newConfig: Partial<PuzzleConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  };

  const handleRegenerate = () => {
    setConfig(prev => ({ ...prev, seed: Math.random() }));
  };

  const handleRandomizeConfig = () => {
    setConfig(prev => ({
      ...prev,
      seed: Math.random(),
      cellCount: Math.floor(Math.random() * 300) + 50,
      edgeAmplitude: Math.floor(Math.random() * 80),
      edgeFrequency: Number((Math.random() * 4 + 0.5).toFixed(1)),
      chaos: Number(Math.random().toFixed(2)),
      edgeComplexity: Math.floor(Math.random() * 9) + 1
    }));
  };

  const handlePieceClick = (id: number) => {
    if (!puzzleData) return;
    setPuzzleData(prev => {
      if (!prev) return null;
      const newPieces = prev.pieces.map(p => {
        if (p.id === id) {
          const newType = p.type === 0 ? 1 : 0;
          return {
            ...p,
            type: newType,
            color: newType === 1 ? PALETTE.stain : PALETTE.wood
          };
        }
        return p;
      });
      return { ...prev, pieces: newPieces };
    });
  };

  const handleDownloadSVG = () => {
    if (!puzzleData) return;
    const svgElement = document.getElementById('puzzle-svg');
    if (svgElement) {
      const serializer = new XMLSerializer();
      let source = serializer.serializeToString(svgElement);
      if(!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)){
        source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      
      const blob = new Blob([source], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dendrite-puzzle-cut-file.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleGenerateTexture = async () => {
    if (!process.env.API_KEY) {
      alert("API Key is missing. Please check your environment configuration.");
      return;
    }

    try {
      setIsGeneratingTexture(true);

      const svgElement = document.getElementById('puzzle-svg');
      if (!svgElement) throw new Error("SVG not found");

      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgElement);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      const image = new Image();
      image.src = url;
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = config.width;
      canvas.height = config.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Could not get canvas context");
      
      ctx.fillStyle = '#ffffff'; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0);
      
      const base64DataUrl = canvas.toDataURL('image/jpeg', 0.8);
      const base64Data = base64DataUrl.split(',')[1];

      URL.revokeObjectURL(url);

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
            { text: `${config.texturePrompt}. The input image shows a puzzle layout. Generate a detailed, high-contrast, organic texture. 4k resolution.` }
          ]
        }
      });

      let generatedImageUrl = null;
      if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            generatedImageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (generatedImageUrl) {
        setTextureImage(generatedImageUrl);
        setShowColors(false);
      } else {
        console.warn("No image found in response parts");
      }

    } catch (error) {
      console.error("Texture generation failed:", error);
      alert("Failed to generate texture.");
    } finally {
      setIsGeneratingTexture(false);
    }
  };

  const handleClearTexture = () => {
    setTextureImage(null);
    setShowColors(true);
  };

  // UI Components
  return (
    <div className={`flex flex-col md:flex-row h-screen overflow-hidden ${isDarkMode ? 'bg-black text-white' : 'bg-gray-100 text-gray-900'}`}>
      
      {/* Desktop Sidebar (Fixed Left) */}
      <aside className={`hidden md:flex w-80 flex-col z-20 shadow-xl overflow-hidden border-r ${isDarkMode ? 'bg-black border-white' : 'bg-white border-gray-200'}`}>
        <div className={`p-6 border-b ${isDarkMode ? 'border-white bg-black' : 'border-gray-100 bg-white'}`}>
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold tracking-tight font-mono">Dendrite_OS</h1>
              <p className="text-xs opacity-60 mt-1 font-mono">v2.0 // SYSTEM</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-6">
          <ControlPanel 
            config={config} 
            onChange={handleConfigChange}
            onGenerateTexture={handleGenerateTexture}
            onClearTexture={handleClearTexture}
            isGeneratingTexture={isGeneratingTexture}
            hasTexture={!!textureImage}
            showColors={showColors}
            onToggleColors={() => setShowColors(!showColors)}
            isDarkMode={isDarkMode}
            onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
            onRegenerate={handleRegenerate}
            onRandomize={handleRandomizeConfig}
            onDownload={handleDownloadSVG}
          />
        </div>
      </aside>

      {/* Main Content - Canvas */}
      <main className={`flex-1 relative overflow-hidden flex items-center justify-center p-0 md:p-8 ${isDarkMode ? 'bg-black' : 'bg-gray-50'}`}>
        
        {/* Loading Overlay */}
        {(isGenerating || isGeneratingTexture) && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <div className={`flex items-center gap-3 px-6 py-3 rounded border ${isDarkMode ? 'bg-black border-white text-white' : 'bg-white border-gray-200 text-black'} shadow-lg`}>
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span className="text-sm font-mono uppercase">
                {isGeneratingTexture ? 'DREAMING...' : 'COMPUTING...'}
              </span>
            </div>
          </div>
        )}

        {/* Puzzle Board */}
        <div className="relative w-full h-full flex items-center justify-center">
            {puzzleData && (
              <PuzzleBoard 
                data={puzzleData} 
                width={config.width} 
                height={config.height} 
                config={config} 
                backgroundImage={textureImage}
                showColors={showColors}
                onPieceClick={handlePieceClick}
                isDarkMode={isDarkMode}
              />
            )}
        </div>
      </main>

      {/* Mobile Bottom Bar (Fixed) */}
      <div className={`md:hidden fixed bottom-0 left-0 right-0 z-40 border-t ${isDarkMode ? 'bg-black border-white text-white' : 'bg-white border-gray-200 text-black'}`}>
        {/* Expanded Content */}
        {isMobileMenuOpen && (
          <div className="h-[70vh] overflow-y-auto p-6 border-b border-inherit bg-inherit">
             <ControlPanel 
                config={config} 
                onChange={handleConfigChange}
                onGenerateTexture={handleGenerateTexture}
                onClearTexture={handleClearTexture}
                isGeneratingTexture={isGeneratingTexture}
                hasTexture={!!textureImage}
                showColors={showColors}
                onToggleColors={() => setShowColors(!showColors)}
                isDarkMode={isDarkMode}
                onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
                onRegenerate={handleRegenerate}
                onRandomize={handleRandomizeConfig}
                onDownload={handleDownloadSVG}
              />
          </div>
        )}

        {/* Action Bar */}
        <div className="flex items-center justify-between p-4 bg-inherit">
           <div className="flex items-center gap-4">
              <button onClick={handleRegenerate} className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform">
                <RefreshCw size={20} />
                <span className="text-[10px] font-mono uppercase">Regen</span>
              </button>
              <button onClick={handleRandomizeConfig} className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform">
                <Shuffle size={20} />
                <span className="text-[10px] font-mono uppercase">Rand</span>
              </button>
           </div>

           <button 
             onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
             className={`p-3 rounded-full border ${isDarkMode ? 'border-white bg-white text-black' : 'border-black bg-black text-white'}`}
           >
              {isMobileMenuOpen ? <ChevronDown size={24} /> : <Settings2 size={24} />}
           </button>

           <div className="flex items-center gap-4">
              <button onClick={handleDownloadSVG} className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform">
                <Download size={20} />
                <span className="text-[10px] font-mono uppercase">Save</span>
              </button>
              <button onClick={() => setShowColors(!showColors)} className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform">
                {showColors ? <Eye size={20} /> : <EyeOff size={20} />}
                <span className="text-[10px] font-mono uppercase">View</span>
              </button>
           </div>
        </div>
      </div>
    </div>
  );
}