import React, { useState } from 'react';
import Upload from './components/Upload';
import PDFViewer from './components/PDFViewer';
import ControlPanel from './components/ControlPanel';

function App() {
  const [currentFile, setCurrentFile] = useState(null);
  const [comparisonFile, setComparisonFile] = useState(null);

  return (
    <div className="min-h-screen bg-dark text-white font-sans overflow-hidden relative selection:bg-primary selection:text-white">
      {/* Animated Gradient Background */}
      <div className="fixed inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] animate-float opacity-60"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-secondary/20 rounded-full blur-[120px] animate-float opacity-60" style={{ animationDelay: '-3s' }}></div>
        <div className="absolute top-[20%] right-[20%] w-[30%] h-[30%] bg-purple-500/20 rounded-full blur-[100px] animate-pulse-slow opacity-40"></div>
      </div>

      {/* Main Container */}
      <div className={`relative z-10 flex flex-col h-screen mx-auto p-4 md:p-6 lg:p-8 ${comparisonFile ? 'max-w-full' : 'max-w-[1600px]'}`}>

        {/* Header */}
        <header className="flex items-center justify-between mb-8 px-4 py-3 glass-panel rounded-2xl animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl shadow-lg">
              <span className="text-xl">📄</span>
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-400 to-secondary tracking-tight">
              TranslatorAI
            </h1>
          </div>

          <div className="flex gap-4">
            {comparisonFile && (
              <button
                onClick={() => setComparisonFile(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-white/10 hover:bg-white/20 transition-colors rounded-lg border border-white/10"
              >
                Exit Comparison
              </button>
            )}
            {currentFile && (
              <button
                onClick={() => { setCurrentFile(null); setComparisonFile(null); }}
                className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors hover:bg-white/5 rounded-lg border border-transparent hover:border-white/10"
              >
                Upload New File
              </button>
            )}
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 min-h-0 relative">
          {!currentFile ? (
            <div className="h-full flex items-center justify-center animate-slide-up">
              <Upload onUploadSuccess={setCurrentFile} />
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row h-full gap-6 animate-fade-in">
              {/* Original PDF */}
              <div className={`${comparisonFile ? 'flex-1' : 'flex-[3]'} h-full min-h-0 relative group`}>
                {comparisonFile && <div className="absolute top-2 left-2 z-20 bg-black/60 backdrop-blur text-white px-3 py-1 rounded-full text-sm font-medium border border-white/10">Original</div>}
                <PDFViewer filename={currentFile} />
              </div>

              {/* Comparison (Translated) PDF */}
              {comparisonFile && (
                <div className="flex-1 h-full min-h-0 relative">
                  <div className="absolute top-2 left-2 z-20 bg-primary/80 backdrop-blur text-white px-3 py-1 rounded-full text-sm font-medium border border-white/10">Translated</div>
                  <PDFViewer filename={comparisonFile} />
                </div>
              )}

              {/* Control Panel */}
              <div className={`${comparisonFile ? 'flex-1' : 'flex-[2]'} h-full min-h-0 transition-all duration-500`}>
                <ControlPanel
                  filename={currentFile}
                  onFileChange={setCurrentFile}
                  onCompare={setComparisonFile}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

