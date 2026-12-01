import { engine } from '../lib/engine';
import { useStore } from '../lib/store';
import { useT } from '../lib/useT';
import { fmtTime, pathKey } from '../lib/utils';
import type { MenuItem } from '../lib/types';
import { IconButton, Slider, openMenuBelow } from './ui';
import { SeekBar } from './SeekBar';
import { useEffect, useRef } from 'react';

const NONE: number[] = [];
const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 3, 4];

function TimeLabel() {
  const duration = useStore((s) => s.duration);
  const playing = useStore((s) => s.playing);
  const ref = useRef<HTMLSpanElement>(null);
  // updates the text node directly (no React re-render) and only when the displayed second changes
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const paint = () => {
      const sec = Math.floor(engine.el?.currentTime ?? 0);
      if (sec !== last && ref.current) {
        last = sec;
        ref.current.textContent = fmtTime(sec);
      }
    };
    paint();
    if (!playing) {
      // paused: only seeks change the time, so poll slowly instead of every frame
      const i = window.setInterval(paint, 250);
      return () => clearInterval(i);
    }
    const tick = () => { paint(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return <span className="text-body tabular-nums text-white/90 whitespace-nowrap"><span ref={ref}>0:00</span> / {fmtTime(duration)}</span>;
}

export function Controls({ compact }: { compact?: boolean }) {
  const t = useT();
  const st = useStore.getState();
  const playing = useStore((s) => s.playing);
  const settings = useStore((s) => s.settings);
  const rate = useStore((s) => s.rate);
  const showQueue = useStore((s) => s.showQueue);
  const shuffle = useStore((s) => s.shuffle);
  const repeat = useStore((s) => s.repeat);
  const subIndex = useStore((s) => s.subIndex);
  const subTracks = useStore((s) => s.subTracks);
  const queueLen = useStore((s) => s.queue.length);
  const marks = useStore((s) => { const c = s.queue[s.index]; return (c && s.bookmarks[pathKey(c.path)]) || NONE; });
  const loopA = useStore((s) => s.loopA);
  const loopB = useStore((s) => s.loopB);
  const sleeping = useStore((s) => s.sleepAt !== null || s.sleepEndOfVideo);
  const volIcon = settings.muted || settings.volume === 0 ? 'volume_off' : settings.volume < 0.4 ? 'volume_down' : 'volume_up';

  const rateMenu = (e: React.MouseEvent<HTMLElement>) =>
    openMenuBelow(e, RATES.map((r) => ({ label: `${r}×`, checked: r === rate, onClick: () => st.setRate(r) })), false, true);

  const moreMenu = (e: React.MouseEvent<HTMLElement>) =>
    openMenuBelow(e, [
      { label: t('screenshot'), icon: 'photo_camera', onClick: () => void st.screenshot() },
      { label: t('videoAdjust'), icon: 'tune', onClick: () => st.openDialog({ type: 'adjust' }) },
      { label: t('audioFx'), icon: 'graphic_eq', onClick: () => st.openDialog({ type: 'audio' }) },
      { label: loopA === null ? t('loopSetA') : loopB === null ? t('loopSetB') : t('loopClear'), icon: 'repeat_on', onClick: () => st.cycleLoop() },
      { label: t('bookmarks'), icon: 'bookmark', children: [
        { label: t('bookmarkAdd'), icon: 'bookmark_add', shortcut: 'B', onClick: () => st.toggleBookmark() },
        ...(marks.length ? [{ divider: true } as MenuItem, ...marks.map((m): MenuItem => ({ label: fmtTime(m), icon: 'bookmark', onClick: () => st.seek(m) })), { divider: true } as MenuItem, { label: t('bookmarkClear'), icon: 'close', danger: true, onClick: () => st.clearBookmarks() } as MenuItem] : [{ label: t('bookmarkNone'), disabled: true } as MenuItem]),
      ] },
      { label: t('sleepTimer'), icon: 'bedtime', checked: sleeping, onClick: () => st.openDialog({ type: 'sleep' }) },
      { label: t('alwaysOnTop'), icon: 'push_pin', checked: settings.alwaysOnTop, onClick: () => st.updateSettings({ alwaysOnTop: !settings.alwaysOnTop }) },
      { divider: true },
      { label: t('fileInfo'), icon: 'info', onClick: () => st.openDialog({ type: 'info' }) },
      { label: t('shortcuts'), icon: 'keyboard', onClick: () => st.openDialog({ type: 'shortcuts' }) },
    ], true, true);

  if (compact) {
    return (
      <div className="px-3 pb-2">
        <SeekBar />
        <div className="flex items-center gap-1 -mt-1">
          <IconButton icon="skip_previous" fill size="sm" onDark onClick={st.prev} title={t('previous')} />
          <IconButton icon={playing ? 'pause' : 'play_arrow'} fill size="sm" onDark onClick={st.togglePlay} title={t('playPause')} />
          <IconButton icon="skip_next" fill size="sm" onDark onClick={() => st.next(false)} title={t('next')} />
          <div className="flex-1" />
          <TimeLabel />
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 pb-4">
      <SeekBar />
      <div className="flex items-center gap-1 mt-0.5">
        <IconButton icon={playing ? 'pause' : 'play_arrow'} fill variant="filled" size="md" className="mr-1" onClick={st.togglePlay} title={`${t('playPause')} (Space)`} />
        <IconButton icon="skip_previous" fill onDark onClick={st.prev} title={`${t('previous')} (Shift+P)`} disabled={queueLen < 1} />
        <IconButton icon="skip_next" fill onDark onClick={() => st.next(false)} title={`${t('next')} (Shift+N)`} disabled={queueLen < 2} />
        <div className="flex items-center group/vol ml-1">
          <IconButton icon={volIcon} onDark onClick={st.toggleMute} title={`${t('mute')} (M)`} />
          <div className="w-0 group-hover/vol:w-28 focus-within:w-28 overflow-hidden transition-all duration-200 ease-fluent">
            <div className="w-28 pl-1 pr-3"><Slider onDark min={0} max={1} step={0.01} value={settings.muted ? 0 : settings.volume} onChange={st.setVolume} label={t('volume')} /></div>
          </div>
        </div>
        <div className="ml-2"><TimeLabel /></div>
        <div className="flex-1" />
        <IconButton icon="shuffle" onDark active={shuffle} onClick={st.toggleShuffle} title={t('shuffle')} />
        <IconButton icon={repeat === 'one' ? 'repeat_one' : 'repeat'} onDark active={repeat !== 'off'} onClick={st.cycleRepeat} title={t('repeat')} />
        <button onClick={rateMenu} title={t('speed')} className="h-9 min-w-[44px] px-2.5 rounded text-body text-white hover:bg-white/15 active:bg-white/10 tabular-nums transition-colors focus-ring">{rate}×</button>
        <IconButton icon={subIndex >= 0 ? 'closed_caption' : 'closed_caption_disabled'} fill={subIndex >= 0} onDark onClick={() => st.openDialog({ type: 'subs' })} title={`${t('subtitles')} (C)${subTracks.length ? ` · ${subTracks.length}` : ''}`} />
        <IconButton icon="queue_music" onDark active={showQueue} onClick={() => st.set({ showQueue: !showQueue })} title={`${t('queue')} (Q)`} />
        <IconButton icon="more_vert" onDark onClick={moreMenu} title={t('more')} />
        <IconButton icon="picture_in_picture_alt" onDark onClick={() => void st.toggleMini()} title={t('miniPlayer')} />
      </div>
    </div>
  );
}
