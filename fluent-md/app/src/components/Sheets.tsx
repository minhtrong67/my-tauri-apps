import { useEffect, useMemo, useRef, useState } from "react";
import {
  IcClose, IcKeyboard, IcBook, IcDoc, IcDocText, IcTask, IcBadge, IcSearchS, IcEdit, type FluentIcon,
} from "../lib/icons";
import { useOverlay, showOverlay } from "../lib/ui";
import { useT, type Key } from "../lib/i18n";
import { cx } from "../lib/utils";
import * as C from "../lib/controller";
import { useApp } from "../lib/controller";
import { COMMANDS, KEY_ROWS } from "../lib/commands";
import { BADGE_PRESETS, badgeMd, badgeUrl, type TemplateId } from "../lib/templates";
import { Btn, IconBtn, Modal } from "./base";

function DlgHead({
  icon: I,
  title,
  onClose,
  sc,
}: {
  icon: FluentIcon;
  title: string;
  onClose: () => void;
  sc?: string;
}) {
  const t = useT();
  return (
    <div className="dlg-head">
      <span className="dlg-icon">
        <I aria-hidden="true" />
      </span>
      <h2>{title}</h2>
      <IconBtn
        icon={IcClose}
        size="sm"
        tip={t("close")}
        sc={sc}
        onClick={onClose}
      />
    </div>
  );
}

export function ShortcutsDialog() {
  const t = useT();
  const open = useOverlay((s) => s.open === "shortcuts");
  return (
    <Modal open={open} onClose={() => showOverlay(null)} label={t("shortcuts")}>
      <div className="dlg-in wide">
        <DlgHead
          icon={IcKeyboard}
          title={t("shortcuts")}
          onClose={() => showOverlay(null)}
          sc="Esc"
        />
        <div className="dlg-body">
          <div className="kbd-grid">
            {KEY_ROWS.map((r) => (
              <div className="r" key={r.label + r.keys}>
                <span>{t(r.label)}</span>
                <span>
                  {r.keys.split("+").map((k, i) => (
                    <kbd key={i} style={{ marginLeft: i ? 4 : 0 }}>
                      {k}
                    </kbd>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

const TPL: { id: TemplateId; icon: FluentIcon; k: Key; d: Key }[] = [
  { id: "blank", icon: IcDoc, k: "tpl_blank", d: "tpl_blank_d" },
  { id: "readme", icon: IcBook, k: "tpl_readme", d: "tpl_readme_d" },
  { id: "api", icon: IcDocText, k: "tpl_api", d: "tpl_api_d" },
  { id: "changelog", icon: IcTask, k: "tpl_changelog", d: "tpl_changelog_d" },
  { id: "notes", icon: IcEdit, k: "tpl_notes", d: "tpl_notes_d" },
];
export function TemplatesDialog() {
  const t = useT();
  const open = useOverlay((s) => s.open === "templates");
  return (
    <Modal open={open} onClose={() => showOverlay(null)} label={t("tpl_title")}>
      <div className="dlg-in wide">
        <DlgHead
          icon={IcBook}
          title={t("tpl_title")}
          onClose={() => showOverlay(null)}
          sc="Esc"
        />
        <div className="dlg-body">
          <div className="tpl-grid">
            {TPL.map((x) => (
              <button
                key={x.id}
                type="button"
                className="tpl"
                onClick={() => {
                  showOverlay(null);
                  setTimeout(() => C.newFromTemplate(x.id), 60);
                }}
              >
                <span className="ti">
                  <x.icon aria-hidden="true" />
                </span>
                <span className="tt">
                  <b>{t(x.k)}</b>
                  <small>{t(x.d)}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function BadgeDialog() {
  const t = useT();
  const open = useOverlay((s) => s.open === "badge");
  const [b, setB] = useState({
    label: "license",
    message: "MIT",
    color: "#2E7D32",
  });
  return (
    <Modal
      open={open}
      onClose={() => showOverlay(null)}
      label={t("badge_title")}
    >
      <div className="dlg-in confirm">
        <div className="dlg-text">
          <DlgHead
            icon={IcBadge}
            title={t("badge_title")}
            onClose={() => showOverlay(null)}
          />
          <div className="form">
            <div className="chips" aria-label={t("badge_presets")}>
              {BADGE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="chip-btn"
                  onClick={() =>
                    setB({
                      label: p.label,
                      message: p.message,
                      color: "#" + p.color,
                    })
                  }
                >
                  {p.label}: {p.message}
                </button>
              ))}
            </div>
            <div className="field">
              <label htmlFor="bl">{t("badge_label")}</label>
              <input
                id="bl"
                value={b.label}
                onChange={(e) => setB({ ...b, label: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="bm">{t("badge_message")}</label>
              <input
                id="bm"
                value={b.message}
                onChange={(e) => setB({ ...b, message: e.target.value })}
              />
            </div>
            <div className="custom-c" style={{ margin: 0 }}>
              <input
                type="color"
                aria-label={t("badge_color")}
                value={b.color.toLowerCase()}
                onChange={(e) => setB({ ...b, color: e.target.value })}
              />
              <small className="hint">
                {t("badge_color")}: {b.color.toUpperCase()}
              </small>
            </div>
            <div className="badge-prev" aria-label={t("badge_preview")}>
              {b.label && b.message ? (
                <img alt="" src={badgeUrl(b.label, b.message, b.color)} />
              ) : null}
            </div>
            <small className="hint">{t("badge_offline")}</small>
          </div>
        </div>
        <div className="dlg-act">
          <Btn
            tone="filled"
            disabled={!b.label || !b.message}
            onClick={() => {
              C.insertText(badgeMd(b.label, b.message, b.color));
              showOverlay(null);
            }}
          >
            {t("insert")}
          </Btn>
          <Btn tone="tonal" onClick={() => showOverlay(null)}>
            {t("cancel")}
          </Btn>
        </div>
      </div>
    </Modal>
  );
}

export function CommandPalette() {
  const t = useT();
  const open = useOverlay((s) => s.open === "palette");
  const hasDoc = useApp((s) => s.activeId !== null);
  const [q, setQ] = useState(""),
    [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      setQ("");
      setI(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open]);
  const label = (c: (typeof COMMANDS)[number]) =>
    t(c.label) + (/^h[1-3]$/.test(c.id) ? " " + c.id[1] : "");
  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    return COMMANDS.filter(
      (c) => !(c.needsDoc || c.needsEditor) || hasDoc,
    ).filter(
      (c) => !s || label(c).toLowerCase().includes(s) || c.id.includes(s),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, hasDoc, t]);
  useEffect(() => {
    setI(0);
  }, [q]);
  useEffect(() => {
    list.current?.children[i]?.scrollIntoView({ block: "nearest" });
  }, [i]);
  const run = (n: number) => {
    const c = items[n];
    if (!c) return;
    showOverlay(null);
    setTimeout(c.run, 80);
  };
  return (
    <Modal
      open={open}
      onClose={() => showOverlay(null)}
      label={t("commands")}
      align="top"
    >
      <div
        className="pal"
        role="combobox"
        aria-expanded="true"
        aria-haspopup="listbox"
      >
        <label className="fb-field">
          <IcSearchS aria-hidden="true" />
          <input
            ref={input}
            value={q}
            placeholder={t("pal_ph")}
            aria-label={t("pal_ph")}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setI((x) => Math.min(items.length - 1, x + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setI((x) => Math.max(0, x - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                run(i);
              }
            }}
          />
        </label>
        <div className="pal-list" ref={list} role="listbox">
          {items.length ? (
            items.map((c, n) => (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-selected={n === i}
                className={cx("item", n === i && "on")}
                onMouseMove={() => setI(n)}
                onClick={() => run(n)}
              >
                <c.icon aria-hidden="true" />
                <span className="tx">
                  <b>{label(c)}</b>
                </span>
                {c.shortcut && <span className="sc">{c.shortcut}</span>}
              </button>
            ))
          ) : (
            <div className="pal-none">{t("pal_none")}</div>
          )}
        </div>
      </div>
    </Modal>
  );
}
