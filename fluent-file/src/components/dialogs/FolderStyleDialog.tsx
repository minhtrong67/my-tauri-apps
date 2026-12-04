import { memo, useEffect, useMemo, useState } from 'react';
import { Ban, Check, Palette, Pipette, RotateCcw, Search } from '../../lib/icons';
import { closeModal, useUI } from '../../store/ui';
import { useSettings } from '../../store/settings';
import { pk, baseName } from '../../lib/paths';
import { validHex } from '../../lib/theme';
import { PRESETS } from '../../lib/presets.generated';
import { GRADIENTS, SOLID_COLORS, STYLES, luminance, shadeHex, DEFAULT_C1, DEFAULT_C2, type FillMode, type FolderDesign } from '../../lib/folderDesign';
import { loadEmoji, loadSet, type EmojiData, type IconSet, type VecKind } from '../../lib/iconLibs';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Buttons';
import { Segmented } from '../ui/Controls';
import { Slider } from '../ui/Slider';
import { FolderIcon } from '../FolderIcon';

type Tab = 'folder' | 'icon' | 'presets';
type Coll = VecKind | 'emoji';
const STEP = 96;
const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

/** property row: fixed label column, controls start at the same x in every row */
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid min-h-9 grid-cols-[6.75rem_minmax(0,1fr)] items-center gap-3"><span className="truncate text-on-surface-variant">{label}</span><div className="flex min-w-0 items-center gap-2">{children}</div></div>
);
const Title = ({ children }: { children: React.ReactNode }) => <div className="mt-4 mb-2 text-xs font-semibold tracking-wide text-on-surface-variant uppercase first:mt-0">{children}</div>;
/** grey placeholders with the size of the real icon cells, so nothing moves when the icon set finishes loading */
const Skeleton = ({ n, cell }: { n: number; cell: string }) => <>{Array.from({ length: n }, (_, i) => <span key={i} className={`${cell} rounded-md bg-on-surface/6`} />)}</>;

/** Colour field: swatch + native picker + hex. */
function ColorBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [t, setT] = useState(value);
  useEffect(() => setT(value), [value]);
  return (
    <span className="flex items-center gap-2">
      <span className="swatch !size-7 cursor-pointer border border-outline" title={label} style={{ background: validHex(value) ? value : 'transparent' }}>
        <input type="color" className="absolute inset-0 size-full cursor-pointer opacity-0" value={validHex(value) ? value : '#FFC83D'} onChange={(e) => onChange(e.target.value)} />
      </span>
      <input className="field !h-7 !w-24 font-mono" value={t} maxLength={7} spellCheck={false} aria-label={label} onChange={(e) => { setT(e.target.value); if (validHex(e.target.value)) onChange(e.target.value); }} />
    </span>
  );
}

/** One virtualised-by-pagination collection grid (Material / Font Awesome / logos). */
const IconGrid = memo(function IconGrid({ kind, q, current, onPick }: { kind: VecKind; q: string; current?: string; onPick: (kind: VecKind, name: string) => void }) {
  const [set, setSet] = useState<IconSet | null>(null);
  const [limit, setLimit] = useState(STEP);
  const dark = document.documentElement.dataset.scheme === 'dark';
  useEffect(() => { setSet(null); let off = false; void loadSet(kind).then((s) => !off && setSet(s)); return () => { off = true; }; }, [kind]);
  useEffect(() => setLimit(STEP), [q, kind]);
  const matches = useMemo(() => { if (!set) return []; const s = q.trim().toLowerCase(); return s ? set.names.filter((_, i) => set.search[i].includes(s)) : set.names; }, [set, q]);
  const tint = (hex?: string) => (hex && luminance(hex) > (dark ? 0.22 : 0.05) && luminance(hex) < (dark ? 1 : 0.92) ? hex : 'currentColor');
  return (
    <div className="grid h-[15rem] grid-cols-8 content-start gap-1.5 overflow-y-auto pr-1 [contain:content]" onScroll={(e) => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight > el.scrollHeight - 240) setLimit((l) => Math.min(l + STEP, matches.length)); }}>
      {!set && <Skeleton n={40} cell="h-10" />}
      {set && matches.length === 0 && <div className="col-span-full py-8 text-center text-on-surface-variant">—</div>}
      {matches.slice(0, limit).map((n) => { const v = set!.get(n); if (!v) return null; const id = kind + ':' + n; return (
        <button key={n} type="button" title={set!.label(n)} onClick={() => onPick(kind, n)} className={`ripple grid h-10 place-items-center rounded-md border ${current === id ? 'border-primary bg-primary/12' : 'border-outline-variant'}`}>
          <svg viewBox={`0 0 ${v.w} ${v.h}`} width="22" height="22" fill={kind === 'brand' ? tint(v.hex) : 'currentColor'}><path d={v.path} /></svg>
        </button>
      ); })}
    </div>
  );
});

function EmojiGrid({ q, current, onPick }: { q: string; current?: string; onPick: (e: string) => void }) {
  const [data, setData] = useState<EmojiData | null>(null);
  const [cat, setCat] = useState(0);
  useEffect(() => { let off = false; void loadEmoji().then((d) => !off && setData(d)); return () => { off = true; }; }, []);
  const list = useMemo(() => { if (!data) return []; const s = q.trim().toLowerCase(); return s ? data.all.filter((x) => x.q.includes(s)).slice(0, 400) : data.categories[cat].list; }, [data, q, cat]);
  return (
    <div>
      <div className={`mb-1.5 flex h-9 gap-1 overflow-x-auto pb-1 ${q.trim() ? 'invisible' : ''}`}>{(data?.categories ?? []).map((c, i) => <button key={c.icon} type="button" onClick={() => setCat(i)} className={`ripple grid h-8 min-w-8 place-items-center rounded-md border text-lg ${cat === i ? 'border-primary bg-primary/12' : 'border-outline-variant'}`} style={{ fontFamily: EMOJI_FONT }}>{c.icon}</button>)}</div>
      <div className="grid h-[12.25rem] grid-cols-9 content-start gap-1 overflow-y-auto pr-1 [contain:content]">
        {!data && <Skeleton n={45} cell="h-9" />}
        {list.map((x) => <button key={x.e} type="button" title={x.q.split(' ')[0]} onClick={() => onPick(x.e)} className={`ripple grid h-9 place-items-center rounded-md border text-xl leading-none ${current === 'emoji:' + x.e ? 'border-primary bg-primary/12' : 'border-outline-variant'}`} style={{ fontFamily: EMOJI_FONT }}>{x.e}</button>)}
      </div>
    </div>
  );
}

/** Per-folder look, modelled on the Custom Folder Icon app: folder style, solid / gradient fills, and an icon layer
 *  (Material, Font Awesome, platform logos, emoji) with colour, badge, size, opacity and offset. Edits are a draft until Save. */
export function FolderStyleDialog() {
  const lang = useSettings((s) => s.lang);
  const L = (en: string, vi: string) => (lang === 'vi' ? vi : en);
  const p = useUI((s) => s.modals.folderStyle) as { paths: string[] } | undefined;
  const styles = useSettings((s) => s.folderStyles);
  const paths = p?.paths ?? [];
  // everything edited here is a draft: it reaches the folders only when the user presses Save
  const [draft, setDraft] = useState<FolderDesign>({});
  const [initFor, setInitFor] = useState<unknown>(null);
  const cur: FolderDesign = draft;
  const [tab, setTab] = useState<Tab>('folder');
  // parse the Material icon set while the dialog opens, so switching to the Icon tab does not stall
  const isOpen = !!p;
  useEffect(() => { if (!isOpen) return; const id = window.setTimeout(() => void loadSet('mdi'), 200); return () => window.clearTimeout(id); }, [isOpen]);
  const [coll, setColl] = useState<Coll>('mdi');
  const [q, setQ] = useState('');
  if (p && initFor !== p) { // dialog just opened: start from the design of the first selected folder
    const init: FolderDesign = (paths.length ? styles[pk(paths[0])] : undefined) ?? {};
    setInitFor(p); setDraft({ ...init }); setQ(''); setTab('folder');
    const i = init.icon; setColl(i?.startsWith('emoji:') ? 'emoji' : i?.startsWith('fa:') ? 'fa' : i?.startsWith('brand:') ? 'brand' : 'mdi');
  }

  /** merge a patch into the draft; undefined removes a key */
  const apply = (patch: Partial<FolderDesign>) => setDraft((d) => {
    const o: Record<string, unknown> = { ...d };
    for (const [key, v] of Object.entries(patch)) { if (v === undefined || v === null || v === '') delete o[key]; else o[key] = v; }
    return o as FolderDesign;
  });
  /** Save: write the draft to every selected folder (an empty draft clears their custom look) */
  const save = () => {
    const next = { ...useSettings.getState().folderStyles };
    for (const path of paths) { const k = pk(path); if (Object.keys(draft).length === 0) delete next[k]; else next[k] = { ...draft }; }
    useSettings.getState().set({ folderStyles: next });
    closeModal('folderStyle');
  };
  const name = paths.length === 1 ? baseName(paths[0]) : L(`${paths.length} folders`, `${paths.length} thư mục`);
  const c1 = cur.color || DEFAULT_C1; const c2 = cur.color2 || (cur.color ? shadeHex(cur.color, -0.2) : DEFAULT_C2);
  const fill: FillMode = cur.color2 ? cur.fill || 'linear' : cur.color ? 'linear' : 'linear';
  const solid = cur.fill === 'solid' && !!cur.color2;
  const setFill = (m: FillMode) => { if (m === 'solid') apply({ fill: 'solid', color: c1, color2: c1 }); else apply({ fill: m, color: c1, color2: cur.color2 && cur.color2 !== c1 ? cur.color2 : shadeHex(c1, -0.25) }); };
  // a swatch always gives a clean pair: the same colour twice for Solid, the colour + a darker shade of it for Linear / Radial (never a leftover second colour)
  const pickColor = (c: string) => { if (solid) apply({ color: c, color2: c, fill: 'solid' }); else apply({ color: c, color2: shadeHex(c, -0.25), fill: cur.fill === 'radial' ? 'radial' : 'linear' }); };

  const pickVec = async (kind: VecKind, nm: string) => {
    const v = (await loadSet(kind)).get(nm); if (!v) return;
    apply({ icon: `${kind}:${nm}`, vec: { p: v.path, w: v.w, h: v.h, hex: v.hex }, emoji: undefined, iconColor: kind === 'brand' ? 'brand' : cur.iconColor === 'brand' ? undefined : cur.iconColor });
  };
  const pickEmoji = (e: string) => apply({ icon: 'emoji:' + e, emoji: e, vec: undefined, iconColor: undefined });
  const applyPreset = (id: string) => {
    const pr = PRESETS.find((x) => x.id === id); if (!pr) return;
    const reset: Partial<FolderDesign> = { style: undefined, color: undefined, color2: undefined, fill: undefined, angle: undefined, icon: undefined, vec: undefined, emoji: undefined, iconColor: undefined, badge: undefined, badgeColor: undefined, size: undefined, x: undefined, y: undefined, opacity: undefined };
    apply({ ...reset, ...pr.design });
  };
  const hasIcon = !!(cur.vec || cur.emoji);
  const brand = coll === 'brand' && cur.icon?.startsWith('brand:');
  const colorMode = !cur.iconColor || cur.iconColor === 'auto' ? 'auto' : cur.iconColor === 'brand' ? 'brand' : 'custom';

  return (
    <Modal open={!!p} onClose={() => closeModal('folderStyle')} title={L('Customize folder', 'Tùy chỉnh thư mục')} icon={Palette} width={900}
      footer={<><Button tone="tonal" icon={RotateCcw} label={L('Reset to default', 'Đặt lại mặc định')} onClick={() => setDraft({})} /><span className="flex-1" /><Button tone="tonal" label={L('Cancel', 'Hủy')} onClick={() => closeModal('folderStyle')} /><Button tone="filled" icon={Check} label={L('Save', 'Lưu')} onClick={save} data-autofocus /></>}>
      {/* fixed height: switching tabs or loading icons never resizes the dialog */}
      <div className="grid h-[min(35rem,calc(100vh-12rem))] gap-6 px-6 pb-5 md:grid-cols-[14.5rem_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col gap-3">
          <div className="grid h-44 flex-none place-items-center rounded-lg border border-outline-variant bg-surface"><FolderIcon size={128} design={cur} /></div>
          <div className="truncate text-center text-base font-semibold" title={name}>{name}</div>
          <div className="grid grid-cols-5 gap-1.5">
            {PRESETS.slice(0, 10).map((pr) => <button key={pr.id} type="button" title={L(pr.en, pr.vi)} onClick={() => applyPreset(pr.id)} className="ripple grid aspect-square place-items-center rounded-md border border-outline-variant"><FolderIcon size={30} design={pr.design} /></button>)}
          </div>
          <Button tone="tonal" small className="w-full" label={L(`All presets (${PRESETS.length})`, `Tất cả mẫu (${PRESETS.length})`)} onClick={() => setTab('presets')} />
        </aside>

        <section className="flex min-h-0 min-w-0 flex-col">
          <Segmented ariaLabel="tab" value={tab} onChange={setTab} options={[{ value: 'folder', label: L('Folder', 'Thư mục') }, { value: 'icon', label: L('Icon', 'Biểu tượng') }, { value: 'presets', label: L('Presets', 'Mẫu') }]} />
          <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-2 [scrollbar-gutter:stable]">
            {tab === 'presets' && (
              <div className="grid grid-cols-5 gap-2 max-[760px]:grid-cols-4">
                {PRESETS.map((pr) => <button key={pr.id} type="button" onClick={() => applyPreset(pr.id)} className="ripple flex flex-col items-center gap-0.5 rounded-md border border-outline-variant p-1.5 text-center text-xs"><FolderIcon size={56} design={pr.design} /><span className="w-full truncate">{L(pr.en, pr.vi)}</span></button>)}
              </div>
            )}
            {tab === 'folder' && (<>
              <Title>{L('Style', 'Kiểu')}</Title>
              <div className="grid grid-cols-4 gap-2">
                {STYLES.map((s) => <button key={s.id} type="button" onClick={() => apply({ style: s.id === 'win11' ? undefined : s.id })} className={`ripple flex flex-col items-center gap-0.5 rounded-md border p-1.5 text-xs ${(cur.style ?? 'win11') === s.id ? 'border-primary bg-primary/12' : 'border-outline-variant'}`}><FolderIcon size={40} design={{ ...cur, style: s.id, vec: undefined, emoji: undefined }} />{L(s.en, s.vi)}</button>)}
              </div>
              <Title>{L('Fill', 'Tô màu')}</Title>
              <div className="space-y-1">
                <Segmented ariaLabel="fill" value={solid ? 'solid' : fill} onChange={(v) => setFill(v as FillMode)} options={[{ value: 'solid', label: L('Solid', 'Đặc') }, { value: 'linear', label: L('Linear', 'Tuyến tính') }, { value: 'radial', label: L('Radial', 'Tỏa tròn') }]} />
                <div className="pt-1">
                  <Row label={solid ? L('Color', 'Màu') : L('Color 1', 'Màu 1')}><ColorBox label="color 1" value={c1} onChange={pickColor} /></Row>
                  {!solid && <Row label={L('Color 2', 'Màu 2')}><ColorBox label="color 2" value={c2} onChange={(v) => apply({ color2: v, color: c1, fill: fill })} /></Row>}
                  {!solid && fill === 'linear' && <Row label={L('Angle', 'Góc')}><Slider label="angle" value={cur.angle ?? 90} min={0} max={360} step={5} width={220} format={(v) => v + '°'} onChange={(v) => apply({ angle: v, color: c1, color2: c2, fill: 'linear' })} /></Row>}
                </div>
              </div>
              <Title>{L('Colors', 'Màu có sẵn')}</Title>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(1.75rem,1fr))] gap-2" role="radiogroup">
                {SOLID_COLORS.map((c) => <button key={c} type="button" role="radio" aria-checked={c1.toLowerCase() === c.toLowerCase()} title={c} onClick={() => pickColor(c)} className={`swatch !h-7 !w-full ${c1.toLowerCase() === c.toLowerCase() ? 'on' : ''}`} style={{ background: c }} />)}
              </div>
              <Title>{L('Gradients', 'Gradient')}</Title>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(1.75rem,1fr))] gap-2">
                {GRADIENTS.map((g) => <button key={g.name} type="button" title={g.name} onClick={() => apply({ fill: cur.fill === 'radial' ? 'radial' : 'linear', color: g.c1, color2: g.c2, angle: cur.angle ?? 90 })} className="swatch !h-7 !w-full" style={{ background: `linear-gradient(135deg, ${g.c1}, ${g.c2})` }} />)}
              </div>
            </>)}

            {tab === 'icon' && (<>
              <Segmented ariaLabel="collection" value={coll} onChange={(v) => { setColl(v); setQ(''); }} options={[{ value: 'mdi', label: 'Material' }, { value: 'fa', label: 'Font Awesome' }, { value: 'brand', label: L('Logos', 'Logo') }, { value: 'emoji', label: 'Emoji' }]} />
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-on-surface-variant" />
                <input className="field !pl-8" value={q} placeholder={L('Search…', 'Tìm…')} aria-label="search" onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="mt-3">
                {coll === 'emoji' ? <EmojiGrid q={q} current={cur.icon} onPick={pickEmoji} /> : <IconGrid kind={coll} q={q} current={cur.icon} onPick={(k, n) => void pickVec(k, n)} />}
              </div>
              <div className="mt-4 space-y-0.5 border-t border-outline-variant pt-3">
                <Row label={L('Icon', 'Biểu tượng')}><Button tone="tonal" small icon={Ban} label={L('Remove icon', 'Bỏ biểu tượng')} disabled={!hasIcon} onClick={() => apply({ icon: undefined, vec: undefined, emoji: undefined })} /></Row>
                {!cur.emoji && <Row label={L('Icon color', 'Màu biểu tượng')}>
                  <span className="flex items-center gap-2">
                    <Segmented ariaLabel="icon color" value={colorMode} onChange={(v) => apply({ iconColor: v === 'auto' ? undefined : v === 'brand' ? 'brand' : cur.iconColor && cur.iconColor !== 'brand' && cur.iconColor !== 'auto' ? cur.iconColor : '#FFFFFF' })} options={[{ value: 'auto', label: L('Auto', 'Tự động') }, ...(brand || cur.vec?.hex ? [{ value: 'brand', label: L('Logo', 'Logo') }] : []), { value: 'custom', label: <Pipette className="size-4" /> as unknown as string }]} />
                    {colorMode === 'custom' && <ColorBox label="icon color" value={cur.iconColor || '#FFFFFF'} onChange={(v) => apply({ iconColor: v })} />}
                  </span>
                </Row>}
                <Row label={L('Backdrop', 'Nền biểu tượng')}>
                  <span className="flex items-center gap-2">
                    <Segmented ariaLabel="badge" value={cur.badge ?? 'none'} onChange={(v) => apply({ badge: v === 'none' ? undefined : v })} options={[{ value: 'none', label: L('None', 'Không') }, { value: 'circle', label: L('Circle', 'Tròn') }, { value: 'rounded', label: L('Rounded', 'Bo góc') }]} />
                    {cur.badge && cur.badge !== 'none' && <ColorBox label="badge color" value={cur.badgeColor || '#FFFFFF'} onChange={(v) => apply({ badgeColor: v })} />}
                  </span>
                </Row>
                <Row label={L('Size', 'Kích thước')}><Slider label="size" value={cur.size ?? 100} min={30} max={170} step={5} width={220} format={(v) => v + '%'} onChange={(v) => apply({ size: v === 100 ? undefined : v })} /></Row>
                <Row label={L('Opacity', 'Độ mờ')}><Slider label="opacity" value={cur.opacity ?? 1} min={0.1} max={1} step={0.05} width={220} format={(v) => Math.round(v * 100) + '%'} onChange={(v) => apply({ opacity: v === 1 ? undefined : v })} /></Row>
                <Row label={L('Offset X', 'Lệch ngang')}><Slider label="offset x" value={cur.x ?? 0} min={-60} max={60} width={220} onChange={(v) => apply({ x: v || undefined })} /></Row>
                <Row label={L('Offset Y', 'Lệch dọc')}><Slider label="offset y" value={cur.y ?? 0} min={-60} max={60} width={220} onChange={(v) => apply({ y: v || undefined })} /></Row>
              </div>
            </>)}
          </div>
        </section>
      </div>
    </Modal>
  );
}
