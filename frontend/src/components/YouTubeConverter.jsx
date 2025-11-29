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
    <div className="max-w-2xl mx-auto">
      <motion.div
        className="glassmorphism rounded-2xl p-8"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center mb-8">
          <h2 className="font-cyber text-3xl font-bold gradient-text mb-2">
            YouTube to MP3
          </h2>
          <p className="text-gray-400">
            Convert any YouTube video to high-quality 320kbps MP3
          </p>
        </div>

        <div className="space-y-6">
          <div className="relative">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste YouTube URL here..."
              className="w-full px-6 py-4 rounded-xl input-cyber text-lg placeholder-gray-500"
              disabled={isLoading}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl">
              🎵
            </div>
          </div>

          {isLoading && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-3"
            >
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">{status}</span>
                <span className="text-cyan-400 font-medium">{progress}%</span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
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
            className={`w-full py-4 rounded-xl font-cyber font-bold text-lg btn-cyber ${
              isLoading || !url.trim()
                ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                : 'bg-gradient-to-r from-pink-500 to-cyan-500 hover:from-pink-600 hover:to-cyan-600 text-white neon-glow-pink'
            }`}
            whileHover={!isLoading && url.trim() ? { scale: 1.02 } : {}}
            whileTap={!isLoading && url.trim() ? { scale: 0.98 } : {}}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Converting...
              </span>
            ) : (
              'Convert & Download'
            )}
          </motion.button>
        </div>

        <div className="mt-8 p-4 glassmorphism-light rounded-xl">
          <h3 className="text-sm font-semibold text-cyan-400 mb-2">Supported formats:</h3>
          <ul className="text-sm text-gray-400 space-y-1">
            <li>• Standard YouTube videos</li>
            <li>• YouTube Music tracks</li>
            <li>• YouTube Shorts</li>
            <li>• Playlists (first video)</li>
          </ul>
        </div>
      </motion.div>
    </div>
  )
}

export default YouTubeConverter
