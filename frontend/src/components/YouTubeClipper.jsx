import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import WaveSurfer from 'wavesurfer.js'
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js'
import axios from 'axios'
import toast from 'react-hot-toast'

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

function parseTime(timeStr) {
  const parts = timeStr.split(':')
  if (parts.length === 2) {
    const [mins, secs] = parts
    return parseInt(mins) * 60 + parseInt(secs)
  }
  if (parts.length === 3) {
    const [hours, mins, secs] = parts
    return parseInt(hours) * 3600 + parseInt(mins) * 60 + parseInt(secs)
  }
  return 0
}

function YouTubeClipper() {
  const [url, setUrl] = useState('')
  const [videoInfo, setVideoInfo] = useState(null)
  const [isLoadingInfo, setIsLoadingInfo] = useState(false)
  const [isLoadingAudio, setIsLoadingAudio] = useState(false)
  const [audioFileId, setAudioFileId] = useState(null)
  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isClipping, setIsClipping] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')

  const waveformRef = useRef(null)
  const wavesurferRef = useRef(null)
  const regionsRef = useRef(null)
  const activeRegionRef = useRef(null)

  const handleFetchInfo = async () => {
    if (!url.trim()) {
      toast.error('Please enter a YouTube URL')
      return
    }

    setIsLoadingInfo(true)
    setVideoInfo(null)
    setAudioFileId(null)

    try {
      const response = await axios.post('/api/youtube/info', { url })
      setVideoInfo(response.data)
      setEndTime(response.data.duration)
      toast.success('Video info loaded!')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to fetch video info')
    } finally {
      setIsLoadingInfo(false)
    }
  }

  const handleLoadWaveform = async () => {
    if (!url.trim()) return

    setIsLoadingAudio(true)

    try {
      const response = await axios.post('/api/youtube/audio', { url })
      setAudioFileId(response.data.file_id)
      toast.success('Audio loaded! You can now preview and select regions.')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to load audio')
    } finally {
      setIsLoadingAudio(false)
    }
  }

  useEffect(() => {
    if (audioFileId && waveformRef.current) {
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy()
      }

      regionsRef.current = RegionsPlugin.create()

      wavesurferRef.current = WaveSurfer.create({
        container: waveformRef.current,
        waveColor: '#9333ea',
        progressColor: '#ec4899',
        cursorColor: '#ffffff',
        barWidth: 2,
        barRadius: 3,
        cursorWidth: 2,
        height: 120,
        barGap: 2,
        responsive: true,
        normalize: true,
        plugins: [regionsRef.current]
      })

      wavesurferRef.current.load(`/api/audio/${audioFileId}`)

      wavesurferRef.current.on('ready', () => {
        const duration = wavesurferRef.current.getDuration()

        activeRegionRef.current = regionsRef.current.addRegion({
          start: startTime,
          end: endTime > 0 ? Math.min(endTime, duration) : duration,
          color: 'rgba(147, 51, 234, 0.2)',
          drag: true,
          resize: true
        })

        activeRegionRef.current.on('update', () => {
          setStartTime(activeRegionRef.current.start)
          setEndTime(activeRegionRef.current.end)
        })
      })

      wavesurferRef.current.on('play', () => setIsPlaying(true))
      wavesurferRef.current.on('pause', () => setIsPlaying(false))
      wavesurferRef.current.on('finish', () => setIsPlaying(false))

      return () => {
        if (wavesurferRef.current) {
          wavesurferRef.current.destroy()
        }
      }
    }
  }, [audioFileId])

  const handlePlayPause = () => {
    if (wavesurferRef.current) {
      if (activeRegionRef.current && !isPlaying) {
        activeRegionRef.current.play()
      } else {
        wavesurferRef.current.playPause()
      }
    }
  }

  const handleClip = async () => {
    if (!url.trim()) return

    setIsClipping(true)
    setProgress(0)
    setStatus('Starting clip extraction...')

    try {
      const response = await axios.post('/api/youtube/clip', {
        url,
        start: startTime,
        end: endTime,
        title: videoInfo?.title || 'clip'
      })

      const { task_id } = response.data

      const pollProgress = async () => {
        try {
          const progressRes = await axios.get(`/api/progress/${task_id}`)
          const data = progressRes.data

          setProgress(data.progress)

          switch (data.status) {
            case 'downloading':
              setStatus('Downloading audio from YouTube...')
              break
            case 'clipping':
              setStatus('Extracting your clip...')
              break
            case 'complete':
              setStatus('Clip ready!')
              toast.success('Clip extracted successfully!')

              const link = document.createElement('a')
              link.href = `/api/download/${task_id}`
              link.download = data.filename || 'clip.mp3'
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)

              setIsClipping(false)
              setProgress(100)
              return
            case 'error':
              toast.error(data.error || 'Clipping failed')
              setIsClipping(false)
              setProgress(0)
              setStatus('')
              return
            default:
              setStatus('Processing...')
          }

          setTimeout(pollProgress, 1000)
        } catch (error) {
          toast.error('Failed to get progress')
          setIsClipping(false)
        }
      }

      pollProgress()
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to start clipping')
      setIsClipping(false)
      setProgress(0)
      setStatus('')
    }
  }

  const handleReset = () => {
    setUrl('')
    setVideoInfo(null)
    setAudioFileId(null)
    setStartTime(0)
    setEndTime(0)
    if (wavesurferRef.current) {
      wavesurferRef.current.destroy()
      wavesurferRef.current = null
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div
        className="glassmorphism rounded-2xl p-8"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center mb-8">
          <h2 className="font-cyber text-3xl font-bold gradient-text mb-2">
            YouTube Clipper
          </h2>
          <p className="text-gray-400">
            Extract specific sections from YouTube videos (perfect for DJ sets)
          </p>
        </div>

        <div className="space-y-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste YouTube URL here..."
                className="w-full px-6 py-4 rounded-xl input-cyber text-lg placeholder-gray-500"
                disabled={isLoadingInfo || isClipping}
              />
            </div>
            <motion.button
              onClick={handleFetchInfo}
              disabled={isLoadingInfo || !url.trim()}
              className={`px-6 py-4 rounded-xl font-cyber font-bold btn-cyber ${
                isLoadingInfo || !url.trim()
                  ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                  : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white'
              }`}
              whileHover={!isLoadingInfo && url.trim() ? { scale: 1.02 } : {}}
              whileTap={!isLoadingInfo && url.trim() ? { scale: 0.98 } : {}}
            >
              {isLoadingInfo ? (
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                'Process Video'
              )}
            </motion.button>
          </div>

          {videoInfo && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-col md:flex-row gap-4 p-4 glassmorphism-light rounded-xl">
                {videoInfo.thumbnail && (
                  <img
                    src={videoInfo.thumbnail}
                    alt={videoInfo.title}
                    className="w-full md:w-48 h-auto rounded-lg object-cover"
                  />
                )}
                <div className="flex-1">
                  <h3 className="font-semibold text-white text-lg mb-2">{videoInfo.title}</h3>
                  <p className="text-gray-400 text-sm mb-1">{videoInfo.channel}</p>
                  <p className="text-cyan-400 text-sm">Duration: {formatTime(videoInfo.duration)}</p>
                  <button
                    onClick={handleReset}
                    className="mt-2 text-sm text-gray-400 hover:text-pink-400 transition-colors"
                  >
                    Load different video
                  </button>
                </div>
              </div>

              {!audioFileId ? (
                <div className="text-center py-8">
                  <p className="text-gray-400 mb-4">Load the audio to see the waveform and select precise regions</p>
                  <motion.button
                    onClick={handleLoadWaveform}
                    disabled={isLoadingAudio}
                    className={`px-8 py-3 rounded-xl font-cyber font-bold btn-cyber ${
                      isLoadingAudio
                        ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                        : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white neon-glow-cyan'
                    }`}
                    whileHover={!isLoadingAudio ? { scale: 1.02 } : {}}
                    whileTap={!isLoadingAudio ? { scale: 0.98 } : {}}
                  >
                    {isLoadingAudio ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Loading Audio...
                      </span>
                    ) : (
                      'Load Audio Waveform'
                    )}
                  </motion.button>
                  <p className="text-gray-500 text-sm mt-4">Or skip waveform and enter timestamps manually below</p>
                </div>
              ) : (
                <>
                  <div className="waveform-container neon-border rounded-xl">
                    <div ref={waveformRef} className="w-full" />
                  </div>

                  <div className="flex justify-center">
                    <motion.button
                      onClick={handlePlayPause}
                      className="w-14 h-14 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-2xl text-white neon-glow-pink"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      {isPlaying ? '⏸' : '▶'}
                    </motion.button>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Start Time (MM:SS)</label>
                  <input
                    type="text"
                    value={formatTime(startTime)}
                    onChange={(e) => {
                      const time = parseTime(e.target.value)
                      if (!isNaN(time) && time >= 0 && time < endTime) {
                        setStartTime(time)
                      }
                    }}
                    className="w-full px-4 py-3 rounded-xl input-cyber font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">End Time (MM:SS)</label>
                  <input
                    type="text"
                    value={formatTime(endTime)}
                    onChange={(e) => {
                      const time = parseTime(e.target.value)
                      if (!isNaN(time) && time > startTime) {
                        setEndTime(time)
                      }
                    }}
                    className="w-full px-4 py-3 rounded-xl input-cyber font-mono"
                  />
                </div>
              </div>

              <div className="text-center text-sm text-gray-400">
                Clip duration: {formatTime(endTime - startTime)}
              </div>

              {isClipping && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-3"
                >
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-400">{status}</span>
                    <span className="text-purple-400 font-medium">{progress}%</span>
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
                onClick={handleClip}
                disabled={isClipping || startTime >= endTime}
                className={`w-full py-4 rounded-xl font-cyber font-bold text-lg btn-cyber ${
                  isClipping || startTime >= endTime
                    ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                    : 'bg-gradient-to-r from-pink-500 to-cyan-500 hover:from-pink-600 hover:to-cyan-600 text-white neon-glow-pink'
                }`}
                whileHover={!isClipping && startTime < endTime ? { scale: 1.02 } : {}}
                whileTap={!isClipping && startTime < endTime ? { scale: 0.98 } : {}}
              >
                {isClipping ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Extracting Clip...
                  </span>
                ) : (
                  'Download Clip'
                )}
              </motion.button>
            </motion.div>
          )}

          {!videoInfo && (
            <div className="mt-8 p-4 glassmorphism-light rounded-xl">
              <h3 className="text-sm font-semibold text-purple-400 mb-2">Perfect for:</h3>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>• Extracting songs from DJ sets and mixes</li>
                <li>• Clipping specific moments from podcasts</li>
                <li>• Saving favorite parts of long videos</li>
                <li>• Creating audio samples and snippets</li>
              </ul>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default YouTubeClipper
