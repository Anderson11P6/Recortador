import { motion } from 'framer-motion'

const tabs = [
  { id: 'converter', label: 'YouTube to MP3', icon: '🎵' },
  { id: 'trimmer', label: 'Audio Trimmer', icon: '✂️' },
  { id: 'clipper', label: 'YouTube Clipper', icon: '🎬' },
]

function Navbar({ activeTab, setActiveTab }) {
  return (
    <nav className="glassmorphism sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between py-4">
          <motion.div 
            className="flex items-center gap-3 mb-4 md:mb-0"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-cyan-500 flex items-center justify-center neon-glow-pink">
              <span className="text-xl">🎧</span>
            </div>
            <h1 className="font-cyber text-xl md:text-2xl font-bold gradient-text">
              AudioForge
            </h1>
          </motion.div>

          <div className="flex flex-wrap justify-center gap-2">
            {tabs.map((tab, index) => (
              <motion.button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 md:px-6 md:py-3 rounded-xl font-medium text-sm md:text-base transition-all duration-300 ${
                  activeTab === tab.id
                    ? 'text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {activeTab === tab.id && (
                  <motion.div
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-pink-500/20 to-cyan-500/20 border border-cyan-500/30"
                    layoutId="activeTab"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <span className="hidden sm:inline">{tab.icon}</span>
                  {tab.label}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
