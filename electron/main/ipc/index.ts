import { registerAppInfoIpc } from './app-info';
import { registerExportIpc } from './export';
import { registerMediaIpc } from './media';
import { registerTranscriptionIpc } from './transcription';

/** Registra todos los manejadores IPC del proceso principal. */
export const registerIpcHandlers = (argv: readonly string[]): void => {
  registerAppInfoIpc();
  registerMediaIpc(argv);
  registerTranscriptionIpc();
  registerExportIpc();
};
