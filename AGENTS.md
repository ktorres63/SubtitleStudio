# AGENTS.md

# Subtitle Studio

## 1. Project Overview

Subtitle Studio is a local AI-powered desktop application for creating professional dynamic subtitles for videos.

The application allows users to:

- Import local video files.
- Transcribe audio using AI.
- Generate word-level timestamps.
- Create animated subtitles synchronized with speech.
- Customize typography, colors, animations and positioning.
- Preview changes in real time.
- Export the final video as MP4.

The primary goal is to create professional karaoke-style captions for social media content.

The application must work locally without requiring cloud services, subscriptions or external APIs.

## 2. Core Principles

- Local-first architecture.
- Privacy: user videos and audio must never be uploaded to external services.
- No paid APIs or mandatory subscriptions.
- Modular and maintainable code.
- Strict TypeScript.
- Efficient video and audio processing.
- Simple and intuitive user interface.
- Prioritize a functional MVP before adding advanced features.

## 3. Technology Stack

### Desktop Application
- Electron.
- Electron Builder.
- Node.js.
- pnpm.

### Frontend
- React.
- TypeScript.
- Vite.
- Tailwind CSS.

### Video Rendering
- Remotion.
- @remotion/captions.
- FFmpeg.

### Artificial Intelligence
- Whisper WebGPU.
- Transformers.js.
- WebGPU acceleration when available.
- WhisperX as an optional future alternative for forced alignment.

### Storage
- Local filesystem.
- JSON for project configuration and transcription data.
- No database required for the MVP.

## 4. Desktop Architecture

The application must run as an independent desktop application.

### Main Process

Responsible for:
- Application lifecycle.
- Window management.
- Native file dialogs.
- Filesystem operations.
- Process orchestration.
- FFmpeg execution.
- Remotion rendering.
- Application settings.

### Preload

Responsible for:
- Secure communication between main and renderer.
- Exposing a limited and controlled IPC API.
- Validating IPC communication boundaries.

### Renderer

Responsible for:
- React interface.
- Video preview.
- Subtitle editor.
- Timeline visualization.
- User interactions.
- Subtitle customization.

### Security Requirements

- Enable context isolation.
- Disable Node integration in the renderer.
- Use a restricted preload API.
- Validate IPC inputs.
- Never expose unrestricted filesystem access.
- Do not execute arbitrary user-provided shell commands.
- Keep processing logic outside the renderer.

## 5. Project Structure

Use a modular architecture.

Suggested structure:

```text
subtitle-studio/
├── electron/
│   ├── main/
│   │   ├── index.ts
│   │   ├── windows.ts
│   │   ├── ipc/
│   │   └── services/
│   └── preload/
│       └── index.ts
│
├── src/
│   ├── components/
│   ├── features/
│   │   ├── video/
│   │   ├── transcription/
│   │   ├── subtitles/
│   │   ├── timeline/
│   │   ├── preview/
│   │   └── export/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   ├── config/
│   ├── remotion/
│   │   ├── compositions/
│   │   ├── captions/
│   │   └── animations/
│   └── styles/
│
├── public/
│   ├── fonts/
│   └── icons/
│
├── resources/
│   └── icons/
│
├── scripts/
├── package.json
├── pnpm-lock.yaml
├── vite.config.ts
├── electron-builder.yml
├── tsconfig.json
└── AGENTS.md
```

Adapt the structure when necessary, but preserve clear separation between application layers.

## 6. Core Features

### 6.1 Video Import

- Import local MP4, MOV and WebM files.
- Display video metadata.
- Show duration, resolution and frame rate.
- Support vertical and horizontal formats.
- Preserve original audio.
- Provide video preview.
- Handle unsupported formats gracefully.

### 6.2 AI Transcription

Use Whisper locally.

Requirements:

- Support Spanish and English.
- Process audio without external APIs.
- Detect available WebGPU capabilities.
- Provide CPU fallback when supported.
- Display transcription progress.
- Handle transcription errors.
- Allow users to provide an existing TXT transcript.
- Allow users to import SRT files.

The transcription system must produce word-level timestamps.

Important:
Standard Whisper segment timestamps are not sufficient for accurate word-by-word animation.

Investigate word-level timestamp capabilities and forced alignment when necessary.

Do not assume that Transformers.js automatically provides precise word-level timestamps.

### 6.3 Subtitle Synchronization

- Synchronize individual words with speech.
- Maintain accurate start and end timestamps.
- Support manual timestamp corrections.
- Allow users to edit transcription text.
- Avoid overlapping subtitle groups.
- Support punctuation.
- Preserve the original meaning and order of the transcript.

### 6.4 Dynamic Subtitle Engine

Implement reusable subtitle animations.

Initial animation styles:

- Karaoke highlighting.
- Word-by-word appearance.
- Pop-in.
- Fade-in.
- Scale-in.
- Static captions.

Requirements:

- Highlight the currently spoken word.
- Support configurable words per group.
- Allow configurable animation duration.
- Keep text synchronized with the video.
- Avoid excessive visual effects.

Use Remotion compositions and reusable React components.

### 6.5 Subtitle Customization

Allow users to customize:

- Font family.
- Font weight.
- Font size.
- Text color.
- Highlight color.
- Outline.
- Shadow.
- Background.
- Background opacity.
- Horizontal alignment.
- Vertical position.
- Animation style.
- Animation duration.
- Words per subtitle group.

Default visual configuration:

- Font: Montserrat ExtraBold.
- Text color: #FFFFFF.
- Highlight color: #B8944E.
- Outline: black.
- Background: transparent.
- Alignment: centered.
- Position: lower safe area.
- Maximum visible words: 3–5.
- Animation: subtle pop-in.

Fonts must be loaded locally and packaged with the application when licensing permits.

### 6.6 Video Preview

- Display the original video.
- Render subtitles over the video.
- Synchronize subtitles with playback.
- Provide play and pause controls.
- Allow timeline navigation.
- Reflect style changes immediately.
- Avoid unnecessary full-resolution rendering during editing.

### 6.7 Export

Use Remotion for video composition and FFmpeg for media processing.

Requirements:

- Export MP4.
- Support 1080x1920.
- Support 1920x1080.
- Support 30 FPS.
- Preserve audio synchronization.
- Preserve original audio unless explicitly modified.
- Display rendering progress.
- Allow users to select the output location.
- Handle rendering failures.
- Avoid modifying original source files.

## 7. Desktop Distribution

Use Electron Builder.

Target platforms:

- Linux Debian package (.deb).
- Linux AppImage.

Requirements:

- Application icon.
- Application metadata.
- Desktop integration.
- Application menu entry.
- Independent application launch.
- Local model management.
- Correct handling of external binaries.
- No manually started development server in production.

The application must launch from the Linux Mint application menu.

## 8. User Interface Guidelines

Create a professional desktop video editing interface.

Design principles:

- Minimalist.
- Dark interface.
- Clear visual hierarchy.
- Functional workspace.
- Consistent spacing.
- Subtle borders.
- Avoid unnecessary decorative elements.

Suggested layout:

- Top bar: project name and application actions.
- Left sidebar: media and subtitle settings.
- Center: video preview.
- Right sidebar: style customization.
- Bottom: timeline and subtitle segments.

The interface must be responsive to different desktop window sizes.

Avoid building an unnecessarily complex interface before the MVP works.

## 9. Performance

- Prefer WebGPU when available.
- Detect GPU capabilities at runtime.
- Provide CPU fallback where possible.
- Avoid loading AI models multiple times.
- Cache downloaded models locally.
- Release media resources when no longer needed.
- Avoid unnecessary video copies.
- Use asynchronous processing.
- Do not block the renderer during transcription or export.
- Provide progress feedback for long operations.

Do not assume that WebGPU, CUDA or GPU acceleration is available just because the hardware supports it.

## 10. Local Processing and Privacy

- Videos must remain on the user's machine.
- Audio processing must remain local.
- No cloud transcription.
- No external video uploads.
- No mandatory accounts.
- No paid APIs.
- Download AI models only when explicitly required.
- Explain model download sizes and storage requirements.
- Allow users to manage downloaded models.

Internet access may be required for initial dependency and model downloads, but normal editing and processing should work offline afterward.

## 11. Development Guidelines

- Use TypeScript strictly.
- Prefer functional React components.
- Create reusable components.
- Keep business logic separate from UI.
- Avoid unnecessary dependencies.
- Use clear naming conventions.
- Handle errors explicitly.
- Validate external inputs.
- Keep IPC communication typed.
- Document complex functionality.
- Avoid premature abstractions.

Before adding a dependency, evaluate whether existing tools already provide the required functionality.

## 12. Development Workflow

For every significant feature:

1. Inspect the existing architecture.
2. Explain the implementation plan.
3. Identify dependencies.
4. Implement incrementally.
5. Test the feature independently.
6. Integrate it into the application.
7. Verify that existing functionality still works.

Do not implement all features in a single operation.

Prioritize functional and tested implementations over placeholder interfaces.

## 13. Commands

Use pnpm as the package manager.

Expected scripts:

- `pnpm install`: install dependencies.
- `pnpm dev`: launch the desktop application in development mode.
- `pnpm build`: build the production application.
- `pnpm lint`: run linting.
- `pnpm typecheck`: verify TypeScript types.
- `pnpm package`: package the application.
- `pnpm package:linux`: generate Linux distributions.

Adapt scripts to the actual project configuration.

## 14. Restrictions

- Do not automatically commit or push changes.
- Do not modify unrelated files.
- Do not introduce paid APIs.
- Do not upload media to external services.
- Do not replace the selected stack without explaining the reason.
- Do not install unnecessary dependencies.
- Do not implement features without verifying their technical feasibility.
- Do not claim a feature works without testing it.
- Do not leave fake functionality or nonfunctional controls.
- Do not hide errors from the user.
- Do not use unrestricted Electron IPC.

## 15. MVP Development Roadmap

Implement in this order:

### Phase 1: Desktop Foundation
- Initialize Electron.
- Configure React, TypeScript and Vite.
- Configure secure IPC.
- Configure Tailwind CSS.
- Create the main desktop interface.
- Verify application startup.

### Phase 2: Video Management
- Import local video files.
- Display video metadata.
- Implement video preview.
- Add playback controls.

### Phase 3: AI Transcription
- Integrate local Whisper.
- Download and manage models.
- Generate transcription.
- Obtain word-level timestamps.
- Support manual corrections.

### Phase 4: Dynamic Subtitles
- Implement subtitle data structures.
- Create word-level synchronization.
- Implement karaoke highlighting.
- Add animation presets.
- Add typography customization.

### Phase 5: Rendering
- Integrate Remotion.
- Implement video composition.
- Integrate FFmpeg.
- Export MP4.
- Verify audio and subtitle synchronization.

### Phase 6: Desktop Packaging
- Configure Electron Builder.
- Generate .deb.
- Generate AppImage.
- Test installation on Linux Mint.
- Verify application menu integration.

### Phase 7: Improvements
- Project persistence.
- Subtitle templates.
- Additional animation presets.
- Performance optimization.
- Improved timeline editing.

## 16. Final Priority

The first objective is a working desktop MVP.

The application must successfully:

1. Open as a desktop application.
2. Import a local video.
3. Transcribe its audio locally.
4. Generate synchronized word-level subtitles.
5. Display animated subtitles in the preview.
6. Export a correctly synchronized MP4.

Do not prioritize advanced editing features until this complete workflow works reliably.