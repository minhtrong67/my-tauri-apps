import { ScrollPage } from '../components/ScrollPage';
import { useMemo, useState } from 'react';
import { getActiveLang, tr } from '../lib/i18n';
import { Button, Chip, Icon, IconButton, Segmented } from '../components/ui';
import { Collection, PageHeader } from '../components/Collection';
import { Cover } from '../components/Cover';
import { useDerived, useStore } from '../lib/store';
import { ruleTracks } from '../lib/smart';
import { findDuplicateGroups } from '../lib/duplicates';
import { computeStats, type StatsRange } from '../lib/stats';
import { pickSavePath, reveal, writePngFile } from '../lib/tauri';
import { renderReport, type ReportData } from '../lib/report';
import { Bars, CHART_TOKENS, Donut, OTHER_TOKEN, type Slice } from '../components/Charts';
import { fmtLong, fmtSize } from '../lib/utils';

/* ───────────── user-made smart playlist ───────────── */

export function SmartListView({ id }: { id: string }) {
  const list = useStore((s) => s.smartLists.find((l) => l.id === id));
  const byId = useStore((s) => s.byId);
  const plays = useStore((s) => s.plays);
  const liked = useStore((s) => s.liked);
  const { openDialog, deleteSmartList } = useStore.getState();
  const tracks = useMemo(() => (list ? ruleTracks(list.rules, byId, plays, liked) : []), [list, byId, plays, liked]);
  if (!list) return <div className="p-8 text-on-surface-variant">{tr('playlistNotFound')}</div>;
  const actions = (
    <>
      <Button variant="text" icon="edit" onClick={() => openDialog({ type: 'smartEditor', id })}>{tr('edit')}</Button>
      <Button variant="text" danger icon="delete" onClick={() => openDialog({ type: 'confirm', title: tr('deletePlaylistQ'), text: tr('deletePlaylistText2', { name: list.name }), confirmLabel: tr('delete'), danger: true, onConfirm: () => deleteSmartList(id) })}>{tr('delete')}</Button>
    </>
  );
  return <Collection viewKey={`smartlist-${id}`} title={list.name} kind={tr('smartCustomKind')} subtitle={tr('smartHint')} tracks={tracks} icon="wand" actions={actions} emptyText={tr('smartEmpty')} />;
}

/* ───────────── statistics ───────────── */

function StatCard({ icon, value, label, extra }: { icon: string; value: string | number; label: string; extra?: React.ReactNode }) {
  return (
    <div className="fl-card p-4 flex items-center gap-4 min-w-0">
      <span className="w-11 h-11 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0"><Icon name={icon} size={22} /></span>
      <div className="min-w-0">
        <div className="text-headline-sm leading-8 truncate tabular-nums">{value}</div>
        <div className="text-body-md text-on-surface-variant truncate">{label}</div>
        {extra && <div className="truncate">{extra}</div>}
      </div>
    </div>
  );
}

function Delta({ now, prev }: { now: number; prev: number | null }) {
  if (prev == null) return null;
  if (prev === 0) return now > 0 ? <span className="text-label-md text-success">new</span> : null;
  const pct = Math.round(((now - prev) / prev) * 100);
  const up = pct >= 0;
  return <span className={`text-label-md tabular-nums ${up ? 'text-success' : 'text-error'}`}>{up ? '▲' : '▼'} {Math.abs(pct)}% {tr('statsVsPrev')}</span>;
}

const PERIOD_KEY = { day: 'statsPeriodDay', week: 'statsPeriodWeek', month: 'statsPeriodMonth', year: 'statsPeriodYear' } as const;

export function StatsView() {
  const listens = useStore((s) => s.listens);
  const byId = useStore((s) => s.byId);
  const playTracks = useStore((s) => s.playTracks);
  const [range, setRange] = useState<StatsRange>('week');
  const [exporting, setExporting] = useState(false);
  const stats = useMemo(() => computeStats(listens, byId, range), [listens, byId, range]);
  const lang = getActiveLang() === 'vi' ? 'vi-VN' : 'en-US';
  const maxTrack = stats.tracks[0]?.n ?? 1;
  const maxArtist = stats.artists[0]?.n ?? 1;
  const maxAlbum = stats.albums[0]?.n ?? 1;
  const peakHour = stats.hours.indexOf(Math.max(...stats.hours));
  const wk = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lang, { weekday: 'short' }));
  const seriesLabels = stats.series.map((d) =>
    range === 'day' ? String(d.start.getHours()) : range === 'week' ? d.start.toLocaleDateString(lang, { weekday: 'short' })
      : range === 'month' ? d.start.toLocaleDateString(lang, { day: 'numeric', month: 'numeric' }) : d.start.toLocaleDateString(lang, { month: 'short' }));
  const every = range === 'day' ? 3 : range === 'month' ? 3 : 1;
  const peakDay = stats.weekdays.indexOf(Math.max(...stats.weekdays));
  const mm = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
  const trendTitle = tr('statsTrend');

  // donut data: share of the top 5 artists, and the part of the day
  const artistSlices: Slice[] = useMemo(() => {
    const top = stats.artists.slice(0, 5).map((a, i) => ({ label: a.name, value: a.n, token: CHART_TOKENS[i] }));
    const rest = stats.count - top.reduce((x, a) => x + a.value, 0);
    return rest > 0 ? [...top, { label: tr('statsOthers'), value: rest, token: OTHER_TOKEN }] : top;
  }, [stats]);
  const daySlices: Slice[] = useMemo(() => {
    const sum = (from: number, to: number) => stats.hours.slice(from, to).reduce((x, y) => x + y, 0);
    return [
      { label: `${tr('statsMorning')} · 6–12`, value: sum(6, 12), token: CHART_TOKENS[1] },
      { label: `${tr('statsAfternoon')} · 12–18`, value: sum(12, 18), token: CHART_TOKENS[0] },
      { label: `${tr('statsEvening')} · 18–24`, value: sum(18, 24), token: CHART_TOKENS[3] },
      { label: `${tr('statsNight')} · 0–6`, value: sum(0, 6), token: CHART_TOKENS[2] },
    ];
  }, [stats]);

  const exportPng = async () => {
    if (exporting) return;
    setExporting(true);
    const { showToast } = useStore.getState();
    try {
      const now = new Date();
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const path = await pickSavePath(`fluent-music-report-${range}-${stamp}.png`, ['png'], 'PNG');
      if (!path) return;
      const pd = (v: number) => `${v} ${tr('statsListens').toLowerCase()}`;
      const delta = stats.prevCount > 0 ? Math.round(((stats.count - stats.prevCount) / stats.prevCount) * 100) : null;
      const data: ReportData = {
        title: tr('statsReportTitle'),
        period: tr(PERIOD_KEY[range]),
        generated: tr('statsCreated', { date: now.toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' }) }),
        kpis: [
          { label: tr('statsListens'), value: String(stats.count), sub: delta == null ? undefined : `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% ${tr('statsVsPrev')}`, good: delta == null ? null : delta >= 0 },
          { label: tr('statsTime'), value: fmtLong(stats.seconds) },
          { label: tr('statsUnique'), value: String(stats.uniqueTracks) },
          { label: tr('statsTopArtist'), value: stats.artists[0]?.name ?? '—' },
          { label: tr('statsStreak'), value: tr('statsDays', { n: stats.streak }), sub: `${tr('statsBestStreak')}: ${tr('statsDays', { n: stats.bestStreak })}` },
        ],
        trend: { title: trendTitle, labels: seriesLabels, values: stats.series.map((x) => x.n), every },
        donuts: [
          { title: tr('statsArtistShare'), center: String(stats.count), sub: tr('statsListens'), slices: artistSlices },
          { title: tr('statsTimeOfDay'), center: stats.count ? `${String(peakHour).padStart(2, '0')}:00` : '—', sub: tr('statsPeakHour'), slices: daySlices },
        ],
        lists: [
          { title: tr('statsTopSongs'), rows: stats.tracks.slice(0, 5).map(({ track, n }) => ({ name: track.title, sub: track.artist, n, text: tr('nPlays', { n }) })) },
          { title: tr('statsTopArtists'), rows: stats.artists.slice(0, 5).map((a) => ({ name: a.name, n: a.n, text: tr('nPlays', { n: a.n }) })) },
        ],
        footer: `${tr('statsReportTitle')} · ${tr(PERIOD_KEY[range])} · ${pd(stats.count)}`,
        empty: tr('statsNothingYet'),
      };
      await writePngFile(path, await renderReport(data));
      showToast(tr('statsExported'), undefined, undefined, 'success');
    } catch {
      showToast(tr('statsExportFail'), undefined, undefined, 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScrollPage>
      <PageHeader title={tr('navStats')} subtitle={tr('statsSub')}>
        <Segmented value={range} onChange={setRange} options={[{ value: 'day', label: tr('statsDay') }, { value: 'week', label: tr('statsWeek') }, { value: 'month', label: tr('statsMonth') }, { value: 'year', label: tr('statsYear') }]} />
        <Button variant="tonal" icon="download" disabled={!listens.length || exporting} onClick={() => void exportPng()}>{tr('statsExport')}</Button>
      </PageHeader>
      {!listens.length ? (
        <div className="flex flex-col items-center justify-center text-center px-8 py-24 animate-fade-in">
          <div className="w-20 h-20 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center mb-5"><Icon name="bar_chart" size={40} /></div>
          <h2 className="text-title-lg mb-1">{tr('statsEmptyTitle')}</h2>
          <p className="text-body-lg text-on-surface-variant max-w-md">{tr('statsEmptyText')}</p>
        </div>
      ) : (
        <div className="px-8 pb-10 max-w-[1400px] mx-auto">
          <div className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
            <StatCard icon="play_arrow" value={stats.count} label={tr('statsListens')} extra={<Delta now={stats.count} prev={stats.prevCount} />} />
            <StatCard icon="schedule" value={fmtLong(stats.seconds)} label={tr('statsTime')} />
            <StatCard icon="person" value={stats.artists.length ? stats.artists[0].name : '—'} label={tr('statsTopArtist')} />
            <StatCard icon="music_note" value={stats.uniqueTracks} label={tr('statsUnique')} />
            <StatCard icon="calendar" value={stats.activeDays} label={tr('statsActiveDays')} />
            <StatCard icon="activity" value={stats.perActiveDay ? stats.perActiveDay.toFixed(1) : '—'} label={tr('statsPerDay')} />
            <StatCard icon="flame" value={tr('statsDays', { n: stats.streak })} label={tr('statsStreak')} extra={<span className="text-label-md text-on-surface-variant">{tr('statsBestStreak')}: {tr('statsDays', { n: stats.bestStreak })}</span>} />
            <StatCard icon="timer" value={stats.avgSeconds ? mm(stats.avgSeconds) : '—'} label={tr('statsAvgLen')} />
          </div>

          <section className="mt-5 fl-card p-5">
            <h2 className="text-title-md mb-4 flex items-center gap-2"><Icon name="activity" size={20} className="text-primary" />{tr('statsTrend')}</h2>
            <p className="text-body-sm text-on-surface-variant -mt-3 mb-3">{tr(PERIOD_KEY[range])}</p>
            <Bars data={stats.series.map((d) => d.n)} labels={seriesLabels} height={170} every={every} />
          </section>

          <div className="mt-5 grid gap-5 grid-cols-1 lg:grid-cols-2">
            <section className="fl-card p-5">
              <h2 className="text-title-md mb-4 flex items-center gap-2"><Icon name="person" size={20} className="text-primary" />{tr('statsArtistShare')}</h2>
              {stats.count ? <Donut slices={artistSlices} center={stats.count} sub={tr('statsListens')} /> : <div className="py-8 text-on-surface-variant text-body-md">{tr('statsNothingYet')}</div>}
            </section>
            <section className="fl-card p-5">
              <h2 className="text-title-md mb-4 flex items-center gap-2"><Icon name="schedule" size={20} className="text-primary" />{tr('statsTimeOfDay')}</h2>
              {stats.count ? <Donut slices={daySlices} center={`${String(peakHour).padStart(2, '0')}:00`} sub={tr('statsPeakHour')} /> : <div className="py-8 text-on-surface-variant text-body-md">{tr('statsNothingYet')}</div>}
            </section>
          </div>

          <div className={`mt-5 grid gap-5 grid-cols-1 ${range === 'day' ? '' : 'lg:grid-cols-2'}`}>
            <section className="fl-card p-5">
              <h2 className="text-title-md mb-1 flex items-center gap-2"><Icon name="schedule" size={20} className="text-primary" />{tr('statsByHour')}</h2>
              <p className="text-body-sm text-on-surface-variant mb-3">{stats.count ? `${tr('statsPeakHour')}: ${String(peakHour).padStart(2, '0')}:00` : ''}</p>
              <Bars data={stats.hours} labels={stats.hours.map((_, h) => String(h))} every={3} height={120} token="tertiary" />
            </section>
            {range !== 'day' && (
              <section className="fl-card p-5">
                <h2 className="text-title-md mb-1 flex items-center gap-2"><Icon name="calendar" size={20} className="text-primary" />{tr('statsByWeekday')}</h2>
                <p className="text-body-sm text-on-surface-variant mb-3">{stats.count ? `${tr('statsPeakDay')}: ${wk[peakDay]}` : ''}</p>
                <Bars data={stats.weekdays} labels={wk} height={120} token="tertiary" />
              </section>
            )}
          </div>

          <div className="mt-5 grid gap-5 grid-cols-1 xl:grid-cols-2">
            <section className="fl-card p-3">
              <h2 className="text-title-md px-3 pt-2 pb-2 flex items-center gap-2"><Icon name="trophy" size={20} className="text-primary" />{tr('statsTopSongs')}</h2>
              {stats.tracks.length === 0 && <div className="px-3 py-6 text-on-surface-variant text-body-md">{tr('statsNothingYet')}</div>}
              {stats.tracks.map(({ track, n }, i) => (
                <button key={track.id} onClick={() => playTracks(stats.tracks.map((x) => x.track.id), i)} className="w-full h-16 px-3 rounded-lg flex items-center gap-3 text-left hover:bg-subtle">
                  <span className="w-6 text-center text-label-lg text-on-surface-variant tabular-nums">{i + 1}</span>
                  <Cover track={track} className="w-11 h-11 rounded-lg shrink-0" iconSize={20} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-lg">{track.title}</span>
                    <span className="block h-1.5 mt-1.5 rounded-full bg-surface-container-highest overflow-hidden"><span className="block h-full rounded-full bg-primary transition-[width] duration-slower ease-decel" style={{ width: `${(n / maxTrack) * 100}%` }} /></span>
                  </span>
                  <span className="text-label-lg text-on-surface-variant tabular-nums w-20 text-right">{tr('nPlays', { n })}</span>
                </button>
              ))}
            </section>
            <div className="space-y-5">
              <section className="fl-card p-3">
                <h2 className="text-title-md px-3 pt-2 pb-2 flex items-center gap-2"><Icon name="person" size={20} className="text-primary" />{tr('statsTopArtists')}</h2>
                {stats.artists.length === 0 && <div className="px-3 py-6 text-on-surface-variant text-body-md">{tr('statsNothingYet')}</div>}
                {stats.artists.map((a, i) => (
                  <div key={a.name} className="h-12 px-3 flex items-center gap-3">
                    <span className="w-6 text-center text-label-lg text-on-surface-variant tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-lg">{a.name}</span>
                      <span className="block h-1.5 mt-1 rounded-full bg-surface-container-highest overflow-hidden"><span className="block h-full rounded-full bg-tertiary transition-[width] duration-slower ease-decel" style={{ width: `${(a.n / maxArtist) * 100}%` }} /></span>
                    </span>
                    <span className="text-label-lg text-on-surface-variant tabular-nums w-20 text-right">{tr('nPlays', { n: a.n })}</span>
                  </div>
                ))}
              </section>
              {stats.albums.length > 0 && (
                <section className="fl-card p-3">
                  <h2 className="text-title-md px-3 pt-2 pb-2 flex items-center gap-2"><Icon name="album" size={20} className="text-primary" />{tr('statsTopAlbums')}</h2>
                  {stats.albums.map((a, i) => (
                    <div key={a.name + a.artist} className="h-12 px-3 flex items-center gap-3">
                      <span className="w-6 text-center text-label-lg text-on-surface-variant tabular-nums">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-lg">{a.name} <span className="text-on-surface-variant text-body-sm">· {a.artist}</span></span>
                        <span className="block h-1.5 mt-1 rounded-full bg-surface-container-highest overflow-hidden"><span className="block h-full rounded-full bg-primary/70 transition-[width] duration-slower ease-decel" style={{ width: `${(a.n / maxAlbum) * 100}%` }} /></span>
                      </span>
                      <span className="text-label-lg text-on-surface-variant tabular-nums w-20 text-right">{tr('nPlays', { n: a.n })}</span>
                    </div>
                  ))}
                </section>
              )}
            </div>
          </div>
          <p className="mt-5 text-body-sm text-on-surface-variant flex items-center gap-2"><Icon name="info" size={16} />{tr('statsFootnote')}</p>
        </div>
      )}
    </ScrollPage>
  );
}

/* ───────────── duplicates ───────────── */

export function DuplicatesView() {
  const { all } = useDerived();
  const mergeDuplicates = useStore((s) => s.mergeDuplicates);
  const openDialog = useStore((s) => s.openDialog);
  const showToast = useStore((s) => s.showToast);
  const groups = useMemo(() => findDuplicateGroups(all, [tr('unknownArtist', undefined, 'en'), tr('unknownArtist', undefined, 'vi')]), [all]);
  const extras = groups.reduce((a, g) => a + g.length - 1, 0);

  const keepBest = () =>
    openDialog({
      type: 'confirm', title: tr('dupMergeAllQ'), text: tr('dupMergeAllText', { n: extras }), confirmLabel: tr('dupMergeAll'), danger: true,
      onConfirm: () => { mergeDuplicates(groups.map((g) => g.map((t) => t.id))); },
    });
  const keepOne = (g: string[], keep: string) => {
    mergeDuplicates([[keep, ...g.filter((x) => x !== keep)]]);
  };

  return (
    <ScrollPage>
      <PageHeader title={tr('dupTitle')} subtitle={groups.length ? tr('dupSummary', { g: groups.length, n: extras }) : undefined}>
        <Button danger icon="merge" disabled={!groups.length} onClick={keepBest}>{tr('dupMergeAll')}</Button>
      </PageHeader>
      <p className="px-8 pb-3 text-body-md text-on-surface-variant flex items-center gap-2"><Icon name="info" size={16} />{tr('dupNote')}</p>
      {!groups.length ? (
        <div className="flex flex-col items-center justify-center text-center px-8 py-24 animate-fade-in">
          <div className="w-20 h-20 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center mb-5"><Icon name="copy_check" size={40} /></div>
          <h2 className="text-title-lg mb-1">{tr('dupNoneTitle')}</h2>
          <p className="text-body-lg text-on-surface-variant max-w-md">{tr('dupNoneText')}</p>
        </div>
      ) : (
        <div className="px-8 pb-10 space-y-4 stagger">
          {groups.map((g) => {
            const ids = g.map((t) => t.id);
            return (
              <section key={ids.join('|')} className="rounded-3xl bg-surface-container overflow-hidden">
                <div className="px-5 pt-4 pb-2 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-title-md">{g[0].title}</div>
                    <div className="truncate text-body-md text-on-surface-variant">{g[0].artist} • {tr('dupCopies', { n: g.length })}</div>
                  </div>
                </div>
                {g.map((t, i) => (
                  <div key={t.id} className="px-4 py-2 flex items-center gap-3 border-t border-outline-variant/40">
                    <Cover track={t} className="w-11 h-11 rounded-xl shrink-0" iconSize={20} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 h-6 inline-flex items-center rounded-md bg-secondary-container text-on-secondary-container text-label-md uppercase">{t.format}</span>
                        {t.bitrate > 0 && <span className="text-label-md text-on-surface-variant">{t.bitrate} kbps</span>}
                        <span className="text-label-md text-on-surface-variant">{fmtSize(t.size)}</span>
                        {i === 0 && <Chip icon="check" selected>{tr('dupBest')}</Chip>}
                      </div>
                      <div className="text-body-sm text-on-surface-variant break-all line-clamp-1 mt-0.5" title={t.path}>{t.path}</div>
                    </div>
                    <IconButton icon="folder_open" title={tr('showInFolder')} onClick={() => reveal(t.path).catch(() => showToast(tr('openFolderFail'), undefined, undefined, 'error'))} />
                    {i > 0 && <Button variant="tonal" icon="check" onClick={() => keepOne(ids, t.id)}>{tr('dupKeepThis')}</Button>}
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </ScrollPage>
  );
}
