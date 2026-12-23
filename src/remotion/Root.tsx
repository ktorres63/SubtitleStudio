import { Composition } from 'remotion';
import { DEFAULT_SUBTITLE_STYLE, type SubtitleVideoProps } from '../../shared/subtitles';
import { SubtitleVideo } from './compositions/SubtitleVideo';

const defaultProps: SubtitleVideoProps = {
  videoUrl: '',
  words: [],
  style: DEFAULT_SUBTITLE_STYLE,
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 90,
};

export const RemotionRoot = () => {
  return (
    <Composition
      id="SubtitleVideo"
      component={SubtitleVideo}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={90}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(1, Math.round(props.durationInFrames)),
        fps: Math.max(1, Math.round(props.fps)),
        width: Math.max(64, Math.round(props.width)),
        height: Math.max(64, Math.round(props.height)),
      })}
    />
  );
};
