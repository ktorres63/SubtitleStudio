import { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { SubtitleVideoProps } from '../../../shared/subtitles';
import { SubtitleOverlay } from '../../components/SubtitleOverlay';

/**
 * Composición de exportación: el video original con los subtítulos
 * animados superpuestos, usando exactamente el mismo componente que el preview.
 */
export const SubtitleVideo: React.FC<SubtitleVideoProps> = ({
  videoUrl,
  words,
  style,
  width,
  height,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  const [fontHandle] = useState(() => delayRender('Cargando fuente Montserrat'));

  useEffect(() => {
    const fontUrl = staticFile('fonts/Montserrat-ExtraBold.ttf');
    const styleElement = document.createElement('style');
    styleElement.textContent = `@font-face {
      font-family: 'Montserrat';
      src: url('${fontUrl}') format('truetype');
      font-weight: 100 900;
      font-style: normal;
    }`;
    document.head.appendChild(styleElement);

    let finished = false;
    const finish = (): void => {
      if (!finished) {
        finished = true;
        continueRender(fontHandle);
      }
    };

    if (document.fonts) {
      document.fonts.load('800 64px Montserrat').then(finish).catch(finish);
    } else {
      finish();
    }
    const timeout = window.setTimeout(finish, 4000);

    return () => {
      window.clearTimeout(timeout);
      styleElement.remove();
    };
  }, [fontHandle]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      {videoUrl ? (
        <OffthreadVideo
          src={videoUrl}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <AbsoluteFill
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            color: '#52525b',
            fontFamily: 'sans-serif',
            fontSize: 48,
          }}
        >
          Subtitle Studio
        </AbsoluteFill>
      )}

      <SubtitleOverlay
        width={width}
        height={height}
        currentTime={currentTime}
        words={words}
        style={style}
      />
    </AbsoluteFill>
  );
};
