import { useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import toast from 'react-hot-toast'

function YouTubeConverter() {
  const [url, setUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [taskId, setTaskId] = useState(null)

  const handleConvert = async () => {
    if (!url.trim()) {
      toast.error('Please enter a YouTube URL')
      return
    }

    setIsLoading(true)
    setProgress(0)
    setStatus('Starting conversion...')

    try {
      const response = await axios.post('/api/convert', { url })
      const { task_id } = response.data
      setTaskId(task_id)

      const pollProgress = async () => {
        try {
          const progressRes = await axios.get(`/api/progress/${task_id}`)
          const data = progressRes.data

          setProgress(data.progress)
          
          switch (data.status) {
            case 'fetching':
              setStatus('Fetching video information...')
              break
            case 'downloading':
              setStatus('Downloading audio...')
              break
            case 'converting':
              setStatus('Converting to MP3 (320kbps)...')
              break
            case 'complete':
              setStatus('Conversion complete!')
              toast.success('Conversion complete! Starting download...')
              
              const link = document.createElement('a')
              link.href = `/api/download/${task_id}`
              link.download = data.filename || 'audio.mp3'
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
              
              setIsLoading(false)
              setProgress(100)
              return
            case 'error':
              toast.error(data.error || 'Conversion failed')
              setIsLoading(false)
              setProgress(0)
              setStatus('')
              return
            default:
              setStatus('Processing...')
          }

          setTimeout(pollProgress, 1000)
        } catch (error) {
          toast.error('Failed to get progress')
          setIsLoading(false)
        }
      }

      pollProgress()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to start conversion')
      setIsLoading(false)
      setProgress(0)
      setStatus('')
    }
  }

  return (
    <motion.div
      className="glassmorphism card-glow rounded-3xl p-6 sm:p-8 lg:p-10"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-pink-500/20 to-cyan-500/20 mb-6 border border-pink-500/20">
          <span className="text-4xl">🎵</span>
        </div>
        <h2 className="font-cyber text-2xl sm:text-3xl lg:text-4xl font-bold gradient-text mb-3">
          YouTube to MP3
        </h2>
        <p className="text-gray-400 text-lg max-w-md mx-auto">
          Convert any YouTube video to high-quality 320kbps MP3
        </p>
      </div>

      <div className="space-y-8">
        <div className="relative">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste YouTube URL here..."
            className="input-cyber pr-14"
            disabled={isLoading}
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-2xl opacity-50">
            🔗
          </div>
        </div>

        {isLoading && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="glassmorphism-light rounded-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <span className="text-gray-300 font-medium">{status}</span>
              <span className="font-cyber text-cyan-400 font-bold text-lg">{progress}%</span>
            </div>
            <div className="h-4 bg-gray-800/50 rounded-full overflow-hidden">
              <motion.div
                className="h-full progress-bar rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </motion.div>
        )}

        <motion.button
          onClick={handleConvert}
          disabled={isLoading || !url.trim()}
          className="btn-primary w-full text-lg"
          whileHover={!isLoading && url.trim() ? { scale: 1.02 } : {}}
          whileTap={!isLoading && url.trim() ? { scale: 0.98 } : {}}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-3">
              <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Converting...
            </span>
          ) : (
            <>
              <span>⚡</span>
              Convert & Download
            </>
          )}
        </motion.button>

        <div className="divider"></div>

        <div className="info-card">
          <h3 className="section-title flex items-center gap-2">
            <span>✓</span> Supported formats
          </h3>
          <div className="grid grid-cols-2 gap-3 text-gray-300">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Standard YouTube videos
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-pink-400"></span>
              YouTube Music tracks
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-400"></span>
              YouTube Shorts
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Playlists (first video)
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default YouTubeConverter
