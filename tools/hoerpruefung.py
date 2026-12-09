#!/usr/bin/env python3
"""Hörprüfung für audio-studio.mjs (--pruefen): liest WAV-Pfade von der Eingabe und schreibt je Zeile, was die
Spracherkennung (faster-whisper, läuft auf dem eigenen Rechner) gehört hat.   pip install faster-whisper"""
import sys, wave
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel('small', device='cpu', compute_type='int8')
for zeile in sys.stdin:
    try:
        with wave.open(zeile.strip()) as w:
            sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        n = int(len(a) * 16000 / sr); a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
        z = np.zeros(8000, dtype=np.float32)
        s, _ = m.transcribe(np.concatenate([z, a, z]), language='de', beam_size=5, no_speech_threshold=1.0, condition_on_previous_text=False)
        print(' '.join(x.text.strip() for x in s).replace('\n', ' '), flush=True)
    except Exception as e:
        print('', flush=True); print('Hörprüfung:', e, file=sys.stderr)
