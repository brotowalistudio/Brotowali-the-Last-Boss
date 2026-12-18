// @tugas: Helper lokalisasi tx(), peta label tipe/status quest (TP, ST), dan ikon SVG
const tx=(k,...a)=>((LANG[S.lang]||LANG.en)[k]??LANG.en[k]??LANG.id[k]??k).replace(/\{(\d)\}/g,(_,i)=>a[i]??'');
// Peta label tampilan untuk lima tipe quest (bos, mini, elite, monster, daily)
const TP={get bos(){return tx('tp_bos')},get mini(){return tx('tp_mini')},get elite(){return tx('tp_elite')},get monster(){return tx('tp_monster')},get daily(){return tx('tp_daily')}};
const ST={get belum(){return tx('st_belum')},get berjalan(){return tx('st_berjalan')},get selesai(){return tx('st_selesai')}};
const loc=()=>S.lang==='en'?'en-US':'id-ID';
const LV=['Pemula','Menengah','Mahir']; // nilai tersimpan tetap Indonesia (kompatibel dengan data lama); tampilan lewat tx('lv_0..2')

/* Pembantu monogram vektor 4 huruf MBTI (tajam di ukuran 24x24 piksel dengan bingkai sesuai 4 kelompok temperamen) */
const mbtiSvg=code=>{
  const f=code.includes('NT')?'<polygon points="6.5,2.5 17.5,2.5 21.5,6.5 21.5,17.5 17.5,21.5 6.5,21.5 2.5,17.5 2.5,6.5"/>'
    :code.includes('NF')?'<circle cx="12" cy="12" r="9.5"/>'
    :code[1]==='S'&&code[3]==='J'?'<rect x="2.5" y="2.5" width="19" height="19" rx="2.2"/>'
    :'<rect x="2.5" y="2.5" width="19" height="19" rx="6.2"/>';
  const gl=(ch,x)=>({
    I:`M${x+1.4} 9.2v5.6`,
    E:`M${x+2.6} 9.2H${x}v5.6h2.6M${x} 12h2.1`,
    N:`M${x} 14.8V9.2l2.8 5.6V9.2`,
    S:`M${x+2.6} 9.8c-.4-.5-1.1-.6-1.8-.6-.8 0-1.3.4-1.3 1.1 0 1.6 3.2 1.2 3.2 3 0 .9-.7 1.5-1.7 1.5-.8 0-1.4-.2-1.8-.7`,
    T:`M${x-.2} 9.2h3.2M${x+1.4} 9.2v5.6`,
    F:`M${x+2.6} 9.2H${x}v5.6M${x} 12h2.1`,
    J:`M${x+2.4} 9.2v4.1a1.4 1.4 0 0 1-2.6.7`,
    P:`M${x} 14.8V9.2h1.5a1.3 1.3 0 0 1 0 2.6H${x}`
  }[ch]||'');
  const d=[...code].map((c,i)=>gl(c,4.6+i*4)).join('');
  return `${f}<path d="${d}" stroke-width="1.6"/>`;
};

const ICONS={
 /* kognitif dan karakteristik */
 brain:'<path d="M12 5a3 3 0 0 0-5.7-1.3A3.5 3.5 0 0 0 4 10a3.5 3.5 0 0 0 .5 6.3A3.5 3.5 0 0 0 9 20a3 3 0 0 0 3-2.5z"/><path d="M12 5a3 3 0 0 1 5.7-1.3A3.5 3.5 0 0 1 20 10a3.5 3.5 0 0 1-.5 6.3A3.5 3.5 0 0 1 15 20a3 3 0 0 1-3-2.5z"/><path d="M7.5 10.5H10M14 13.5h2.5"/>',
 bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
 sparkles:'<path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8z"/><path d="M18 3v4M16 5h4M18 15v4M16 17h4"/>',
 eye:'<path d="M2 12s3.7-6.5 10-6.5S22 12 22 12s-3.7 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 ear:'<path d="M7 9a5 5 0 0 1 10 0c0 3-2.5 4-3 6a3 3 0 0 1-5.5 1.5"/><path d="M10 9a2 2 0 0 1 4 0c0 1.3-1 1.7-1.5 2.5"/>',
 hand:'<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 14a1.5 1.5 0 0 1 2.5-1.7L8 14"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
 puzzle:'<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4z"/>',
 flame:'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4 .3 1.2 1 2 1.8 2.2C10.5 8 11 5.5 12 3z"/>',
 waves:'<path d="M3 8c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0M3 14c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0M3 20c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 layers:'<path d="M12 3 21 8 12 13 3 8z"/><path d="M3 12l9 5 9-5"/><path d="M3 16l9 5 9-5"/>',
 lightbulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.6 1 1.4 1 2.1h5c0-.7.3-1.5 1-2.1A6 6 0 0 0 12 3z"/>',
 infinity:'<path d="M12 12c-2-2.5-3.5-4-5.5-4a4 4 0 1 0 0 8c2 0 3.5-1.5 5.5-4zc2-2.5 3.5-4 5.5-4a4 4 0 1 1 0 8c-2 0-3.5-1.5-5.5-4z"/>',
 feather:'<path d="M19 5c-7 0-12 4-12 11l-2 4M19 5c0 6-4 11-11 11M5 20 14 11"/>',
 shield:'<path d="M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
 atom:'<circle cx="12" cy="12" r="1.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)"/>',
 prism:'<path d="M12 4 3 19h18z"/><path d="M12 4v15M3 19l9-5 9 5"/>',
 scale:'<path d="M12 4v16M8 20h8M5 8h14"/><path d="m5 8-2.5 5h5zM19 8l-2.5 5h5z"/>',
 hourglass:'<path d="M7 3h10M7 21h10M8 3c0 5 4 6 4 9s-4 4-4 9M16 3c0 5-4 6-4 9s4 4 4 9"/>',
 sprout:'<path d="M12 20v-8"/><path d="M12 12c0-4 3-7 7-7 0 4-3 7-7 7z"/><path d="M12 15c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6z"/>',
 magnet:'<path d="M6 4v7a6 6 0 0 0 12 0V4"/><path d="M6 4h3.5v4H6zM14.5 4H18v4h-3.5z"/>',
 crystal:'<path d="M12 2 6 8l6 14 6-14z"/><path d="M6 8h12M12 2v20"/>',
 lotus:'<path d="M12 5c2.2 3 2.5 6.5 0 10-2.5-3.5-2.2-7 0-10z"/><path d="M12 15c-3.5-1-6-3.5-6.5-7 3.2.5 5.5 2.5 6.5 7z"/><path d="M12 15c3.5-1 6-3.5 6.5-7-3.2.5-5.5 2.5-6.5 7z"/><path d="M4 17c2.5 1.5 5 2 8 2s5.5-.5 8-2"/>',
 mirror:'<ellipse cx="12" cy="10" rx="5.5" ry="7"/><path d="M12 17v4M8.5 21h7M10 8l3-2M10 11.5l4-2.5"/>',
 link:'<path d="M10 14a4 4 0 0 1 0-5.7l2.5-2.5a4 4 0 0 1 5.7 5.7l-1.3 1.3"/><path d="M14 10a4 4 0 0 1 0 5.7l-2.5 2.5a4 4 0 0 1-5.7-5.7l1.3-1.3"/>',
 maze:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h8v6H8v-3M16 4v11h-4M12 20v-2"/>',
 wind:'<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 12h15a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3 16h8a2 2 0 1 1-2 2"/>',
 gem:'<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 5 3-5M12 9v11"/>',
 phoenix:'<path d="M12 3c1.5 2.5 1.5 5 0 7-1.5-2-1.5-4.5 0-7z"/><path d="M12 10c-3.5-2-7-1.5-9 1 3 0 5.5 1.5 7 4"/><path d="M12 10c3.5-2 7-1.5 9 1-3 0-5.5 1.5-7 4"/><path d="M12 12v8M9 18l3 3 3-3"/>',
 radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/><path d="M12 12 18.5 5.5"/>',
 mask:'<path d="M5 5h14v6a7 7 0 0 1-14 0z"/><path d="M8.5 9.5h.01M15.5 9.5h.01M9 13.5q3 2.5 6 0"/>',
 crown:'<path d="M4 18h16M5 18 3.5 8l4.8 4L12 6l3.7 6 4.8-4L19 18z"/>',
 tree:'<path d="M12 21v-7M8 21h8"/><path d="M12 3 6 11h4l-3 5h10l-3-5h4z"/>',
 cloud:'<path d="M7 18h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 9a4.5 4.5 0 0 0 0 9z"/>',
 smile:'<circle cx="12" cy="12" r="9"/><path d="M8.5 10h.01M15.5 10h.01M8.5 14.5q3.5 3 7 0"/>',
 pentagon:'<path d="m12 3 8.5 6.2-3.2 10H6.7l-3.2-10z"/><path d="M12 12V3M12 12l8.5-2.8M12 12l-3.3 7.2M12 12l3.3 7.2M12 12 3.5 9.2"/>',
 wheel:'<circle cx="12" cy="12" r="9"/><path d="M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5"/>',
 solo:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 17c.8-2 2.4-3 4.5-3s3.7 1 4.5 3"/>',
 crowd:'<circle cx="12" cy="8" r="2.5"/><circle cx="5.5" cy="10" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M7.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M2 18c0-2 1.3-3.5 3.5-3.5M22 18c0-2-1.3-3.5-3.5-3.5"/>',
 overlap:'<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
 yinyang:'<circle cx="12" cy="12" r="9"/><path d="M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9"/><path d="M12 7.5h.01M12 16.5h.01"/>',
 fingerprint:'<path d="M6 11a6 6 0 0 1 12 0v2M9 20c-1-2-1.5-4-1.5-6.5a4.5 4.5 0 0 1 9 0c0 2 .3 4 1 5.5M12 20c-.7-2-1-4-1-6.5a1 1 0 0 1 2 0c0 2.5.5 4.5 1.5 6.5"/>',
 thermo:'<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 8v8"/>',
 /* skill dan bidang keahlian */
 code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
 terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
 pen:'<path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="m14 7 3 3"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.6-.4-1-.4-1.6 0-.8.6-1.5 1.5-1.5H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><path d="M7.5 11h.01M10 7h.01M15 7h.01"/>',
 music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
 camera:'<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
 book:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7h6"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 chart:'<path d="M3 20h18M7 20v-7M12 20V5M17 20V10"/>',
 calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
 wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
 cpu:'<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
 users:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6M18 14.5c1.8.8 3 2.6 3 5.5"/>',
 heart:'<path d="M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.3 12 20 12 20z"/>',
 leaf:'<path d="M5 19C5 10 10 4 20 4c0 10-5 16-14 16"/><path d="M4 21c3-7 6-10 11-12"/>',
 utensils:'<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18"/><path d="M17 21V3c-2.5 1.5-3.5 5-3.5 8H17"/>',
 dumbbell:'<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',
 game:'<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M17.5 13.5h.01"/>',
 briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 13h18"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 award:'<circle cx="12" cy="9" r="6"/><path d="m9 14.5-1.5 6.5 4.5-2.5 4.5 2.5-1.5-6.5"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/>',
 anchor:'<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4 14a8 8 0 0 0 16 0M4 14l-1.5-2.5M20 14l1.5-2.5"/>',
 cube:'<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
 map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 megaphone:'<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18.5 9.5a3.5 3.5 0 0 1 0 5M7.5 14l1 5h2.5l-1-4.5"/>',
 scissors:'<circle cx="6" cy="6.5" r="2.7"/><circle cx="6" cy="17.5" r="2.7"/><path d="M8.2 8 20 18.5M8.2 16 20 5.5"/>',
 headphones:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
 coffee:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H15.5M8 3v3M12 3v3"/>',
 rocket:'<path d="M12 3c3 2.5 5 6 5 10l-2 3H9l-2-3c0-4 2-7.5 5-10z"/><circle cx="12" cy="10" r="1.7"/><path d="M9 16l-2.5 3M15 16l2.5 3M12 17.5v3"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
 sliders:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10M4 12h4M12 12h8"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="10" cy="12" r="2"/>',
 grid:'<rect x="4" y="4" width="7" height="7" rx="1.2"/><rect x="13" y="4" width="7" height="7" rx="1.2"/><rect x="4" y="13" width="7" height="7" rx="1.2"/><rect x="13" y="13" width="7" height="7" rx="1.2"/>',
 database:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
 server:'<rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/><path d="M8 7h.01M8 17h.01M12 7h4M12 17h4"/>',
 bug:'<ellipse cx="12" cy="13" rx="4.5" ry="5.5"/><path d="M9.5 7.5a2.5 2.5 0 0 1 5 0M4 10h3.5M16.5 10H20M3.5 14h4M16.5 14h4M5 18l3-2M19 18l-3-2"/>',
 git:'<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M6 8.2v7.6M8.2 6h4.8a3 3 0 0 1 3 3v.8"/>',
 mobile:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 6h2M12 18h.01"/>',
 layout:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
 robot:'<rect x="5" y="7" width="14" height="11" rx="2"/><path d="M12 3v4M9 3h6M9 12h.01M15 12h.01M9.5 15h5M3 12h2M19 12h2"/>',
 flask:'<path d="M9 3h6M10 3v5l-5 9a1.5 1.5 0 0 0 1.3 2.2h11.4A1.5 1.5 0 0 0 19 17l-5-9V3"/><path d="M7.5 14h9"/>',
 dna:'<path d="M7 3c0 5 10 4 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 4-10 9s10 4 10 9"/><path d="M8.5 6h7M8.5 18h7"/>',
 telescope:'<path d="m4 11 13-5 2 5-13 5z"/><path d="m12 14-3 7M12 14l3 7M12 14v7"/>',
 microscope:'<path d="M6 20h12M9 20v-3a5 5 0 0 1 5-5"/><path d="m11 5 3 3-4 4-3-3z"/><path d="M8 14h6"/>',
 grad:'<path d="M2 9 12 4l10 5-10 5z"/><path d="M6 11.5v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5M21 9.5v5"/>',
 translate:'<path d="M4 6h9M8.5 4v2M5 6c0 4 3 7 7 8M11 6c-1 3.5-3.5 6.5-7 8"/><path d="m13 19 3.5-8 3.5 8M14 16.5h5"/>',
 film:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
 brush:'<path d="m14 4 6 6-8 8H6v-6z"/><path d="M6 18c-1.5 0-3 1-3 2.5 2 0 3.5-.5 4.5-1.5"/>',
 guitar:'<path d="m15 4 5 5-2 2-5-5z"/><path d="m14 7-4 4"/><circle cx="8.5" cy="15.5" r="4.5"/><circle cx="8.5" cy="15.5" r="1.2"/>',
 origami:'<path d="M3 11 12 4l9 7-9 9z"/><path d="M12 4v16M3 11h18"/>',
 needle:'<path d="M18 4a2.5 2.5 0 0 1 1.8 4.3L6 20"/><path d="M5 14c3-2 6 2 9 0s5-2 6 0"/>',
 wallet:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12.5h5M17.5 12.5h.01M5 6V4.5A1.5 1.5 0 0 1 6.5 3H18"/>',
 coins:'<circle cx="9" cy="10" r="5"/><path d="M14.5 9.5a5 5 0 1 1-4.8 6.5"/>',
 cart:'<path d="M3 5h2l2.2 9.5a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.4-1L21 8H6"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>',
 handshake:'<path d="m3 11 5-5 4 3 4-3 5 5-5 5-4-2-4 2z"/>',
 gavel:'<path d="m14 5 5 5-3 3-5-5z"/><path d="m12.5 11.5-7 7"/><path d="M4 20h8"/>',
 medal:'<path d="M8 3h8l-2 6h-4z"/><circle cx="12" cy="15" r="5"/>',
 trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v5M8 20h8"/>',
 bike:'<circle cx="6.5" cy="16.5" r="3.5"/><circle cx="17.5" cy="16.5" r="3.5"/><path d="M6.5 16.5 10 10h4l3.5 6.5M10 10l2.5 6.5M9 7h3"/>',
 swim:'<circle cx="15" cy="7" r="2"/><path d="m6 13 4-3 4 2 4-2"/><path d="M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
 meditate:'<circle cx="12" cy="6" r="2.2"/><path d="M12 10v5M8 12l4-2 4 2M6 18c2-2 4-3 6-3s4 1 6 3"/>',
 firstaid:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6M12 10v5M9.5 12.5h5"/>',
 hammer:'<path d="m14 6 4 4-9 9-3-3z"/><path d="m12 4 6 6 2-2-6-6z"/>',
 car:'<path d="M5 13 7 7h10l2 6v5H5z"/><circle cx="8" cy="15.5" r="1.2"/><circle cx="16" cy="15.5" r="1.2"/><path d="M5 13h14"/>',
 plane:'<path d="M12 3v18M4 13l8-4 8 4M8 20l4-2 4 2"/>',
 tent:'<path d="M3 19 12 5l9 14z"/><path d="M12 5v14M9.5 19 12 14l2.5 5"/>',
 flower:'<circle cx="12" cy="9" r="2.2"/><path d="M12 4a2.5 2.5 0 0 1 2.2 3.7A2.5 2.5 0 0 1 14.2 12 2.5 2.5 0 0 1 9.8 12a2.5 2.5 0 0 1 0-4.3A2.5 2.5 0 0 1 12 4z"/><path d="M12 13v8M9 17h6"/>',
 paw:'<circle cx="7" cy="9" r="1.5"/><circle cx="10.5" cy="6.5" r="1.5"/><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17" cy="9" r="1.5"/><path d="M8 15.5c0-2 2-3.5 4-3.5s4 1.5 4 3.5c0 1.8-1.8 2.5-4 2.5s-4-.7-4-2.5z"/>',
 cake:'<rect x="4" y="11" width="16" height="8" rx="1.5"/><path d="M4 14.5c2 1.2 4 1.2 6 0s4-1.2 6 0 3 1.2 4 0M12 7v4M12 5.5c.8-.8.8-2 0-2.5-.8.5-.8 1.7 0 2.5z"/>',
 chess:'<path d="M8 19h8M9 16h6l-1-6h-4z"/><circle cx="12" cy="7" r="2.2"/><path d="M12 3v2"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
 newspaper:'<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v10a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4"/>',
 share:'<circle cx="17.5" cy="6" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="m8.7 10.8 6.6-3.6M8.7 13.2l6.6 3.6"/>',
 /* ikon lama Kepribadian (dipertahankan untuk kompatibilitas data versi sebelumnya) */
 zodiac:'<circle cx="12" cy="12" r="9"/><path d="m8 15 3-5 3 3 2-4"/><circle cx="8" cy="15" r="1" fill="currentColor"/><circle cx="11" cy="10" r="1" fill="currentColor"/><circle cx="14" cy="13" r="1" fill="currentColor"/><circle cx="16" cy="9" r="1" fill="currentColor"/>',
 enneagram:'<circle cx="12" cy="12" r="9"/><path d="m12 3 7.8 13.5H4.2zM6 6l9 12.5M18 6 9 18.5"/>',
 mbti:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 4v16M4 12h16"/>',
 /* 12 Zodiak (glif astrologi klasik) */
 zodiac_aries:'<path d="M12 20V9a4 4 0 0 0-8 0c0 1.5.8 2.8 2 3.5"/><path d="M12 9a4 4 0 0 1 8 0c0 1.5-.8 2.8-2 3.5"/>',
 zodiac_taurus:'<circle cx="12" cy="14.5" r="5.5"/><path d="M6 4.5c0 3 2.7 4.5 6 4.5s6-1.5 6-4.5"/>',
 zodiac_gemini:'<path d="M5 4.5c4.5 2 9.5 2 14 0M5 19.5c4.5-2 9.5-2 14 0M9 6v12M15 6v12"/>',
 zodiac_cancer:'<circle cx="7.5" cy="9" r="3"/><circle cx="16.5" cy="15" r="3"/><path d="M7.5 6C13 6 17.5 8 19.5 11.5M16.5 18C11 18 6.5 16 4.5 12.5"/>',
 zodiac_leo:'<circle cx="7.5" cy="15.5" r="3"/><path d="M10.2 14.2C9.5 11 9.5 6 13.5 6c3.2 0 4.5 2.5 3.5 6.5-.8 3.2-.5 5.5 1.5 5.5 1 0 1.8-.8 2-2"/>',
 zodiac_virgo:'<path d="M4.5 6v10M4.5 8.5c0-2 3-2 3 0v7.5M7.5 8.5c0-2 3-2 3 0v8c0 2.5 2 3.5 4.5 2.5M10.5 10c2.5-2.5 5.5-2 5.5.5 0 3.5-3.5 6.5-6.5 8.5"/>',
 zodiac_libra:'<path d="M4 18.5h16M4 14.5h4.5a4 4 0 1 1 7 0H20"/>',
 zodiac_scorpio:'<path d="M4.5 6v10M4.5 8.5c0-2 3-2 3 0v7.5M7.5 8.5c0-2 3-2 3 0v7c0 2 1.2 3 3 3h4.5M16 16.5l2.5 2-2.5 2"/>',
 zodiac_sagittarius:'<path d="M5 19 19 5M12 5h7v7M7 11l6 6"/>',
 zodiac_capricorn:'<path d="M4.5 6l4.5 11L13.5 6v9.5a3.5 3.5 0 1 0 3.5-3.5c-2 0-3.5 1.5-3.5 3.5 0 2.8-1.5 4.5-3.5 5"/>',
 zodiac_aquarius:'<path d="M3.5 9.5 7 6.5l3.5 3 3.5-3 3.5 3 3-2.5M3.5 15.5 7 12.5l3.5 3 3.5-3 3.5 3 3-2.5"/>',
 zodiac_pisces:'<path d="M6.5 4.5c3.5 4.5 3.5 10.5 0 15M17.5 4.5c-3.5 4.5-3.5 10.5 0 15M4.5 12h15"/>',
 /* 9 Enneagram (angka 1-9 dalam bingkai lingkaran) */
 enn_1:'<circle cx="12" cy="12" r="9.5"/><path d="M10.2 9.5 12.2 8v8M9.8 16h4.6"/>',
 enn_2:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 10a2.5 2.5 0 0 1 5 0c0 2.2-5 3.8-5 6h5"/>',
 enn_3:'<circle cx="12" cy="12" r="9.5"/><path d="M9.6 8.5h4.6l-2.4 3.2a2.4 2.4 0 1 1-2.3 3.5"/>',
 enn_4:'<circle cx="12" cy="12" r="9.5"/><path d="M13.6 16V8l-4.4 5.5h5.4"/>',
 enn_5:'<circle cx="12" cy="12" r="9.5"/><path d="M14.4 8H10v3.6a2.6 2.6 0 1 1-.4 3.8"/>',
 enn_6:'<circle cx="12" cy="12" r="9.5"/><path d="M14 8.5c-2.8 0-4.5 2.2-4.5 5a2.5 2.5 0 1 0 5 0 2.3 2.3 0 0 0-4.6-.3"/>',
 enn_7:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 8.2h5L11 16"/>',
 enn_8:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="9.9" r="1.9"/><circle cx="12" cy="14" r="2.2"/>',
 enn_9:'<circle cx="12" cy="12" r="9.5"/><path d="M10 15.5c2.8 0 4.5-2.2 4.5-5a2.5 2.5 0 1 0-5 0 2.3 2.3 0 0 0 4.6.3"/>',
 /* 16 MBTI (monogram 4 huruf tajam di 24x24 dengan variasi bingkai 4 temperamen) */
 mbti_intj:mbtiSvg('INTJ'),mbti_intp:mbtiSvg('INTP'),mbti_entj:mbtiSvg('ENTJ'),mbti_entp:mbtiSvg('ENTP'),
 mbti_infj:mbtiSvg('INFJ'),mbti_infp:mbtiSvg('INFP'),mbti_enfj:mbtiSvg('ENFJ'),mbti_enfp:mbtiSvg('ENFP'),
 mbti_istj:mbtiSvg('ISTJ'),mbti_isfj:mbtiSvg('ISFJ'),mbti_estj:mbtiSvg('ESTJ'),mbti_esfj:mbtiSvg('ESFJ'),
 mbti_istp:mbtiSvg('ISTP'),mbti_isfp:mbtiSvg('ISFP'),mbti_estp:mbtiSvg('ESTP'),mbti_esfp:mbtiSvg('ESFP'),
 /* ikon khusus Sedang dipelajari */
 bookopen:'<path d="M3 5.5C5 4.5 8.5 4.5 12 6.5c3.5-2 7-2 9-1V19c-2-1-5.5-1-9 1-3.5-2-7-2-9-1z"/><path d="M12 6.5V20"/>',
 notebook:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4"/>',
 laptop:'<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19"/>',
 course:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="m10.5 8.5 4 2.5-4 2.5z"/><path d="M8 21h8M12 17v4"/>',
 certificate:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M7 8.5h10M7 11.5h5"/><path d="m16 16-1 5 2-1 2 1-1-5"/>',
 bookmark:'<path d="M7 3h10v18l-5-4-5 4z"/>',
 flashcards:'<rect x="3" y="8" width="13" height="10" rx="1.5"/><path d="M8 8V6.5A1.5 1.5 0 0 1 9.5 5h10A1.5 1.5 0 0 1 21 6.5v8a1.5 1.5 0 0 1-1.5 1.5H16"/>',
 podcast:'<circle cx="12" cy="10" r="2"/><path d="M8 14a5.5 5.5 0 1 1 8 0M6 17a9 9 0 1 1 12 0M12 13v8"/>',
 checklist:'<path d="m4 7 1.5 1.5L8 6M4 13l1.5 1.5L8 12M4 19l1.5 1.5L8 18M11 7h9M11 13h9M11 19h9"/>',
 chat:'<path d="M4 5h16v11H11l-4 4v-4H4z"/>',
 /* ikon khusus Hobi */
 run:'<circle cx="15" cy="5" r="2"/><path d="M13 8l-3.5 4.5 3.5 2.5-2 5M9.5 12.5 6 13.5M13 8l4 3 3-1M13 15l4 1.5V20"/>',
 soccer:'<circle cx="12" cy="12" r="9"/><path d="m12 8 3.5 2.5-1.3 4h-4.4l-1.3-4zM12 3v5M15.5 10.5 20 9M14.2 14.5l2.8 3.8M9.8 14.5 7 18.3M8.5 10.5 4 9"/>',
 basketball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.5 5.5c3 3 3 10 0 13M18.5 5.5c-3 3-3 10 0 13"/>',
 racket:'<ellipse cx="14" cy="9" rx="5" ry="6.5" transform="rotate(40 14 9)"/><path d="m10 13-6 6M11.5 6.5l5 5"/>',
 fish:'<path d="M3 12c3-5.5 9-6 13-3l5-3v12l-5-3c-4 3-10 2.5-13-3z"/><path d="M7.5 11h.01"/>',
 mountain:'<path d="m3 19 6-11 4 7 2-3 6 7z"/>',
 yarn:'<circle cx="12" cy="12" r="8"/><path d="M5 9c4 1 8 1 14 0M5 14c4-1 9-1 14 1M9 4.5c-1 5 0 10 3 15"/>',
 pot:'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 10h2M20 10h2M8 6c0-1.5 1.5-1.5 1.5-3M13 6c0-1.5 1.5-1.5 1.5-3"/>',
 vinyl:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 12h.01M6 8c1.5-2 3.5-3 6-3"/>',
 tv:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M9 3l3 3 3-3"/>',
 vase:'<path d="M9 3h6M10 3v3c-3 2-4 5-4 8 0 4 2 7 6 7s6-3 6-7c0-3-1-6-4-8V3"/>',
 binoculars:'<circle cx="7" cy="15" r="3.5"/><circle cx="17" cy="15" r="3.5"/><path d="M7 11.5V5h3v6.5M17 11.5V5h-3v6.5M10 8h4"/>',
 /* ikon menu bawah (tidak masuk pemilih ikon profil) */
 sword:'<g transform="rotate(45 12 12)"><path d="M12 2.5 14 5v10h-4V5z"/><path d="M7.5 15h9M12 15v4.5"/><circle cx="12" cy="21" r="1"/></g>',
 bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
 idcard:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.5-1.7 1.8-2.6 3.2-2.6s2.7.9 3.2 2.6M14.5 10h4M14.5 14h3"/>',
 gear:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2.3"/><path stroke-width="3" stroke-linecap="butt" d="M12 2.8v3.2M12 18v3.2M2.8 12H6M18 12h3.2M16.2 7.8l2.3-2.3M7.8 7.8 5.5 5.5M16.2 16.2l2.3 2.3M7.8 16.2l-2.3 2.3"/>'};
const hasI=k=>Object.prototype.hasOwnProperty.call(ICONS,k);
const ico=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[hasI(k)?k:'star']+'</svg>';
const PERS_GRP=[ // 3 sistem Kepribadian (total 37 ikon): [kunci sub-judul, daftar kunci ikon]
 ['ig_zod',['zodiac_aries','zodiac_taurus','zodiac_gemini','zodiac_cancer','zodiac_leo','zodiac_virgo','zodiac_libra','zodiac_scorpio','zodiac_sagittarius','zodiac_capricorn','zodiac_aquarius','zodiac_pisces']],
 ['ig_enn',['enn_1','enn_2','enn_3','enn_4','enn_5','enn_6','enn_7','enn_8','enn_9']],
 ['ig_mbti',['mbti_intj','mbti_intp','mbti_entj','mbti_entp','mbti_infj','mbti_infp','mbti_enfj','mbti_enfp','mbti_istj','mbti_isfj','mbti_estj','mbti_esfj','mbti_istp','mbti_isfp','mbti_estp','mbti_esfp']]];
const IG={ // urutan di pemilih ikon: kog = Karakteristik (termasuk ikon sifat umum), skl = Keahlian, pers = 37 ikon Kepribadian, lrn = Sedang dipelajari, hob = Hobi
 kog:['brain','bolt','sparkles','eye','ear','hand','compass','puzzle','flame','waves','target','layers','lightbulb','feather','shield','sun','moon','atom','prism','scale','hourglass','sprout','lotus','mirror','link','maze','wind','phoenix','radar','mask','crown','cloud','smile','pentagon','wheel','solo','crowd','overlap','yinyang','fingerprint','thermo'],
 skl:['code','terminal','pen','palette','music','camera','book','globe','chart','calc','wrench','cpu','mic','users','heart','utensils','dumbbell','game','briefcase','search','award','megaphone','scissors','headphones','database','server','bug','git','mobile','layout','robot','flask','dna','telescope','microscope','grad','translate','film','brush','guitar','origami','needle','wallet','coins','cart','handshake','gavel','medal','trophy','bike','swim','meditate','firstaid','hammer','car','plane','tent','flower','paw','cake','chess','newspaper','share'],
 pers:PERS_GRP.flatMap(([,L])=>L),
 lrn:['bookopen','book','notebook','bookmark','flashcards','checklist','course','laptop','podcast','certificate','grad','chat','translate','globe','code','terminal','cpu','robot','database','git','mobile','layout','calc','chart','flask','atom','dna','microscope','telescope','gavel','wallet','coins','firstaid','newspaper','pen','palette','music','guitar','mic','camera','film','brain','lightbulb','target'],
 hob:['palette','brush','music','guitar','vinyl','headphones','mic','camera','film','tv','book','pen','game','chess','dice','puzzle','dumbbell','run','bike','swim','soccer','basketball','racket','mountain','tent','fish','binoculars','plane','car','utensils','pot','cake','coffee','leaf','flower','sprout','paw','origami','needle','yarn','vase','hammer','meditate','newspaper']};
const IGK={personality:'pers',learning:'lrn',hobbies:'hob'}, DI={personality:'sparkles',hobbies:'palette',learning:'book'}; // kunci daftar ikon dan ikon bawaan tiap grup baris
const ICL={brain:'Berpikir',bolt:'Hyperfocus',sparkles:'Kreatif',eye:'Visual',ear:'Auditori',hand:'Kinestetik',compass:'Penjelajah',puzzle:'Logika',flame:'Semangat',waves:'Adaptif',target:'Fokus',layers:'Sistem',lightbulb:'Ide',infinity:'Tak terbatas',feather:'Tenang',shield:'Tangguh',sun:'Optimis',moon:'Reflektif',
 code:'Pemrograman',terminal:'CLI / sistem',pen:'Menulis',palette:'Desain / seni',music:'Musik',camera:'Foto / video',book:'Riset',globe:'Bahasa',chart:'Data',calc:'Matematika',wrench:'Teknik',cpu:'Elektronik / AI',mic:'Public speaking',users:'Kepemimpinan',heart:'Empati',leaf:'Alam',utensils:'Memasak',dumbbell:'Olahraga',game:'Game / strategi',briefcase:'Bisnis',clock:'Waktu',search:'Investigasi',star:'Bintang',award:'Prestasi',key:'Kunci',anchor:'Jangkar',cube:'Struktur',map:'Peta',folder:'Arsip',megaphone:'Promosi',scissors:'Editing',headphones:'Audio',coffee:'Santai',rocket:'Peluncuran',check:'Selesai',sliders:'Penyesuaian',grid:'Tata letak',
 atom:'Analitis',prism:'Perspektif',scale:'Adil / seimbang',hourglass:'Sabar',sprout:'Bertumbuh',magnet:'Antusias',crystal:'Intuitif',lotus:'Mindful',mirror:'Introspektif',link:'Konektif',maze:'Strategis',wind:'Fleksibel',gem:'Perfeksionis',phoenix:'Bangkit lagi',radar:'Peka',mask:'Ekspresif',crown:'Berwibawa',tree:'Konsisten',cloud:'Imajinatif',smile:'Ramah',database:'Basis data',server:'Server / cloud',bug:'Debugging / QA',git:'Kontrol versi',mobile:'Aplikasi mobile',layout:'UI / UX',robot:'Robotika / otomasi',flask:'Sains / kimia',dna:'Biologi / genetika',telescope:'Astronomi',microscope:'Laboratorium',grad:'Akademik / mengajar',translate:'Penerjemahan',film:'Sinematografi',brush:'Melukis / ilustrasi',guitar:'Alat musik',origami:'Kerajinan tangan',needle:'Menjahit / fesyen',wallet:'Keuangan pribadi',coins:'Investasi / akuntansi',cart:'E-commerce / ritel',handshake:'Negosiasi / relasi',gavel:'Hukum / kebijakan',medal:'Kompetisi / prestasi',trophy:'Juara / pencapaian',bike:'Bersepeda / kardio',swim:'Berenang',meditate:'Meditasi / yoga',firstaid:'Kesehatan / P3K',hammer:'Pertukangan / DIY',car:'Otomotif / berkendara',plane:'Perjalanan / aviasi',tent:'Berkemah / alam bebas',flower:'Berkebun / botani',paw:'Perawatan hewan',cake:'Baking / kue',chess:'Catur / taktik',dice:'Permainan papan',newspaper:'Jurnalisme / berita',share:'Media sosial / komunitas',
 pentagon:'Big Five',wheel:'Tipe warna / DISC',solo:'Introvert',crowd:'Ekstrovert',overlap:'Ambivert',yinyang:'Keseimbangan',fingerprint:'Unik',thermo:'Temperamen',
 zodiac:'Zodiak',enneagram:'Enneagram',mbti:'MBTI',
 zodiac_aries:'Aries',zodiac_taurus:'Taurus',zodiac_gemini:'Gemini',zodiac_cancer:'Cancer',zodiac_leo:'Leo',zodiac_virgo:'Virgo',zodiac_libra:'Libra',zodiac_scorpio:'Scorpio',zodiac_sagittarius:'Sagitarius',zodiac_capricorn:'Kaprikornus',zodiac_aquarius:'Akuarius',zodiac_pisces:'Pises',
 enn_1:'Tipe 1',enn_2:'Tipe 2',enn_3:'Tipe 3',enn_4:'Tipe 4',enn_5:'Tipe 5',enn_6:'Tipe 6',enn_7:'Tipe 7',enn_8:'Tipe 8',enn_9:'Tipe 9',
 mbti_intj:'INTJ',mbti_intp:'INTP',mbti_entj:'ENTJ',mbti_entp:'ENTP',mbti_infj:'INFJ',mbti_infp:'INFP',mbti_enfj:'ENFJ',mbti_enfp:'ENFP',mbti_istj:'ISTJ',mbti_isfj:'ISFJ',mbti_estj:'ESTJ',mbti_esfj:'ESFJ',mbti_istp:'ISTP',mbti_isfp:'ISFP',mbti_estp:'ESTP',mbti_esfp:'ESFP',
 bookopen:'Membaca / belajar',notebook:'Catatan belajar',laptop:'Belajar online',course:'Kursus / video',certificate:'Sertifikasi',bookmark:'Daftar bacaan',flashcards:'Hafalan',podcast:'Podcast / audio',checklist:'Kurikulum',chat:'Latihan bicara',run:'Lari',soccer:'Sepak bola',basketball:'Basket',racket:'Badminton / tenis',fish:'Memancing',mountain:'Mendaki',yarn:'Merajut',pot:'Masak',vinyl:'Koleksi musik',tv:'Menonton',vase:'Keramik',binoculars:'Mengamati burung'};
const ICLE={brain:'Thinking',bolt:'Hyperfocus',sparkles:'Creative',eye:'Visual',ear:'Auditory',hand:'Kinesthetic',compass:'Explorer',puzzle:'Logic',flame:'Passion',waves:'Adaptive',target:'Focus',layers:'Systems',lightbulb:'Ideas',infinity:'Limitless',feather:'Calm',shield:'Resilient',sun:'Optimistic',moon:'Reflective',code:'Programming',terminal:'CLI / systems',pen:'Writing',palette:'Design / art',music:'Music',camera:'Photo / video',book:'Research',globe:'Languages',chart:'Data',calc:'Math',wrench:'Engineering',cpu:'Electronics / AI',mic:'Public speaking',users:'Leadership',heart:'Empathy',leaf:'Nature',utensils:'Cooking',dumbbell:'Sports',game:'Games / strategy',briefcase:'Business',clock:'Time',search:'Investigation',star:'Star',award:'Achievement',key:'Key',anchor:'Anchor',cube:'Structure',map:'Map',folder:'Archive',megaphone:'Promotion',scissors:'Editing',headphones:'Audio',coffee:'Relaxed',rocket:'Launch',check:'Done',sliders:'Tuning',grid:'Layout',
 atom:'Analytical',prism:'Perspective',scale:'Balanced',hourglass:'Patient',sprout:'Growth mindset',magnet:'Driven',crystal:'Intuitive',lotus:'Mindful',mirror:'Introspective',link:'Connective',maze:'Strategic',wind:'Flexible',gem:'Detail-oriented',phoenix:'Resilient spirit',radar:'Perceptive',mask:'Expressive',crown:'Decisive',tree:'Grounded',cloud:'Imaginative',smile:'Warm / friendly',database:'Databases',server:'Server / cloud',bug:'Debugging / QA',git:'Version control',mobile:'Mobile apps',layout:'UI / UX',robot:'Robotics / automation',flask:'Science / chemistry',dna:'Biology / genetics',telescope:'Astronomy',microscope:'Laboratory',grad:'Teaching / academic',translate:'Translation',film:'Filmmaking',brush:'Painting / illustration',guitar:'Musical instrument',origami:'Handicraft / origami',needle:'Sewing / fashion',wallet:'Personal finance',coins:'Investing / accounting',cart:'E-commerce / retail',handshake:'Negotiation / networking',gavel:'Law / policy',medal:'Competition',trophy:'Championship',bike:'Cycling / cardio',swim:'Swimming',meditate:'Meditation / yoga',firstaid:'Health / first aid',hammer:'Woodworking / DIY',car:'Automotive / driving',plane:'Travel / aviation',tent:'Camping / outdoors',flower:'Gardening / botany',paw:'Animal care',cake:'Baking / pastry',chess:'Chess / tactics',dice:'Board games',newspaper:'Journalism / news',share:'Social media / community',
 pentagon:'Big Five',wheel:'Color / DISC type',solo:'Introvert',crowd:'Extrovert',overlap:'Ambivert',yinyang:'Balance',fingerprint:'Unique',thermo:'Temperament',
 zodiac:'Zodiac',enneagram:'Enneagram',mbti:'MBTI',
 zodiac_aries:'Aries',zodiac_taurus:'Taurus',zodiac_gemini:'Gemini',zodiac_cancer:'Cancer',zodiac_leo:'Leo',zodiac_virgo:'Virgo',zodiac_libra:'Libra',zodiac_scorpio:'Scorpio',zodiac_sagittarius:'Sagittarius',zodiac_capricorn:'Capricorn',zodiac_aquarius:'Aquarius',zodiac_pisces:'Pisces',
 enn_1:'Type 1',enn_2:'Type 2',enn_3:'Type 3',enn_4:'Type 4',enn_5:'Type 5',enn_6:'Type 6',enn_7:'Type 7',enn_8:'Type 8',enn_9:'Type 9',
 mbti_intj:'INTJ',mbti_intp:'INTP',mbti_entj:'ENTJ',mbti_entp:'ENTP',mbti_infj:'INFJ',mbti_infp:'INFP',mbti_enfj:'ENFJ',mbti_enfp:'ENFP',mbti_istj:'ISTJ',mbti_isfj:'ISFJ',mbti_estj:'ESTJ',mbti_esfj:'ESFJ',mbti_istp:'ISTP',mbti_isfp:'ISFP',mbti_estp:'ESTP',mbti_esfp:'ESFP',
 bookopen:'Reading / studying',notebook:'Study notes',laptop:'Online learning',course:'Course / video',certificate:'Certification',bookmark:'Reading list',flashcards:'Flashcards',podcast:'Podcast / audio',checklist:'Curriculum',chat:'Speaking practice',run:'Running',soccer:'Soccer',basketball:'Basketball',racket:'Badminton / tennis',fish:'Fishing',mountain:'Hiking',yarn:'Knitting',pot:'Cooking',vinyl:'Music collecting',tv:'Watching',vase:'Pottery',binoculars:'Birdwatching'};
const icl=k=>(S.lang==='en'?ICLE:ICL)[k]||ICL[k]||k;

function cleanPhotoIds(v,max){ // id foto yang menempel di item; byte gambar sendiri ada di IndexedDB
  if(!max||!Array.isArray(v))return [];
  const out=[];
  for(const id of v){
    if(typeof id!=='string')continue;
    const s=id.replace(/[^\w.-]/g,'').slice(0,40);
    if(!s||out.includes(s))continue;
    out.push(s);if(out.length>=max)break}
  return out}
/* ===== 6b. DATA AWAL & PENYIMPANAN (ubah isi Shop awal, koin per item, lama kunci di sini) ===== */
