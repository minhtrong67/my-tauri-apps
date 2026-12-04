// Small Fluent controls shared by the popup and the settings page (no native <select>).

/** Single-choice segmented control with a sliding pill. */
function createSegmented(host, options, value, onChange, label) {
  host.className = "seg";
  host.setAttribute("role", "radiogroup");
  if (label) host.setAttribute("aria-label", label);
  host.style.setProperty("--n", options.length);
  host.innerHTML = '<span class="seg-pill" aria-hidden="true"></span>';
  const btns = options.map((o) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.textContent = o.label;
    b.onclick = () => { if (o.value !== value) { set(o.value); onChange(o.value); } };
    host.appendChild(b);
    return b;
  });
  function set(v) {
    value = v;
    const i = Math.max(0, options.findIndex((o) => o.value === v));
    host.style.setProperty("--i", i);
    btns.forEach((b, j) => { b.setAttribute("aria-checked", j === i); b.classList.toggle("on", j === i); });
  }
  set(value);
  return { set };
}

/** Custom dropdown (combobox + listbox) with keyboard support. */
function createSelect(host, options, value, onChange, label) {
  host.className = "select-host";
  host.innerHTML = "";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "select";
  btn.setAttribute("role", "combobox");
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  if (label) btn.setAttribute("aria-label", label);
  const val = document.createElement("span");
  const chev = document.createElement("span");
  chev.className = "chev";
  chev.setAttribute("aria-hidden", "true");
  btn.append(val, chev);
  const list = document.createElement("ul");
  list.className = "sel-list";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  host.append(btn, list);
  let active = 0;

  const render = () => {
    const cur = options.find((o) => o.value === value);
    val.textContent = cur ? cur.label : "";
    list.innerHTML = "";
    options.forEach((o, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", o.value === value);
      li.className = (o.value === value ? "on " : "") + (i === active ? "act" : "");
      li.textContent = o.label;
      li.onmouseenter = () => { active = i; mark(); };
      li.onmousedown = (e) => e.preventDefault();
      li.onclick = () => pick(o.value);
      list.appendChild(li);
    });
  };
  const mark = () => [...list.children].forEach((li, i) => li.classList.toggle("act", i === active));
  const open = () => {
    active = Math.max(0, options.findIndex((o) => o.value === value));
    render();
    list.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    list.children[active]?.scrollIntoView({ block: "nearest" });
  };
  const close = (refocus) => {
    list.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (refocus) btn.focus();
  };
  const pick = (v) => { value = v; render(); close(true); onChange(v); };

  btn.onclick = () => (list.hidden ? open() : close(true));
  btn.onkeydown = (e) => {
    if (list.hidden) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); open(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(options.length - 1, active + 1); mark(); list.children[active]?.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(0, active - 1); mark(); list.children[active]?.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(options[active].value); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") close(false);
  };
  document.addEventListener("mousedown", (e) => { if (!host.contains(e.target)) close(false); });
  render();
  return { set: (v) => { value = v; render(); }, setOptions: (o) => { options = o; render(); } };
}
