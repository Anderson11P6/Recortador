import { motion } from 'framer-motion'

const tabs = [
  { id: 'converter', label: 'YouTube to MP3', icon: '🎵', description: 'Convert videos' },
  { id: 'trimmer', label: 'Audio Trimmer', icon: '✂️', description: 'Cut audio files' },
  { id: 'clipper', label: 'YouTube Clipper', icon: '🎬', description: 'Extract clips' },
]

function Navbar({ activeTab, setActiveTab }) {
  return (
    <nav className="relative z-50 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-8">
          <motion.div 
            className="flex items-center gap-4"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 via-purple-500 to-cyan-500 flex items-center justify-center shadow-lg neon-glow-pink">
              <span className="text-2xl">🎧</span>
            </div>
            <div>
              <h1 className="font-cyber text-3xl sm:text-4xl font-bold gradient-text">
                AudioForge
              </h1>
              <p className="text-gray-400 text-sm font-medium">Premium Audio Tools</p>
            </div>
          </motion.div>

          <motion.div 
            className="glassmorphism rounded-2xl p-2 sm:p-3"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {tabs.map((tab, index) => (
                <motion.button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 sm:px-6 py-3 sm:py-4 rounded-xl font-medium transition-all duration-300 min-w-[120px] sm:min-w-[160px] ${
                    activeTab === tab.id
                      ? 'text-white'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: 0.1 + index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {activeTab === tab.id && (
                    <motion.div
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-cyan-500/20 border border-cyan-400/30"
                      layoutId="activeTab"
                      transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
                      style={{
                        boxShadow: '0 0 30px rgba(6, 182, 212, 0.2), inset 0 1px 0 rgba(255,255,255,0.1)'
                      }}
                    />
                  )}
                  <span className="relative z-10 flex flex-col items-center gap-1">
                    <span className="text-xl sm:text-2xl">{tab.icon}</span>
                    <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">{tab.label}</span>
                  </span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
