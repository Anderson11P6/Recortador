# AudioForge - YouTube Converter & Audio Editor

## Overview
A modern, cyberpunk-styled web application for YouTube audio conversion and audio editing. Built with Flask (backend) and React + Tailwind CSS (frontend).

## Features
1. **YouTube to MP3 Converter** - Convert YouTube videos to high-quality 320kbps MP3
2. **Audio Trimmer** - Upload and trim local audio files with visual waveform
3. **YouTube Clipper** - Extract specific sections from YouTube videos (perfect for DJ sets)

## Tech Stack
- **Backend**: Flask, yt-dlp, pydub, ffmpeg
- **Frontend**: React, Vite, Tailwind CSS, Framer Motion, WaveSurfer.js
- **Styling**: Cyberpunk theme with glassmorphism, neon accents

## Project Structure
```
/
├── backend/
│   └── app.py          # Flask API server (port 8000)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── YouTubeConverter.jsx
│   │   │   ├── AudioTrimmer.jsx
│   │   │   └── YouTubeClipper.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
└── static/
    └── temp/           # Temporary audio files (auto-cleaned)
```

## API Endpoints
- `POST /api/convert` - Start YouTube to MP3 conversion
- `GET /api/progress/<task_id>` - Get conversion progress
- `GET /api/download/<task_id>` - Download converted file
- `POST /api/upload` - Upload local audio file
- `GET /api/audio/<file_id>` - Stream audio file
- `POST /api/trim` - Trim audio file
- `POST /api/youtube/info` - Get YouTube video info
- `POST /api/youtube/clip` - Clip YouTube audio
- `POST /api/youtube/audio` - Download YouTube audio for waveform

## Running the Application
The application runs two servers:
- Backend: Flask on port 8000
- Frontend: Vite dev server on port 5000

## Recent Changes
- Initial project setup (November 2025)
- Implemented all three tabs with full functionality
- Added cyberpunk styling with glassmorphism effects
- Integrated WaveSurfer.js for waveform visualization
