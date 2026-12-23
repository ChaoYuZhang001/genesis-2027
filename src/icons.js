const glyphs={
  astrolabe:'<circle cx="24" cy="24" r="17.2"/><ellipse cx="24" cy="24" rx="25" ry="7.5" transform="rotate(-36 24 24)"/><path d="M24 2L26.6 21.3L36.5 24 26.6 26.6 24 46 21.4 26.6 11.5 24 21.4 21.3Z" fill="currentColor" stroke-width=".55"/><circle cx="38" cy="14" r="2" fill="currentColor"/><path d="M5 24H9M39 24H43M12 12l2 2m20 20 2 2"/>',
  fullscreen:'<path d="M3.7 9V4H9M15 4h5.3v5M3.7 15v5H9m6 0h5.3v-5"/>',
  exitFull:'<path d="M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5"/>',
  tune:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>',
  play:'<path stroke-width="1" fill="currentColor" d="M6 4.55a1.05 1.05 0 0 1 1.58-.9l12.16 7.44a1.05 1.05 0 0 1 0 1.82L7.58 20.35A1.05 1.05 0 0 1 6 19.45Z"/>',
  pause:'<path stroke-width="3.6" d="M7.5 5v14m9-14v14"/>',
  compass:'<circle cx="12" cy="12" r="9.25"/><path d="m16.5 7.5-2.8 6.2-6.2 2.8 2.8-6.2Z"/><circle cx="12" cy="12" r=".74" fill="currentColor"/>',
  film:'<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M6.2 5v14M17.8 5v14M3 9h3m-3 5.8h3M18 9h3m-3 5.8h3M10.5 9.3v5.4l4.2-2.7Z"/>',
  picture:'<rect x="3" y="3.4" width="18" height="17.2" rx="2.5"/><circle cx="8.4" cy="8.6" r="1.6"/><path d="m4 17.5 4.1-4.2 2.8 2.7 5.5-5.5 4.5 4.6"/>',
  letter:'<path d="m2.7 10 8.2 5.3a2 2 0 0 0 2.2 0l8.2-5.3m-17 10.5h15.4a1.6 1.6 0 0 0 1.6-1.6V9.5L12 3 2.7 9.5v9.4a1.6 1.6 0 0 0 1.6 1.6Z"/>',
  arrow:'<path d="M5.5 18.5 18.5 5.5m-10.7 0h10.7v10.7"/>',
  star:'<path d="m12 1.5 2.65 7.8L22.5 12l-7.85 2.66L12 22.5l-2.65-7.84L1.5 12l7.85-2.7Z" fill="currentColor"/>',
  pin:'<path d="M19 10c0 5-7 11.5-7 11.5S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.55"/>',
  burst:'<path d="M11.9 4.2V1.8m0 20.4v-2.5M4.2 12H1.9m20.2 0h-2.4M6.6 6.6 4.7 4.7m14.6 14.6-1.9-1.9m-10.8 0-1.9 1.9M19.3 4.7l-1.9 1.9M9.9 7.1 9 4.7m5.1 12.2 1 2.4M7.1 14 4.7 15m12.2-5 2.4-1m-12.2.9L4.7 9m12.2 5 2.4 1M10 16.9l-1 2.4m5-12.2 1-2.4"/><circle cx="12" cy="12" r="1.4"/>',
  cake:'<path d="M2 20.6h20m-18 0v-8.2A2.4 2.4 0 0 1 6.4 10h11.2a2.4 2.4 0 0 1 2.4 2.4v8.2M4 14q2 4 4 .3 2 3.7 4 0 2 3.7 4 0 2 3.7 4-.3m-8-4V7m-4 3V7.7m8 2.3V7.7M12 2c3.75 4.6-3.75 4.6 0 0Z"/>',
  mic:'<rect x="8.5" y="2" width="7" height="12.5" rx="3.5"/><path d="M5.2 11.5a6.8 6.8 0 0 0 13.6 0M12 18.3v3.2m-3.3 0h6.6"/>',
  camera:'<path d="M9 4h6l1.7 3H20a1.8 1.8 0 0 1 1.8 1.8v9.1a1.8 1.8 0 0 1-1.8 1.8H4a1.8 1.8 0 0 1-1.8-1.8V8.8A1.8 1.8 0 0 1 4 7h3.3Z"/><circle cx="12" cy="13" r="4"/>',
  chapters:'<path d="M8.5 6h12m-12 6h12m-12 6h12M3.5 6h.4m-.4 6h.4m-.4 6h.4"/>',
  replay:'<path d="M5 7A8.6 8.6 0 1 1 3.6 15M4 3v6h6"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  send:'<path d="M21 3 3 10l7 3 3.5 8L21 3Zm0 0L10 13"/>',
  down:'<path d="M12 3v12m-5-5 5 5 5-5M3.5 16v4.5h17V16"/>',
  go:'<path d="m9 5 7 7-7 7"/>'
}
export function icon(id){
  const size=id==='astrolabe'?48:24
  return `<svg class="icon" viewBox="0 0 ${size} ${size}" aria-hidden="true">${glyphs[id]}</svg>`
}
export function mountIcons(){
  document.querySelectorAll('[data-ico]').forEach(n=>n.innerHTML=icon(n.dataset.ico))
}
