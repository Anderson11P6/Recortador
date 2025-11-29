import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar'
import YouTubeConverter from './components/YouTubeConverter'
import AudioTrimmer from './components/AudioTrimmer'
import YouTubeClipper from './components/YouTubeClipper'
import './index.css'

function App() {
  const [activeTab, setActiveTab] = useState('converter')
  const [performanceMode, setPerformanceMode] = useState(() => {
    const saved = localStorage.getItem('performanceMode')
    return saved ? JSON.parse(saved) : false
  })

  useEffect(() => {
    localStorage.setItem('performanceMode', JSON.stringify(performanceMode))
    if (performanceMode) {
      document.body.classList.add('performance-mode')
    } else {
      document.body.classList.remove('performance-mode')
    }
  }, [performanceMode])

  const renderContent = () => {
    switch (activeTab) {
      case 'converter':
        return <YouTubeConverter />
      case 'trimmer':
        return <AudioTrimmer />
      case 'clipper':
        return <YouTubeClipper />
      default:
        return <YouTubeConverter />
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <button
        onClick={() => setPerformanceMode(!performanceMode)}
        className="fixed top-4 right-4 z-50 px-4 py-2 rounded-lg font-medium transition-all duration-300"
        style={{
          background: performanceMode ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
          border: performanceMode ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)',
          color: performanceMode ? '#22c55e' : '#ef4444'
        }}
        title={performanceMode ? 'Modo Performance Ativo' : 'Ativar Modo Performance'}
      >
        {performanceMode ? '⚡ Performance' : '🎨 Efeitos'}
      </button>

      {!performanceMode && (
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[150px] animate-pulse-slow"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-cyan-600/20 rounded-full blur-[150px] animate-pulse-slow"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-pink-600/10 rounded-full blur-[180px]"></div>
          
          <div 
            className="absolute inset-0 opacity-[0.02]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
              backgroundSize: '40px 40px'
            }}
          ></div>
        </div>
      )}

      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'rgba(10, 10, 20, 0.95)',
            color: '#e2e8f0',
            border: '1px solid rgba(6, 182, 212, 0.3)',
            backdropFilter: 'blur(20px)',
            borderRadius: '12px',
            padding: '16px 24px',
            fontFamily: 'Rajdhani, sans-serif',
            fontSize: '16px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
          },
          success: {
            iconTheme: {
              primary: '#06b6d4',
              secondary: '#0a0a0f',
            },
          },
          error: {
            iconTheme: {
              primary: '#ec4899',
              secondary: '#0a0a0f',
            },
          },
        }}
      />

      <div className="relative z-10 flex flex-col flex-1">
        <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <main className="flex-1 flex items-start justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div className="w-full max-w-4xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 30, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.98 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <footer className="relative z-10 py-6 text-center">
          <p className="text-gray-500 text-sm">
            AudioForge &copy; 2025 &bull; Convert &bull; Trim &bull; Clip
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
