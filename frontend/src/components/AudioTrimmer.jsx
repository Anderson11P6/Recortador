import { useState, useRef, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import WaveSurfer from 'wavesurfer.js'
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.esm.js'
import axios from 'axios'
import toast from 'react-hot-toast'

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 100)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`
}

function parseTime(timeStr) {
  const parts = timeStr.split(':')
  if (parts.length !== 2) return 0
  const [mins, secsAndMs] = parts
  const [secs, ms] = secsAndMs.split('.')
  return parseInt(mins) * 60 + parseInt(secs) + (parseInt(ms || 0) / 100)
}

function AudioTrimmer() {
  const [file, setFile] = useState(null)
  const [fileId, setFileId] = useState(null)
  const [duration, setDuration] = useState(0)
  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isTrimming, setIsTrimming] = useState(false)
  
  const waveformRef = useRef(null)
  const wavesurferRef = useRef(null)
  const regionsRef = useRef(null)
  const activeRegionRef = useRef(null)

  const onDrop = useCallback(async (acceptedFiles) => {
    const uploadedFile = acceptedFiles[0]
    if (!uploadedFile) return

    setIsLoading(true)
    setFile(uploadedFile)

    const formData = new FormData()
    formData.append('file', uploadedFile)

    try {
      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setFileId(response.data.file_id)
      setDuration(response.data.duration)
      setStartTime(0)
      setEndTime(response.data.duration)

      toast.success('Audio file uploaded successfully!')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to upload file')
      setFile(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'audio/*': ['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac']
    },
    multiple: false
  })

  useEffect(() => {
    if (fileId && waveformRef.current) {
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy()
      }

      regionsRef.current = RegionsPlugin.create()

      wavesurferRef.current = WaveSurfer.create({
        container: waveformRef.current,
        waveColor: '#06b6d4',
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

      wavesurferRef.current.load(`/api/audio/${fileId}`)

      wavesurferRef.current.on('ready', () => {
        const audioDuration = wavesurferRef.current.getDuration()
        setDuration(audioDuration)
        setEndTime(audioDuration)

        activeRegionRef.current = regionsRef.current.addRegion({
          start: 0,
          end: audioDuration,
          color: 'rgba(236, 72, 153, 0.2)',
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
  }, [fileId])

  useEffect(() => {
    if (activeRegionRef.current) {
      activeRegionRef.current.setOptions({
        start: startTime,
        end: endTime
      })
    }
  }, [startTime, endTime])

  const handlePlayPause = () => {
    if (wavesurferRef.current) {
      if (activeRegionRef.current && !isPlaying) {
        activeRegionRef.current.play()
      } else {
        wavesurferRef.current.playPause()
      }
    }
  }

  const handleTrim = async () => {
    if (!fileId) return

    setIsTrimming(true)

    try {
      const response = await axios.post('/api/trim', {
        file_id: fileId,
        start: startTime,
        end: endTime,
        filename: file?.name || 'audio'
      })

      toast.success('Audio trimmed successfully!')

      const link = document.createElement('a')
      link.href = `/api/download/${response.data.file_id}`
      link.download = response.data.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to trim audio')
    } finally {
      setIsTrimming(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setFileId(null)
    setDuration(0)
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
            Audio Trimmer
          </h2>
          <p className="text-gray-400">
            Upload an audio file and trim it to the perfect length
          </p>
        </div>

        {!fileId ? (
          <div
            {...getRootProps()}
            className={`dropzone rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 ${
              isDragActive ? 'active' : ''
            }`}
          >
            <input {...getInputProps()} />
            {isLoading ? (
              <div className="flex flex-col items-center gap-4">
                <svg className="animate-spin h-12 w-12 text-cyan-400" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="text-gray-400">Uploading...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-500/20 to-cyan-500/20 flex items-center justify-center">
                  <span className="text-4xl">📁</span>
                </div>
                <div>
                  <p className="text-lg text-white mb-1">
                    {isDragActive ? 'Drop your audio file here' : 'Drag & drop an audio file'}
                  </p>
                  <p className="text-sm text-gray-400">
                    or click to browse (MP3, WAV, OGG, M4A, FLAC, AAC)
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 glassmorphism-light rounded-xl">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🎵</span>
                <div>
                  <p className="font-medium text-white">{file?.name}</p>
                  <p className="text-sm text-gray-400">Duration: {formatTime(duration)}</p>
                </div>
              </div>
              <button
                onClick={handleReset}
                className="text-gray-400 hover:text-pink-400 transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="waveform-container neon-border rounded-xl">
              <div ref={waveformRef} className="w-full" />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <motion.button
                onClick={handlePlayPause}
                className="w-14 h-14 rounded-full bg-gradient-to-r from-pink-500 to-cyan-500 flex items-center justify-center text-2xl text-white neon-glow-cyan"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                {isPlaying ? '⏸' : '▶'}
              </motion.button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Start Time</label>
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
                <label className="block text-sm text-gray-400 mb-2">End Time</label>
                <input
                  type="text"
                  value={formatTime(endTime)}
                  onChange={(e) => {
                    const time = parseTime(e.target.value)
                    if (!isNaN(time) && time > startTime && time <= duration) {
                      setEndTime(time)
                    }
                  }}
                  className="w-full px-4 py-3 rounded-xl input-cyber font-mono"
                />
              </div>
            </div>

            <div className="text-center text-sm text-gray-400">
              Selected duration: {formatTime(endTime - startTime)}
            </div>

            <motion.button
              onClick={handleTrim}
              disabled={isTrimming}
              className={`w-full py-4 rounded-xl font-cyber font-bold text-lg btn-cyber ${
                isTrimming
                  ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                  : 'bg-gradient-to-r from-pink-500 to-cyan-500 hover:from-pink-600 hover:to-cyan-600 text-white neon-glow-pink'
              }`}
              whileHover={!isTrimming ? { scale: 1.02 } : {}}
              whileTap={!isTrimming ? { scale: 0.98 } : {}}
            >
              {isTrimming ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Trimming...
                </span>
              ) : (
                'Crop & Download'
              )}
            </motion.button>
          </div>
        )}
      </motion.div>
    </div>
  )
}

export default AudioTrimmer
