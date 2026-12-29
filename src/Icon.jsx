const P = {
  left:'M14 6l-6 6 6 6', right:'M10 6l6 6-6 6',
  utensils:'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 1-4 4-4 8h4', leaf:'M5 19C5 9 11 4 20 4c0 10-6 15-15 15zm0 0l7-7', meat:'M14 4a6 6 0 016 6c0 4-5 6-8 5l-3 3a2 2 0 11-3-3l3-3c-1-3 1-8 5-8z',
  egg:'M12 3c4 0 7 7 7 11a7 7 0 01-14 0c0-4 3-11 7-11z', wheat:'M12 21V8m0 0l-4-4m4 4l4-4m-4 9L8 9m4 4l4-4m-4 9l-4-4m4 4l4-4', can:'M6 5c0-3 12-3 12 0v14c0 3-12 3-12 0zm0 0c0 3 12 3 12 0',
  copy:'M9 9h11v11H9zM5 15H4V4h11v1', repeat:'M4 11a6 6 0 016-6h9m-3-3l3 3-3 3M20 13a6 6 0 01-6 6H5m3 3l-3-3 3-3', lock:'M6 11h12v10H6zm3 0V7a3 3 0 016 0v4', unlock:'M6 11h12v10H6zm3 0V7a3 3 0 016-1',
  check:'M5 13l4 4L19 7', x:'M6 6l12 12M18 6L6 18', clock:'M12 3a9 9 0 100 18 9 9 0 000-18zm0 4v5l3 2', warn:'M12 4l9 16H3zm0 6v4m0 3v.01', undo:'M9 6L4 11l5 5M4 11h10a6 6 0 010 12',
  trash:'M4 7h16M9 7V4h6v3m-9 0l1 14h10l1-14', heart:'M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z', basket:'M3 10h18l-2 10H5zm4 0l4-6m6 6l-4-6', cart:'M3 4h3l2 11h10l2-8H7m2 13v.01m8-.01v.01',
  print:'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', bulb:'M9 18h6m-5 3h4M12 3a6 6 0 00-3 11v1h6v-1a6 6 0 00-3-11z', book:'M4 5c3-2 6-1 8 1 2-2 5-3 8-1v14c-3-2-6-1-8 1-2-2-5-3-8-1zm8 1v14',
  pencil:'M4 20l1-5L16 4l4 4L9 19zm10-14l4 4', calendar:'M4 6h16v15H4zm0 5h16M8 3v5m8-5v5', chart:'M4 20h16M7 17v-6m5 6V6m5 11v-9', menu:'M4 7h16M4 12h16M4 17h16', gear:'M10.08 4.85L10.44 2.12L13.56 2.12L13.92 4.85L15.70 5.59L17.88 3.91L20.09 6.12L18.41 8.30L19.15 10.08L21.88 10.44L21.88 13.56L19.15 13.92L18.41 15.70L20.09 17.88L17.88 20.09L15.70 18.41L13.92 19.15L13.56 21.88L10.44 21.88L10.08 19.15L8.30 18.41L6.12 20.09L3.91 17.88L5.59 15.70L4.85 13.92L2.12 13.56L2.12 10.44L4.85 10.08L5.59 8.30L3.91 6.12L6.12 3.91L8.30 5.59ZM15.2 12a3.2 3.2 0 11-6.4 0 3.2 3.2 0 016.4 0z',
  swap:'M4 8h15l-4-4m5 12H5l4 4', thumb:'M17 14V2M9 18.1L10 14H4.2a2 2 0 01-1.9-2.6l2.3-8A2 2 0 016.5 2H20a2 2 0 012 2v8a2 2 0 01-2 2h-2.8a2 2 0 00-1.8 1.1L12 22a3.1 3.1 0 01-3-3.9z', save:'M5 4h12l3 3v13H5zm3 0v5h7V4m-7 16v-6h8v6', star:'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z'
};
export default function Icon({ n }) {
  return <svg className={`ico ${n}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n === 'heartfill' ? P.heart : P[n] || P.utensils} fill={n === 'heartfill' ? 'currentColor' : 'none'} /></svg>;
}
