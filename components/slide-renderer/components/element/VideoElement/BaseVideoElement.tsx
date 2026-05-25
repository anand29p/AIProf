'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { useAnimate } from 'motion/react';
import type { PPTVideoElement } from '@/lib/types/slides';
import { useCanvasStore } from '@/lib/store/canvas';
import { useMediaGenerationStore, isMediaPlaceholder } from '@/lib/store/media-generation';
import { useSettingsStore } from '@/lib/store/settings';
import { useMediaStageId } from '@/lib/contexts/media-stage-context';
import { retryMediaTask } from '@/lib/media/media-orchestrator';
import { RotateCcw, Film, ShieldAlert, VideoOff, Maximize2, Download, X } from 'lucide-react';
import { useI18n } from '@/lib/hooks/use-i18n';
import { createLogger } from '@/lib/logger';

const log = createLogger('BaseVideoElement');

export interface BaseVideoElementProps {
  elementInfo: PPTVideoElement;
}

/**
 * Base video element component for read-only/presentation display.
 * Controlled exclusively by the canvas store via the play_video action.
 * Videos never autoplay — they wait for an explicit play_video action.
 */
export function BaseVideoElement({ elementInfo }: BaseVideoElementProps) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fullscreenVideoRef = useRef<HTMLVideoElement>(null);
  const playingVideoElementId = useCanvasStore.use.playingVideoElementId();
  const prevPlayingRef = useRef('');
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const stageId = useMediaStageId();
  const isPlaceholder = isMediaPlaceholder(elementInfo.src);
  const task = useMediaGenerationStore((s) => {
    if (!isPlaceholder) return undefined;
    const t = s.tasks[elementInfo.src];
    if (t && t.stageId !== stageId) return undefined;
    return t;
  });
  const videoGenerationEnabled = useSettingsStore((s) => s.videoGenerationEnabled);
  const resolvedSrc = task?.status === 'done' && task.objectUrl ? task.objectUrl : elementInfo.src;
  const showDisabled = isPlaceholder && !task && !videoGenerationEnabled;
  const showSkeleton =
    isPlaceholder &&
    !showDisabled &&
    (!task || task.status === 'pending' || task.status === 'generating');
  const showError = isPlaceholder && task?.status === 'failed';
  const isReady = !isPlaceholder || task?.status === 'done';

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.pause();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const isMe = playingVideoElementId === elementInfo.id;
    const wasMe = prevPlayingRef.current === elementInfo.id;
    prevPlayingRef.current = playingVideoElementId;
    if (isMe && !wasMe) {
      animate(scope.current, { scale: [1, 1.035, 1] }, { duration: 0.6, ease: [0.25, 0.1, 0.25, 1], times: [0, 0.35, 1] });
      video.play().catch((err) => log.warn('[BaseVideoElement] play() failed:', err));
    } else if (!isMe && wasMe) {
      video.pause();
    }
  }, [playingVideoElementId, elementInfo.id, animate, scope]);

  useEffect(() => {
    if (isFullscreen && fullscreenVideoRef.current && videoRef.current) {
      fullscreenVideoRef.current.currentTime = videoRef.current.currentTime;
      fullscreenVideoRef.current.play().catch(() => {});
    }
    if (!isFullscreen && videoRef.current && fullscreenVideoRef.current) {
      videoRef.current.currentTime = fullscreenVideoRef.current.currentTime;
      videoRef.current.pause();
    }
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsFullscreen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isFullscreen]);

  const handleEnded = () => {
    if (useCanvasStore.getState().playingVideoElementId === elementInfo.id) {
      useCanvasStore.getState().pauseVideo();
    }
  };

  const handleDownload = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (!resolvedSrc) return;
    const a = document.createElement('a');
    a.href = resolvedSrc;
    a.download = `ai-prof-video-${elementInfo.id}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [resolvedSrc, elementInfo.id]);

  const videoReady = (isReady && resolvedSrc && !isPlaceholder) || (isPlaceholder && task?.status === 'done');

  return (
    <>
      {isFullscreen && videoReady && (
        <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center" onClick={() => setIsFullscreen(false)}>
          <video
            ref={fullscreenVideoRef}
            className="max-w-full max-h-full w-full h-full"
            style={{ objectFit: 'contain' }}
            src={resolvedSrc}
            poster={task?.poster || elementInfo.poster}
            controls
            autoPlay
            onEnded={() => setIsFullscreen(false)}
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
            <button onClick={handleDownload} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium backdrop-blur-sm transition-all border border-white/20">
              <Download className="size-3.5" /> Download
            </button>
            <button onClick={() => setIsFullscreen(false)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm transition-all border border-white/20">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <div
        className="element-content absolute"
        data-video-element
        style={{ top: `${elementInfo.top}px`, left: `${elementInfo.left}px`, width: `${elementInfo.width}px`, height: `${elementInfo.height}px` }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
      >
        <div ref={scope} className="w-full h-full relative" style={{ transform: `rotate(${elementInfo.rotate}deg)` }}>
          {showDisabled ? (
            <div className="w-full h-full bg-gray-50 dark:bg-gray-900/30 flex items-center justify-center rounded">
              <div className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-gray-500 dark:text-gray-400">
                <VideoOff className="w-3 h-3 shrink-0" />
                <span>{t('settings.mediaGenerationDisabled')}</span>
              </div>
            </div>
          ) : showSkeleton ? (
            <div className="w-full h-full bg-gradient-to-br from-indigo-50 via-violet-50/60 to-blue-50 dark:from-indigo-950/40 dark:via-violet-950/30 dark:to-blue-950/20 flex items-center justify-center rounded">
              <style>{`@keyframes vid-pulse-ring { 0%, 100% { opacity: 0.15; transform: scale(0.85); } 50% { opacity: 0.35; transform: scale(1.1); } }`}</style>
              <div className="relative w-14 h-14">
                <div className="absolute inset-0 rounded-full border-2 border-indigo-300/40 dark:border-indigo-500/30" style={{ animation: 'vid-pulse-ring 2.4s ease-in-out infinite' }} />
                <Film className="absolute inset-0 m-auto w-5 h-5 text-indigo-400/80 dark:text-indigo-500/70" strokeWidth={1.5} />
              </div>
            </div>
          ) : showError ? (
            <div className="w-full h-full bg-red-50 dark:bg-red-900/20 flex flex-col items-center justify-center gap-1.5 rounded">
              {task?.errorCode === 'CONTENT_SENSITIVE' ? (
                <div className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="w-3 h-3 shrink-0" />
                  <span>{t('settings.mediaContentSensitive')}</span>
                </div>
              ) : task?.errorCode === 'GENERATION_DISABLED' ? (
                <div className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-gray-500 dark:text-gray-400">
                  <VideoOff className="w-3 h-3 shrink-0" />
                  <span>{t('settings.mediaGenerationDisabled')}</span>
                </div>
              ) : (
                <button
                  onClick={(e) => { e.stopPropagation(); retryMediaTask(elementInfo.src); }}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/40 rounded hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  {t('settings.mediaRetry')}
                </button>
              )}
            </div>
          ) : videoReady ? (
            <div className="relative w-full h-full group">
              <video
                ref={videoRef}
                className="w-full h-full"
                style={{ objectFit: 'contain' }}
                src={resolvedSrc}
                poster={task?.poster || elementInfo.poster}
                preload="metadata"
                controls
                onEnded={handleEnded}
              />
              <div className={`absolute top-2 right-2 flex items-center gap-1.5 transition-all duration-200 ${showControls ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'}`}>
                <button
                  onClick={(e) => { e.stopPropagation(); setIsFullscreen(true); }}
                  onPointerDown={(e) => e.stopPropagation()}
                  title="Fullscreen"
                  className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm transition-all border border-white/10"
                >
                  <Maximize2 className="size-3.5" />
                </button>
                <button
                  onClick={handleDownload}
                  onPointerDown={(e) => e.stopPropagation()}
                  title="Download"
                  className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm transition-all border border-white/10"
                >
                  <Download className="size-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-black/10 rounded">
              <svg className="w-12 h-12 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
          )}
        </div>
      </div>
    </>
  );
}