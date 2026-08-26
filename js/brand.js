/* Brand tokens + semantic themes.
   Templates never reference a hex directly -- they ask the theme for a role
   (bg, ink, accent...). Add a theme here and every card can wear it. */
(function () {
  const PC = (window.PC = window.PC || {});

  const BRAND = {
    woodsmoke: '#0F1110', // background
    charcoal:  '#2A2D2B', // secondary background
    everglade: '#1F3A2E', // headers / hover
    axolotl:   '#4E6B4A', // accents / buttons
    walnut:    '#6B4F3A', // warm contrast
    shadow:    '#8A6A4F', // warm contrast
    locust:    '#A3B18A', // subtle highlights
    cararra:   '#EDECE8', // text
  };

  const B = BRAND;

  /* role map:
     bg      page/card ground        ink      primary text
     panel   secondary surface       muted    supporting text
     accent  button / bar fill       onAccent text on accent
     rule    hairlines & bar tracks  glow     supporting ink on photos
     photo   what a photo is darkened with, so full-bleed cards stay
             legible even when the palette itself is light             */
  const THEMES = {
    woodsmoke: {
      label: 'Woodsmoke', swatch: [B.woodsmoke, B.locust, B.axolotl],
      bg: B.woodsmoke, panel: B.charcoal, ink: B.cararra, muted: B.locust,
      accent: B.axolotl, onAccent: B.cararra, rule: B.locust, glow: B.locust, photo: B.woodsmoke,
    },
    everglade: {
      label: 'Everglade', swatch: [B.everglade, B.cararra, B.locust],
      bg: B.everglade, panel: B.woodsmoke, ink: B.cararra, muted: B.locust,
      accent: B.locust, onAccent: B.woodsmoke, rule: B.locust, glow: B.locust, photo: B.everglade,
    },
    /* Warm counterpart to Woodsmoke. Ink is Cararra rather than Woodsmoke:
       dark type on either warm tone tops out around 3.8:1, light type on
       Walnut clears 6:1. */
    walnut: {
      label: 'Walnut', swatch: [B.walnut, B.cararra, B.locust],
      bg: B.walnut, panel: B.charcoal, ink: B.cararra, muted: B.locust,
      accent: B.woodsmoke, onAccent: B.cararra, rule: B.locust, glow: B.locust, photo: B.woodsmoke,
    },
    cararra: {
      label: 'Cararra', swatch: [B.cararra, B.everglade, B.axolotl],
      bg: B.cararra, panel: '#DEDDD6', ink: B.woodsmoke, muted: B.axolotl,
      accent: B.everglade, onAccent: B.cararra, rule: B.axolotl, glow: B.locust, photo: B.woodsmoke,
    },
  };

  PC.BRAND = BRAND;
  PC.THEMES = THEMES;
})();
