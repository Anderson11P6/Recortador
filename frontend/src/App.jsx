import { useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from './components/Navbar'
import YouTubeConverter from './components/YouTubeConverter'
import AudioTrimmer from './components/AudioTrimmer'
import YouTubeClipper from './components/YouTubeClipper'
import './index.css'

function App() {
  const [activeTab, setActiveTab] = useState('converter')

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
    <div className="min-h-screen relative">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[100px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-pink-600/10 rounded-full blur-[120px]"></div>
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgba(15, 15, 25, 0.9)',
            color: '#e2e8f0',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(10px)',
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

      <div className="relative z-10">
        <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <main className="container mx-auto px-4 py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

export default App
