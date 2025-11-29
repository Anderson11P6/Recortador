import os
import uuid
import subprocess
import re
from flask import Flask, request, jsonify, send_file, Response
from flask_cors import CORS
from pydub import AudioSegment
from werkzeug.utils import secure_filename
import yt_dlp
import json
import threading
import time

app = Flask(__name__)
CORS(app)

TEMP_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'static', 'temp')
os.makedirs(TEMP_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {'mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'}

progress_data = {}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def cleanup_old_files():
    try:
        now = time.time()
        for filename in os.listdir(TEMP_DIR):
            filepath = os.path.join(TEMP_DIR, filename)
            if os.path.isfile(filepath):
                if now - os.path.getmtime(filepath) > 3600:
                    os.remove(filepath)
    except Exception as e:
        print(f"Cleanup error: {e}")

def get_yt_dlp_opts(output_template, format_type='audio'):
    opts = {
        'format': 'bestaudio/best' if format_type == 'audio' else 'best',
        'outtmpl': output_template,
        'quiet': True,
        'no_warnings': True,
        'extract_flat': False,
        'nocheckcertificate': True,
        'ignoreerrors': False,
        'no_color': True,
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-us,en;q=0.5',
        },
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '320',
        }] if format_type == 'audio' else [],
    }
    return opts

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

@app.route('/api/convert', methods=['POST'])
def convert_youtube_to_mp3():
    cleanup_old_files()
    
    data = request.get_json()
    url = data.get('url', '').strip()
    
    if not url:
        return jsonify({'error': 'Please provide a YouTube URL'}), 400
    
    youtube_pattern = r'(https?://)?(www\.)?(youtube\.com|youtu\.be)/.+'
    if not re.match(youtube_pattern, url):
        return jsonify({'error': 'Invalid YouTube URL format'}), 400
    
    task_id = str(uuid.uuid4())
    progress_data[task_id] = {'progress': 0, 'status': 'starting', 'filename': None, 'error': None}
    
    def download_task():
        try:
            output_template = os.path.join(TEMP_DIR, f'{task_id}.%(ext)s')
            
            progress_data[task_id]['status'] = 'fetching'
            progress_data[task_id]['progress'] = 10
            
            def progress_hook(d):
                if d['status'] == 'downloading':
                    if 'total_bytes' in d and d['total_bytes'] > 0:
                        percent = int((d['downloaded_bytes'] / d['total_bytes']) * 60) + 20
                        progress_data[task_id]['progress'] = min(percent, 80)
                    progress_data[task_id]['status'] = 'downloading'
                elif d['status'] == 'finished':
                    progress_data[task_id]['progress'] = 85
                    progress_data[task_id]['status'] = 'converting'
            
            opts = get_yt_dlp_opts(output_template)
            opts['progress_hooks'] = [progress_hook]
            
            with yt_dlp.YoutubeDL(opts) as ydl:
                info = ydl.extract_info(url, download=True)
                title = info.get('title', 'audio')
                safe_title = re.sub(r'[^\w\s-]', '', title)[:50]
            
            mp3_file = os.path.join(TEMP_DIR, f'{task_id}.mp3')
            
            if os.path.exists(mp3_file):
                progress_data[task_id]['progress'] = 100
                progress_data[task_id]['status'] = 'complete'
                progress_data[task_id]['filename'] = f'{safe_title}.mp3'
                progress_data[task_id]['file_id'] = task_id
            else:
                progress_data[task_id]['status'] = 'error'
                progress_data[task_id]['error'] = 'Conversion failed'
                
        except yt_dlp.utils.DownloadError as e:
            error_msg = str(e)
            if 'private' in error_msg.lower():
                progress_data[task_id]['error'] = 'This video is private'
            elif 'unavailable' in error_msg.lower():
                progress_data[task_id]['error'] = 'This video is unavailable'
            elif 'age' in error_msg.lower():
                progress_data[task_id]['error'] = 'This video is age-restricted'
            else:
                progress_data[task_id]['error'] = 'Failed to download video. It may be restricted or unavailable.'
            progress_data[task_id]['status'] = 'error'
        except Exception as e:
            progress_data[task_id]['status'] = 'error'
            progress_data[task_id]['error'] = f'An error occurred: {str(e)}'
    
    thread = threading.Thread(target=download_task)
    thread.start()
    
    return jsonify({'task_id': task_id})

@app.route('/api/progress/<task_id>', methods=['GET'])
def get_progress(task_id):
    if task_id not in progress_data:
        return jsonify({'error': 'Task not found'}), 404
    return jsonify(progress_data[task_id])

@app.route('/api/download/<task_id>', methods=['GET'])
def download_file(task_id):
    if task_id not in progress_data:
        return jsonify({'error': 'Task not found'}), 404
    
    task = progress_data[task_id]
    if task['status'] != 'complete':
        return jsonify({'error': 'File not ready'}), 400
    
    mp3_file = os.path.join(TEMP_DIR, f'{task_id}.mp3')
    if not os.path.exists(mp3_file):
        return jsonify({'error': 'File not found'}), 404
    
    filename = task.get('filename', 'audio.mp3')
    
    return send_file(
        mp3_file,
        as_attachment=True,
        download_name=filename,
        mimetype='audio/mpeg'
    )

@app.route('/api/upload', methods=['POST'])
def upload_audio():
    cleanup_old_files()
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Allowed: MP3, WAV, OGG, M4A, FLAC, AAC'}), 400
    
    file_id = str(uuid.uuid4())
    ext = file.filename.rsplit('.', 1)[1].lower()
    filename = f'{file_id}.{ext}'
    filepath = os.path.join(TEMP_DIR, filename)
    
    file.save(filepath)
    
    try:
        audio = AudioSegment.from_file(filepath)
        duration = len(audio) / 1000.0
    except Exception as e:
        os.remove(filepath)
        return jsonify({'error': 'Could not process audio file'}), 400
    
    return jsonify({
        'file_id': file_id,
        'filename': file.filename,
        'duration': duration,
        'ext': ext
    })

@app.route('/api/audio/<file_id>', methods=['GET'])
def get_audio(file_id):
    for ext in ALLOWED_EXTENSIONS:
        filepath = os.path.join(TEMP_DIR, f'{file_id}.{ext}')
        if os.path.exists(filepath):
            return send_file(filepath, mimetype=f'audio/{ext}')
    return jsonify({'error': 'File not found'}), 404

@app.route('/api/trim', methods=['POST'])
def trim_audio():
    data = request.get_json()
    file_id = data.get('file_id')
    start_time = float(data.get('start', 0))
    end_time = float(data.get('end', 0))
    original_filename = data.get('filename', 'trimmed_audio')
    
    if not file_id:
        return jsonify({'error': 'No file ID provided'}), 400
    
    source_file = None
    source_ext = None
    for ext in ALLOWED_EXTENSIONS:
        filepath = os.path.join(TEMP_DIR, f'{file_id}.{ext}')
        if os.path.exists(filepath):
            source_file = filepath
            source_ext = ext
            break
    
    if not source_file:
        return jsonify({'error': 'Source file not found'}), 404
    
    try:
        audio = AudioSegment.from_file(source_file)
        
        start_ms = int(start_time * 1000)
        end_ms = int(end_time * 1000)
        
        if start_ms < 0:
            start_ms = 0
        if end_ms > len(audio):
            end_ms = len(audio)
        if start_ms >= end_ms:
            return jsonify({'error': 'Invalid time range'}), 400
        
        trimmed = audio[start_ms:end_ms]
        
        output_id = str(uuid.uuid4())
        output_path = os.path.join(TEMP_DIR, f'{output_id}.mp3')
        trimmed.export(output_path, format='mp3', bitrate='320k')
        
        base_name = os.path.splitext(original_filename)[0]
        safe_name = re.sub(r'[^\w\s-]', '', base_name)[:50]
        
        return jsonify({
            'file_id': output_id,
            'filename': f'{safe_name}_trimmed.mp3'
        })
        
    except Exception as e:
        return jsonify({'error': f'Failed to trim audio: {str(e)}'}), 500

@app.route('/api/youtube/info', methods=['POST'])
def get_youtube_info():
    data = request.get_json()
    url = data.get('url', '').strip()
    
    if not url:
        return jsonify({'error': 'Please provide a YouTube URL'}), 400
    
    youtube_pattern = r'(https?://)?(www\.)?(youtube\.com|youtu\.be)/.+'
    if not re.match(youtube_pattern, url):
        return jsonify({'error': 'Invalid YouTube URL format'}), 400
    
    try:
        opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
            'nocheckcertificate': True,
            'http_headers': {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
        }
        
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=False)
            
            return jsonify({
                'title': info.get('title', 'Unknown'),
                'duration': info.get('duration', 0),
                'thumbnail': info.get('thumbnail', ''),
                'channel': info.get('channel', info.get('uploader', 'Unknown')),
                'url': url
            })
            
    except yt_dlp.utils.DownloadError as e:
        error_msg = str(e)
        if 'private' in error_msg.lower():
            return jsonify({'error': 'This video is private'}), 400
        elif 'unavailable' in error_msg.lower():
            return jsonify({'error': 'This video is unavailable'}), 400
        elif 'age' in error_msg.lower():
            return jsonify({'error': 'This video is age-restricted'}), 400
        return jsonify({'error': 'Failed to fetch video info'}), 400
    except Exception as e:
        return jsonify({'error': f'An error occurred: {str(e)}'}), 500

@app.route('/api/youtube/clip', methods=['POST'])
def clip_youtube():
    cleanup_old_files()
    
    data = request.get_json()
    url = data.get('url', '').strip()
    start_time = float(data.get('start', 0))
    end_time = float(data.get('end', 0))
    title = data.get('title', 'clip')
    
    if not url:
        return jsonify({'error': 'Please provide a YouTube URL'}), 400
    
    if start_time >= end_time:
        return jsonify({'error': 'Invalid time range'}), 400
    
    task_id = str(uuid.uuid4())
    progress_data[task_id] = {'progress': 0, 'status': 'starting', 'filename': None, 'error': None}
    
    def clip_task():
        try:
            progress_data[task_id]['status'] = 'downloading'
            progress_data[task_id]['progress'] = 10
            
            output_template = os.path.join(TEMP_DIR, f'{task_id}_full.%(ext)s')
            
            def progress_hook(d):
                if d['status'] == 'downloading':
                    if 'total_bytes' in d and d['total_bytes'] > 0:
                        percent = int((d['downloaded_bytes'] / d['total_bytes']) * 50) + 10
                        progress_data[task_id]['progress'] = min(percent, 60)
                elif d['status'] == 'finished':
                    progress_data[task_id]['progress'] = 65
            
            opts = get_yt_dlp_opts(output_template)
            opts['progress_hooks'] = [progress_hook]
            
            with yt_dlp.YoutubeDL(opts) as ydl:
                ydl.download([url])
            
            progress_data[task_id]['status'] = 'clipping'
            progress_data[task_id]['progress'] = 70
            
            full_file = os.path.join(TEMP_DIR, f'{task_id}_full.mp3')
            output_file = os.path.join(TEMP_DIR, f'{task_id}.mp3')
            
            if not os.path.exists(full_file):
                progress_data[task_id]['status'] = 'error'
                progress_data[task_id]['error'] = 'Download failed'
                return
            
            audio = AudioSegment.from_file(full_file)
            
            start_ms = int(start_time * 1000)
            end_ms = int(end_time * 1000)
            
            if end_ms > len(audio):
                end_ms = len(audio)
            
            progress_data[task_id]['progress'] = 85
            
            clipped = audio[start_ms:end_ms]
            clipped.export(output_file, format='mp3', bitrate='320k')
            
            try:
                os.remove(full_file)
            except:
                pass
            
            safe_title = re.sub(r'[^\w\s-]', '', title)[:50]
            
            progress_data[task_id]['progress'] = 100
            progress_data[task_id]['status'] = 'complete'
            progress_data[task_id]['filename'] = f'{safe_title}_clip.mp3'
            progress_data[task_id]['file_id'] = task_id
            
        except Exception as e:
            progress_data[task_id]['status'] = 'error'
            progress_data[task_id]['error'] = f'Failed to clip: {str(e)}'
    
    thread = threading.Thread(target=clip_task)
    thread.start()
    
    return jsonify({'task_id': task_id})

@app.route('/api/youtube/audio', methods=['POST'])
def get_youtube_audio_for_waveform():
    cleanup_old_files()
    
    data = request.get_json()
    url = data.get('url', '').strip()
    
    if not url:
        return jsonify({'error': 'Please provide a YouTube URL'}), 400
    
    task_id = str(uuid.uuid4())
    
    try:
        output_template = os.path.join(TEMP_DIR, f'{task_id}.%(ext)s')
        
        opts = get_yt_dlp_opts(output_template)
        
        with yt_dlp.YoutubeDL(opts) as ydl:
            ydl.download([url])
        
        mp3_file = os.path.join(TEMP_DIR, f'{task_id}.mp3')
        
        if os.path.exists(mp3_file):
            return jsonify({
                'file_id': task_id,
                'audio_url': f'/api/audio/{task_id}'
            })
        else:
            return jsonify({'error': 'Failed to extract audio'}), 500
            
    except Exception as e:
        return jsonify({'error': f'Failed to process: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000, debug=True)
