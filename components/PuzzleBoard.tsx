import React, { useMemo } from 'react';
import { PuzzleData, PuzzleConfig, PALETTE } from '../utils/puzzle-logic';

interface PuzzleBoardProps {
  data: PuzzleData;
  width: number;
  height: number;
  config: PuzzleConfig;
  backgroundImage?: string | null;
  showColors: boolean;
  onPieceClick: (id: number) => void;
  isDarkMode?: boolean;
}

export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({ 
  data, 
  width, 
  height, 
  config, 
  backgroundImage, 
  showColors,
  onPieceClick,
  isDarkMode = false
}) => {
  
  const pieceElements = useMemo(() => {
    return data.pieces.map((piece) => {
      const fillColor = showColors ? piece.color : 'transparent';
      const isShowingImage = backgroundImage && !showColors;
      
      // Stroke Logic for High Contrast
      let strokeColor;
      if (isShowingImage) {
        // If image is showing, stroke needs to contrast with image.
        // A semi-transparent white or black usually works best depending on image brightness.
        // For a dark mode high contrast theme, white lines often look "techy".
        strokeColor = 'rgba(255,255,255,0.4)';
      } else {
         // If showing vector colors
         if (isDarkMode) {
            // In high contrast dark mode, if pieces are colored, a white outline pops.
            strokeColor = PALETTE.lineDark;
         } else {
            strokeColor = PALETTE.line;
         }
      }

      return (
        <path
          key={piece.id}
          d={piece.path}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={config.spacing > 0 ? config.spacing : 1}
          strokeLinejoin="round"
          onClick={() => onPieceClick(piece.id)}
          className="transition-opacity duration-200 hover:opacity-80 cursor-pointer"
          vectorEffect="non-scaling-stroke" 
        />
      );
    });
  }, [data, config.spacing, backgroundImage, showColors, onPieceClick, isDarkMode]);

  return (
    <div className={`w-full h-full flex items-center justify-center p-4 md:p-10 ${isDarkMode ? 'bg-black' : 'bg-gray-100'}`}>
      <svg 
        id="puzzle-svg"
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: '100%', maxHeight: '85vh', maxWidth: '100%' }}
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
        className={`shadow-2xl ${isDarkMode ? 'bg-black shadow-white/10' : 'bg-white'}`}
      >
        <defs>
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" result="noise"/>
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.05 0" in="noise" result="coloredNoise"/>
            <feComposite operator="in" in="coloredNoise" in2="SourceGraphic" result="composite"/>
            <feBlend mode="multiply" in="composite" in2="SourceGraphic"/>
          </filter>
        </defs>
        
        {/* Background Layer */}
        {backgroundImage ? (
          <image 
            href={backgroundImage} 
            x="0" 
            y="0" 
            width={width} 
            height={height} 
            preserveAspectRatio="none" 
          />
        ) : (
           // Vector Background
           // In Dark Mode High Contrast, if colors are OFF, we might want a black bg.
           // If colors are ON, we use the puzzle colors.
           // If showColors is false and no bg image, we show wireframe.
           !showColors && !backgroundImage ? (
             <rect width="100%" height="100%" fill={isDarkMode ? '#000000' : '#ffffff'} />
           ) : (
             <rect width="100%" height="100%" fill={isDarkMode ? '#000000' : '#ffffff'} />
           )
        )}
        
        {/* Pieces Layer */}
        <g filter={(!backgroundImage && showColors && !isDarkMode) ? "url(#grain)" : undefined}>
          {pieceElements}
        </g>
      </svg>
    </div>
  );
};