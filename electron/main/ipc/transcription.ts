import { app, ipcMain } from 'electron';
import { join } from 'node:path';
import type { AudioExtractResult, IpcChannels } from '../../../shared/ipc';
import { extractAudioToWav } from '../services/ffmpeg';
import { getMediaPath, registerMediaFile } from '../services/media-server';

const EXTRACT_AUDIO_CHANNEL: IpcChannels['extractAudio'] = 'transcription:extract-audio';

export const registerTranscriptionIpc = (): void => {
  ipcMain.handle(EXTRACT_AUDIO_CHANNEL, async (_event, videoId: unknown): Promise<AudioExtractResult> => {
    if (typeof videoId !== 'string' || videoId.length > 100) {
      throw new Error('Identificador de video inválido.');
    }

    const videoPath = getMediaPath(videoId);
    if (!videoPath) {
      throw new Error('El video ya no está disponible. Vuelve a importarlo.');
    }

    const tempDir = join(app.getPath('temp'), 'subtitle-studio');
    const audioPath = join(tempDir, `${videoId}.wav`);
    await extractAudioToWav(videoPath, audioPath);

    const audio = registerMediaFile(audioPath, 'audio/wav');
    return { audioUrl: audio.url };
  });
};
