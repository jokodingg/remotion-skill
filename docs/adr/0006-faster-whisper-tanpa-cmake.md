# 0006 — faster-whisper sebagai jalur transkripsi tanpa cmake

**Status:** diterima, 2026-11-03

## Konteks

Fase Produksi butuh timestamp per kata dari VO pemilik. ADR 0005 menetapkan whisper.cpp (butuh `cmake` untuk build) dengan cadangan `@remotion/whisper-webgpu`. Di mesin pemilik `cmake` belum terpasang, dan whisper-webgpu macet di dalam sandbox Claude Code karena butuh proses browser. Akibatnya `prepare.ts` hanya bisa jalan kalau pemilik menjalankannya sendiri di luar sandbox.

## Keputusan

Tambah jalur ketiga: `faster-whisper` (Python, CTranslate2, CPU, int8), model `large-v3-turbo`.

- Urutan di `transcribeAudio`: whisper.cpp kalau terpasang, lalu faster-whisper kalau terpasang, lalu whisper-webgpu.
- Tanpa `cmake`, `ensureWhisper` membuat venv di `~/Library/Caches/jokoding-faster-whisper/fw-venv` (Python 3.11 Homebrew) dan memasang `faster-whisper`. Model terunduh saat transkripsi pertama ke `fw-models/` (sekitar 1,6 GB).
- `prepare.ts` mengirim daftar kata pendek (`jokoding` + semua Kata Kunci) sebagai `hotwords`, supaya ejaan nama dan kata kunci mengikuti Naskah. Naskah utuh **tidak** dipakai sebagai prompt: percobaan dengan `initial_prompt`/`hotwords` berisi seluruh naskah membuat whisper berhalusinasi ("Terima kasih sudah menonton!").

## Konsekuensi

- Transkripsi jalan di dalam sandbox, tanpa langkah manual pemilik.
- Butuh Python 3.11 di `/opt/homebrew/bin/python3.11` dan sekitar 2,2 GB cache.
- Lebih lambat dari whisper.cpp di Apple Silicon: VO 33 detik sekitar 20–60 detik setelah model ada.
- Fixture `0000-contoh` cocok 100% dengan `large-v3-turbo`. Model `small` gagal di kata pendek ("di bio" terdengar "debut").
