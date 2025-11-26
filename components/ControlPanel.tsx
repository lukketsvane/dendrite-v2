import React, { useState } from 'react';
import { PuzzleConfig } from '../utils/puzzle-logic';
import { Trash2, Eye, EyeOff, Shuffle, Download, RefreshCw, Moon, Sun, ChevronRight, ChevronDown, Sparkles } from 'lucide-react';

interface ControlPanelProps {
  config: PuzzleConfig;
  onChange: (newConfig: Partial<PuzzleConfig>) => void;
  onGenerateTexture: () => void;
  onClearTexture: () => void;
  isGeneratingTexture: boolean;
  hasTexture: boolean;
  showColors: boolean;
  onToggleColors: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onRegenerate: () => void;
  onRandomize: () => void;
  onDownload: () => void;
}

// Helper for High Contrast Input Rendering (Defined outside to prevent re-render focus loss)
const RangeInput = ({ label, value, min, max, step, suffix, onChangeVal, isDarkMode }: any) => (
  <div className="mb-4">
    <div className="flex justify-between mb-2 items-end">
      <label className={`text-xs font-mono uppercase tracking-wider ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{label}</label>
      <span className="text-xs font-mono">{value}{suffix}</span>
    </div>
    <div className="relative h-6 flex items-center">
      <input 
        type="range" 
        min={min} 
        max={max} 
        step={step || 1}
        value={value}
        onChange={(e) => onChangeVal(Number(e.target.value))}
        className="w-full z-10"
      />
      {/* Track Line Visualization */}
      <div className={`absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'}`}></div>
    </div>
  </div>
);

export const ControlPanel: React.FC<ControlPanelProps> = ({ 
  config, 
  onChange, 
  onGenerateTexture, 
  onClearTexture,
  isGeneratingTexture,
  hasTexture,
  showColors,
  onToggleColors,
  isDarkMode,
  onToggleDarkMode,
  onRegenerate,
  onRandomize,
  onDownload
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);

  return (
    <div className={`flex flex-col min-h-full ${isDarkMode ? 'text-white' : 'text-black'}`}>
      
      {/* 1. Configuration Section (Collapsed by Default) */}
      <div className={`border mb-6 ${isDarkMode ? 'border-white' : 'border-black'}`}>
        <button 
          onClick={() => setIsSettingsOpen(!isSettingsOpen)}
          className={`w-full flex items-center justify-between p-3 font-mono text-sm uppercase font-bold hover:opacity-80 transition-opacity ${isDarkMode ? 'bg-white text-black' : 'bg-black text-white'}`}
        >
          <span>System Parameters</span>
          {isSettingsOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>

        {isSettingsOpen && (
          <div className="p-4 space-y-6 animate-in slide-in-from-top-2 duration-200">
             {/* Topology */}
             <div>
                <h3 className="text-[10px] font-mono uppercase opacity-50 mb-4 border-b border-dashed border-gray-500 pb-1">Topology</h3>
                <RangeInput label="Count" value={config.cellCount} min={20} max={600} isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ cellCount: v })} />
                <RangeInput label="Relaxation" value={config.relaxationIterations} min={0} max={10} isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ relaxationIterations: v })} />
             </div>

             {/* Dendrite */}
             <div>
                <h3 className="text-[10px] font-mono uppercase opacity-50 mb-4 border-b border-dashed border-gray-500 pb-1">Growth</h3>
                <RangeInput label="Amplitude" value={config.edgeAmplitude} min={0} max={100} isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ edgeAmplitude: v })} />
                <RangeInput label="Frequency" value={config.edgeFrequency} min={0.1} max={5} step={0.1} isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ edgeFrequency: v })} />
                <RangeInput label="Complexity" value={config.edgeComplexity} min={1} max={10} isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ edgeComplexity: v })} />
                <RangeInput label="Chaos" value={config.chaos} min={0} max={1} step={0.05} isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ chaos: v })} />
             </div>

             {/* Aesthetics */}
             <div>
                <h3 className="text-[10px] font-mono uppercase opacity-50 mb-4 border-b border-dashed border-gray-500 pb-1">Render</h3>
                <RangeInput label="Gap Size" value={config.spacing} min={0} max={5} step={0.1} suffix="px" isDarkMode={isDarkMode} onChangeVal={(v: number) => onChange({ spacing: v })} />
                
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs font-mono uppercase">Colors</span>
                  <button onClick={onToggleColors} className={`p-2 border ${isDarkMode ? 'border-white hover:bg-white hover:text-black' : 'border-black hover:bg-black hover:text-white'} transition-colors`}>
                    {showColors ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs font-mono uppercase">Dark Mode</span>
                  <button onClick={onToggleDarkMode} className={`p-2 border ${isDarkMode ? 'border-white hover:bg-white hover:text-black' : 'border-black hover:bg-black hover:text-white'} transition-colors`}>
                    {isDarkMode ? <Moon size={16} /> : <Sun size={16} />}
                  </button>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* 2. AI Section (Collapsed by Default) */}
      <div className={`border mb-auto ${isDarkMode ? 'border-white' : 'border-black'}`}>
        <button 
          onClick={() => setIsAIOpen(!isAIOpen)}
          className={`w-full flex items-center justify-between p-3 font-mono text-sm uppercase font-bold hover:opacity-80 transition-opacity border-b ${isDarkMode ? 'border-white' : 'border-black'}`}
        >
          <div className="flex items-center gap-2">
            <Sparkles size={14} />
            <span>Neural Texture</span>
          </div>
          {isAIOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
        
        {isAIOpen && (
          <div className="p-4 space-y-4">
            <textarea
              value={config.texturePrompt}
              onChange={(e) => onChange({ texturePrompt: e.target.value })}
              placeholder="Describe texture..."
              className={`w-full p-3 text-sm font-mono focus:outline-none border bg-transparent resize-none h-24 ${isDarkMode ? 'border-white placeholder-gray-600' : 'border-black placeholder-gray-400'}`}
            />
            
            <div className="flex gap-2">
              <button 
                onClick={onGenerateTexture}
                disabled={isGeneratingTexture || !config.texturePrompt.trim()}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-xs font-mono uppercase font-bold border transition-all 
                  ${isGeneratingTexture 
                    ? 'opacity-50 cursor-wait' 
                    : isDarkMode 
                      ? 'border-white hover:bg-white hover:text-black' 
                      : 'border-black hover:bg-black hover:text-white'}`}
              >
                {isGeneratingTexture ? 'Processing...' : 'Generate [4K]'}
              </button>
              
              {hasTexture && (
                <button
                  onClick={onClearTexture}
                  className={`px-3 border ${isDarkMode ? 'border-white hover:bg-red-900' : 'border-black hover:bg-red-100'}`}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Bottom Controls (Always Visible on Desktop) */}
      <div className="mt-8 space-y-3 pt-6 border-t border-dashed border-gray-600">
          <div className="grid grid-cols-2 gap-3">
             <button 
                onClick={onRegenerate}
                className={`flex items-center justify-center gap-2 py-3 border text-xs font-mono uppercase font-bold transition-all ${isDarkMode ? 'border-white hover:bg-white hover:text-black' : 'border-black hover:bg-black hover:text-white'}`}
                title="Shortcut: R"
              >
                <RefreshCw size={14} />
                <span>Regen</span>
              </button>
              <button 
                onClick={onRandomize}
                className={`flex items-center justify-center gap-2 py-3 border text-xs font-mono uppercase font-bold transition-all ${isDarkMode ? 'border-white hover:bg-white hover:text-black' : 'border-black hover:bg-black hover:text-white'}`}
                title="Shortcut: X"
              >
                <Shuffle size={14} />
                <span>Rand</span>
              </button>
          </div>

          <button 
            onClick={onDownload}
            className={`w-full flex items-center justify-center gap-2 py-4 border text-xs font-mono uppercase font-bold transition-all ${isDarkMode ? 'bg-white text-black border-white hover:bg-gray-200' : 'bg-black text-white border-black hover:bg-gray-800'}`}
          >
            <Download size={16} />
            <span>Download SVG</span>
          </button>
      </div>

    </div>
  );
};