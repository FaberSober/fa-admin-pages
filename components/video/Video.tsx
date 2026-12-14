import React, { type CSSProperties, useEffect, useState } from 'react';
import { FaUtils } from '@fa/ui';
import { loadVideoJs } from '../localPlugins';

export interface VideoProps {
  poster?: string; // 视频地址
  url: string; // 视频地址
  style?: CSSProperties;
  onReady?: (player: any) => void;
}

/**
 * 使用videojs的视频播放器
 * @author xu.pengfei
 * @date 2023/8/6 20:00
 */
export default function Video({ poster, url, onReady, style }: VideoProps) {
  const [failed, setFailed] = useState(false);

  const [id] = useState(`my-video-player-${FaUtils.generateId()}`);

  useEffect(() => {
    const options = {
      autoplay: false,
      controls: true,
      responsive: true,
      fluid: true,
      poster,
      sources: [
        {
          src: url, // '/path/to/video.mp4',
          type: 'video/mp4',
        },
      ],
    };
    let cancelled = false;
    let player: any;
    loadVideoJs().then((videojs) => {
      if (cancelled) return;
      player = videojs(id, options);
      player.ready(() => {
        if (!cancelled) onReady?.(player);
      });
    }).catch((error) => {
      if (cancelled) return;
      console.error(error);
      setFailed(true);
    });
    return () => {
      cancelled = true;
      player?.dispose();
    };
  }, []);

  if (failed) return <video style={style} controls src={url} poster={poster} />;

  return (
    <div style={style}>
      <video id={id} className="video-js" style={{ width: '100%', height: '100%' }} />
    </div>
  );
}
