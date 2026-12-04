// Runs before first paint (MV3 forbids inline scripts): applies the saved color mode without a flash.
try {
  const p = localStorage.getItem("cr.theme");
  if (p === "light" || p === "dark") document.documentElement.dataset.theme = p;
} catch (_) {}
