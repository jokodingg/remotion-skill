import { execFile, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from "@remotion/install-whisper-cpp";
import { getWhisperExecutablePath } from "@remotion/install-whisper-cpp/dist/install-whisper-cpp";
import type { HeardWord } from "../../src/fondasi/schema";
import { toWav16k } from "./ffmpeg";

export const WHISPER_DIR = `${homedir()}/Library/Caches/jokoding-whisper`;
export const WHISPER_VERSION = "1.7.4";
export const WHISPER_MODEL = "large-v3-turbo";

/** faster-whisper (Python, CPU): needs no cmake and runs inside the Claude Code sandbox. See ADR 0006. */
export const FW_DIR = `${homedir()}/Library/Caches/jokoding-faster-whisper`;
export const FW_MODEL = "large-v3-turbo";
const FW_PYTHON = join(FW_DIR, "fw-venv", "bin", "python");
const FW_SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "fw_transcribe.py");
const BASE_PYTHON = "/opt/homebrew/bin/python3.11";

function cppExecutable(): string {
  return getWhisperExecutablePath(WHISPER_DIR, WHISPER_VERSION);
}

function cppModelFile(): string {
  return join(WHISPER_DIR, `ggml-${WHISPER_MODEL}.bin`);
}

/** True when the whisper.cpp binary and the model are both installed. */
function cppReady(): boolean {
  return existsSync(cppExecutable()) && existsSync(cppModelFile());
}

function hasCmake(): boolean {
  try {
    execFileSync("cmake", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function fwReady(): boolean {
  try {
    execFileSync(FW_PYTHON, ["-I", "-c", "import faster_whisper"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** Creates the faster-whisper venv. The model downloads on first transcription. */
function installFasterWhisper(): void {
  if (fwReady()) return;
  console.log(`Memasang faster-whisper di ${FW_DIR} …`);
  execFileSync(BASE_PYTHON, ["-m", "venv", join(FW_DIR, "fw-venv")], { stdio: "inherit" });
  execFileSync(FW_PYTHON, ["-m", "pip", "install", "--no-cache-dir", "faster-whisper"], { stdio: "inherit" });
}

async function transcribeWithFasterWhisper(file: string, hint: string): Promise<HeardWord[]> {
  const { stdout } = await promisify(execFile)(
    FW_PYTHON,
    ["-I", FW_SCRIPT, file, FW_MODEL, join(FW_DIR, "fw-models"), "id", hint],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  return JSON.parse(stdout) as HeardWord[];
}

async function downloadWebGpuModel(): Promise<void> {
  const { downloadWhisperModel: downloadWebGpu } = await import("@remotion/whisper-webgpu");
  await downloadWebGpu({ model: WHISPER_MODEL });
}

/**
 * Prepares transcription. Prefers whisper.cpp; when cmake is missing uses faster-whisper
 * (ADR 0006); when the whisper.cpp build fails, downloads the whisper-webgpu model (ADR 0005).
 */
export async function ensureWhisper(): Promise<void> {
  if (cppReady() || fwReady()) return;
  let cppError: string | null = null;
  if (!hasCmake() && !existsSync(cppExecutable())) {
    console.log("cmake tidak ditemukan — memakai faster-whisper. Untuk whisper.cpp: brew install cmake");
    installFasterWhisper();
    return;
    cppError = "cmake tidak ditemukan";
  } else {
    try {
      await installWhisperCpp({ to: WHISPER_DIR, version: WHISPER_VERSION, printOutput: true });
      await downloadWhisperModel({ model: WHISPER_MODEL, folder: WHISPER_DIR, printOutput: true });
    } catch (e) {
      cppError = e instanceof Error ? e.message : String(e);
      console.log(`Build whisper.cpp gagal (${cppError}) — memakai whisper-webgpu.`);
    }
  }
  if (cppError !== null) {
    // Only our own cache dir, and only a clone without a working executable.
    if (existsSync(WHISPER_DIR) && !existsSync(cppExecutable())) {
      await rm(WHISPER_DIR, { recursive: true, force: true });
    }
    await downloadWebGpuModel();
  }
}

async function transcribeWithCpp(file: string): Promise<HeardWord[]> {
  const dir = await mkdtemp(join(tmpdir(), "jokoding-whisper-"));
  try {
    const wav = join(dir, "input.wav");
    await toWav16k(file, wav);
    const output = await transcribe({
      inputPath: wav,
      whisperPath: WHISPER_DIR,
      whisperCppVersion: WHISPER_VERSION,
      model: WHISPER_MODEL,
      modelFolder: WHISPER_DIR,
      tokenLevelTimestamps: true,
      language: "id",
      splitOnWord: true,
    });
    const { captions } = toCaptions({ whisperCppOutput: output });
    return captions.map((c) => ({ text: c.text, startMs: c.startMs, endMs: c.endMs }));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Decodes any audio file to a mono f32 waveform at the whisper-webgpu sample rate. */
async function decodeMonoF32(file: string, sampleRate: number): Promise<Float32Array> {
  const { ALL_FORMATS, Conversion, FilePathSource, Input, NullTarget, Output, WavOutputFormat } =
    await import("mediabunny");
  const chunks: { start: number; samples: Float32Array }[] = [];
  const input = new Input({ formats: ALL_FORMATS, source: new FilePathSource(file) });
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new Error(`Tidak ada audio di ${file}`);
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: new WavOutputFormat(), target: new NullTarget() }),
    video: { discard: true },
    audio: (t) =>
      t.id !== track.id
        ? { discard: true }
        : {
            codec: "pcm-f32",
            forceTranscode: true,
            numberOfChannels: 1,
            sampleFormat: "f32",
            sampleRate,
            process: (s) => {
              const samples = new Float32Array(s.allocationSize({ format: "f32", planeIndex: 0 }) / 4);
              s.copyTo(samples, { format: "f32", planeIndex: 0 });
              chunks.push({ start: Math.round(s.timestamp * sampleRate), samples });
              return s;
            },
          },
  });
  await conversion.execute();
  const length = chunks.reduce((m, c) => Math.max(m, c.start + c.samples.length), 0);
  const out = new Float32Array(length);
  for (const c of chunks) {
    const start = Math.max(0, c.start);
    out.set(c.samples.subarray(0, Math.min(c.samples.length, length - start)), start);
  }
  return out;
}

async function transcribeWithWebGpu(file: string): Promise<HeardWord[]> {
  const { registerMediabunnyServer } = await import("@mediabunny/server");
  const { canUseWhisperWebGpu, transcribe: transcribeWebGpu, WHISPER_WEBGPU_SAMPLE_RATE } =
    await import("@remotion/whisper-webgpu");
  registerMediabunnyServer();
  const support = await canUseWhisperWebGpu();
  if (!support.supported) {
    throw new Error(`whisper-webgpu tidak tersedia: ${JSON.stringify(support)}`);
  }
  const waveform = await decodeMonoF32(file, WHISPER_WEBGPU_SAMPLE_RATE);
  const result = await transcribeWebGpu({
    channelWaveform: waveform,
    model: WHISPER_MODEL,
    language: "indonesian",
  });
  return result.words.map((w) => ({
    text: w.text,
    startMs: Math.round(w.startInSeconds * 1000),
    endMs: Math.round(w.endInSeconds * 1000),
  }));
}

/**
 * Transcribes an audio file to word-level timestamps (Indonesian). Uses whisper.cpp
 * when installed, else faster-whisper when installed, else whisper-webgpu. `hint` (a short
 * word list such as the Kata Kunci) biases faster-whisper toward the script's spelling.
 */
export async function transcribeAudio(file: string, hint = ""): Promise<HeardWord[]> {
  const words = cppReady()
    ? await transcribeWithCpp(file)
    : fwReady()
      ? await transcribeWithFasterWhisper(file, hint)
      : await transcribeWithWebGpu(file);
  return words
    .map((w) => ({ ...w, text: w.text.trim() }))
    .filter((w) => w.text !== "");
}
