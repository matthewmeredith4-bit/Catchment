// Catchment's own icon set (design build, 5 Dec 2026). Every icon is drawn on a 24 px grid with one stroke weight
// (1.75 px, round ends), as inline SVG. No stock icons, no emoji. icon('name') gives the markup.
(function () {
'use strict';
const P = {
  // navigation and chrome
  menu: '<path d="M12 3.5 20.5 8 12 12.5 3.5 8Z"/><path d="M3.5 12 12 16.5 20.5 12"/><path d="M3.5 16 12 20.5 20.5 16"/>', // the board, as stacked tiles
  settings: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  up: '<path d="M5.5 14.5 12 8l6.5 6.5"/>',
  down: '<path d="M5.5 9.5 12 16l6.5-6.5"/>',
  next: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6v.4"/>',
  tick: '<path d="M5 12.5 10 17.5 19 7"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  minus: '<path d="M5.5 12h13"/>',
  spinner: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5"/>',
  turnl: '<path d="M19 13a7 7 0 1 1-2.6-5.4"/><path d="M17 3.500v4.500h-4.500"/>',
  turnr: '<path d="M5 13a7 7 0 1 0 2.600-5.400"/><path d="M7 3.500v4.500h4.500"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M12 5.5 14.2 12 12 18.5 9.8 12Z"/><path d="M9.8 12h4.4"/>',
  // the run
  play: '<path d="M8 5.5v13l10.5-6.5Z"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  skip: '<path d="M5.5 6v12l8.5-6Z"/><path d="M18 6v12"/>',
  replay: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M4.5 4.5v4h4"/>',
  undo: '<path d="M8.5 6 4.5 10l4 4"/><path d="M4.5 10H14a5.5 5.5 0 0 1 0 11h-3"/>',
  clear: '<path d="M4.5 19.5h15"/><path d="M7.4 16.5 4.9 14a1.4 1.4 0 0 1 0-2l7.5-7.5a1.4 1.4 0 0 1 2 0l4.6 4.6a1.4 1.4 0 0 1 0 2l-5.4 5.4Z"/><path d="M9 8l7 7"/>', // an eraser
  today: '<path d="M5.5 9.5 12 4l6.5 5.5v9.5h-13Z"/><path d="M12 10v6M9 13h6"/>',
  save: '<path d="M5.5 4.5h10l3 3v12h-13Z"/><path d="M8.5 4.5v5h6v-5M8.5 19.5v-6h7v6"/>',
  // the tools
  hospital: '<path d="M4.5 20V9.5h6V5h9v15"/><path d="M3 20h18"/><path d="M15 8.5v4M13 10.5h4"/><path d="M7.5 13v1M7.5 16.5v1M15 16v4"/>',
  ambulance: '<path d="M3.5 16.5V8h10v8.5"/><path d="M13.5 10.5h3.8l3.2 3.2v2.8h-1.5"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/><path d="M9.3 17h5.9M3.5 16.5h2.2"/><path d="M8.5 10.2v3.6M6.7 12h3.6"/>',
  gp: '<path d="M7 4.5v5a4 4 0 0 0 8 0v-5"/><path d="M11 13.5v2a4.5 4.5 0 0 0 9 0v-1"/><circle cx="20" cy="12.5" r="1.8"/><path d="M5.5 4.5h3M13.5 4.5h3"/>',
  staff: '<circle cx="12" cy="7.5" r="3.2"/><path d="M5 20c.6-4 3.3-6 7-6s6.400 2 7 6"/><path d="M12 15.500v3M10.500 17h3"/>',
  care: '<path d="M4 11.5 12 4.500l8 7"/><path d="M6 10v9.500h12V10"/><path d="M12 17.500c-3-2-3.600-3.300-3.600-4.400a1.900 1.900 0 0 1 3.600-.8 1.900 1.900 0 0 1 3.600.8c0 1.100-.6 2.400-3.600 4.400Z"/>',
  mental: '<path d="M5 5.500h14a1.500 1.500 0 0 1 1.500 1.500v8a1.500 1.500 0 0 1-1.500 1.500h-6l-4.500 3.500v-3.500H5A1.500 1.500 0 0 1 3.500 15V7A1.500 1.500 0 0 1 5 5.500Z"/><path d="M8.500 11h.01M12 11h.01M15.500 11h.01"/>',
  measures: '<path d="M12 3.500 19.500 6.500v5c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9v-5Z"/><path d="M9 12l2.200 2.200L15.200 10"/>',
  // reading
  sources: '<path d="M4.500 5.500c2.500-1 5-1 7.500.5v13.500c-2.500-1.500-5-1.500-7.500-.5Z"/><path d="M19.500 5.500c-2.500-1-5-1-7.500.5v13.500c2.500-1.500 5-1.500 7.500-.5Z"/>',
  learned: '<path d="M9 17.500h6M10 20.500h4"/><path d="M12 3.500a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2v.1h5v-.1c0-.8.4-1.500 1-2A6 6 0 0 0 12 3.500Z"/>',
  news: '<path d="M4.500 5.500h12v13a1.500 1.500 0 0 0 3 0V9h-3"/><path d="M4.500 5.500v13a1.500 1.500 0 0 0 1.500 1.500h12"/><path d="M7.500 9h6M7.500 12.500h6M7.500 16h4"/>',
  phone: '<path d="M6.500 4.500h3l1.500 4-2 1.500a10 10 0 0 0 5 5l1.500-2 4 1.500v3a1.500 1.500 0 0 1-1.600 1.500A14.500 14.500 0 0 1 5 6.100 1.500 1.500 0 0 1 6.500 4.500Z"/>',
  share: '<path d="M12 15V4.500M8 8l4-3.500L16 8"/><path d="M6 12.500v6h12v-6"/>',
  sound: '<path d="M4.500 10v4h3l4.500 3.500v-11L7.500 10Z"/><path d="M15.500 9.500a3.500 3.500 0 0 1 0 5M17.800 7a7 7 0 0 1 0 10"/>',
  mute: '<path d="M4.500 10v4h3l4.500 3.500v-11L7.500 10Z"/><path d="M16 10l4 4M20 10l-4 4"/>',
  theme: '<path d="M12 3.500 20.500 8v8L12 20.500 3.500 16V8Z"/><path d="M3.500 8 12 12.500 20.500 8M12 12.500v8"/>',
  help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.700a2.600 2.600 0 0 1 5 .8c0 1.700-2.500 2-2.500 3.700"/><path d="M12 17v.4"/>',
  focus: '<path d="M4.500 9V4.500H9M15 4.500h4.500V9M19.500 15v4.500H15M9 19.500H4.500V15"/>'
};
const icon = (name, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || '') + '</svg>';
// a button's inside: an icon and (optionally) a label that stays in the page for screen readers and the checks
const label = (name, text, hideText) => icon(name) + '<span class="' + (hideText ? 'sr' : 'btn-label') + '">' + text + '</span>';
window.CatchmentIcons = { icon, label, names: Object.keys(P) };
})();
