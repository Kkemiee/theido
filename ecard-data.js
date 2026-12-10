/* THEIDO animated e-cards: central registry (collections, templates, music, defaults, storage).
   To add, hide, replace or retire a design, change ECARD_TEMPLATES below. Nothing else needs to change.
   Every design uses the SAME structure (ecard.js). A design only supplies its look:
   colours, fonts, artwork (SVG) and motion settings. */

/* ---------- collections ---------- */
var ECARD_COLLECTIONS = [
  { id: 'islamic', name: 'Islamic Collection', langs: ['ms', 'en'], status: 'published' },
  { id: 'classic', name: 'Classic Collection', langs: ['en', 'ms'], status: 'published' },
  { id: 'cultural', name: 'Cultural Collection', langs: ['en', 'ms'], status: 'published' }
];

/* ---------- templates ----------
   Each entry is ONE VERSION of ONE design. A published invitation stores templateId + templateVersion,
   so changing a design means adding a new version here; existing invitations keep their old one.
   status: 'published' (shown to new customers) | 'hidden' | 'retired' (not offered, still served to existing invitations). */
var ECARD_TEMPLATES = [
  {
    id: 'isl-emerald-arch', version: 1, status: 'published', collection: 'islamic',
    name: 'Emerald Arch', desc: 'A gold-lined mosque arch over deep emerald, with swaying lanterns and soft star twinkles.',
    bismillah: true, nameOrder: 'groom-first',
    theme: {
      bg: '#0B3630', cover: '#F3EEDF', coverEdge: '#E4DAC0', panel: 'rgba(250,245,232,.94)', ink: '#22332E', muted: '#5D6C65',
      accent: '#C9A24B', accentDeep: '#8A6A1E', onAccent: '#2A2008', bar: '#082823', barInk: '#E9D9A8', hero: '#F7EBC6',
      script: "'Pinyon Script','Great Vibes','Snell Roundhand',cursive", serif: "'Cormorant Garamond',Georgia,serif", sans: "'Inter',system-ui,sans-serif"
    },
    motion: { sway: true, twinkle: true },
    art: function () {
      var sp = function (x, y, s, d) { return '<path class="ec-twinkle" style="animation-delay:' + d + 's" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 -8 L1.8 -1.8 L8 0 L1.8 1.8 L0 8 L-1.8 1.8 L-8 0 L-1.8 -1.8Z" fill="#F3D98B"/>'; };
      var lantern = function (x, len, d) {
        return '<g class="ec-sway" style="transform-origin:' + x + 'px 0;animation-delay:' + d + 's"><line x1="' + x + '" y1="0" x2="' + x + '" y2="' + len + '" stroke="#C9A24B" stroke-width="1.2"/>' +
          '<path d="M' + x + ' ' + len + 'l15 13v34l-15 13l-15 -13v-34z" fill="#C9A24B" fill-opacity=".9" stroke="#F3D98B" stroke-width="1"/>' +
          '<path d="M' + x + ' ' + (len + 10) + 'l8 8v24l-8 8l-8 -8v-24z" fill="#FFF3C4" fill-opacity=".85"/>' +
          '<circle cx="' + x + '" cy="' + (len + 74) + '" r="3" fill="#C9A24B"/></g>';
      };
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<defs><linearGradient id="eaBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F4A40"/><stop offset=".55" stop-color="#0B3630"/><stop offset="1" stop-color="#072420"/></linearGradient>' +
        '<radialGradient id="eaGlow" cx=".5" cy=".36" r=".55"><stop offset="0" stop-color="#E8C766" stop-opacity=".32"/><stop offset="1" stop-color="#E8C766" stop-opacity="0"/></radialGradient>' +
        '<pattern id="eaStar" width="56" height="56" patternUnits="userSpaceOnUse"><g fill="none" stroke="#C9A24B" stroke-width=".8" opacity=".2"><rect x="12" y="12" width="32" height="32"/><rect x="12" y="12" width="32" height="32" transform="rotate(45 28 28)"/><circle cx="28" cy="28" r="6"/></g></pattern></defs>' +
        '<rect width="400" height="800" fill="url(#eaBg)"/><rect width="400" height="800" fill="url(#eaStar)"/><rect width="400" height="800" fill="url(#eaGlow)"/>' +
        '<path d="M44 800V384C44 274 130 196 200 118C270 196 356 274 356 384V800" fill="#0A2F29" fill-opacity=".6" stroke="#C9A24B" stroke-width="3"/>' +
        '<path d="M64 800V388C64 288 138 218 200 148C262 218 336 288 336 388V800" fill="none" stroke="#C9A24B" stroke-width="1.2" opacity=".75"/>' +
        '<path d="M80 800V392C80 302 144 240 200 178C256 240 320 302 320 392V800" fill="none" stroke="#C9A24B" stroke-width=".9" opacity=".45" stroke-dasharray="2 5"/>' +
        '<g transform="translate(200 96)"><path d="M-6 -15A15 15 0 1 0 -6 15A11.5 11.5 0 1 1 -6 -15Z" fill="#C9A24B"/><path d="M11 -9l2 4.4 4.8 .5-3.6 3.2 1.1 4.7-4.3-2.5-4.3 2.5 1.1-4.7-3.6-3.2 4.8-.5z" fill="#F3D98B"/></g>' +
        lantern(116, 20, 0) + lantern(284, 40, -1.4) +
        sp(70, 120, 1, 0) + sp(332, 96, .8, -.8) + sp(40, 300, .7, -1.6) + sp(362, 330, 1, -.4) + sp(150, 64, .6, -2.2) + sp(250, 40, .7, -1.2) + sp(58, 520, .6, -.2) + sp(346, 560, .8, -1.9) +
        '<g fill="#051C19"><rect x="-6" y="640" width="30" height="170"/><path d="M-6 640l15 -34l15 34z"/><rect x="376" y="660" width="30" height="150"/><path d="M376 660l15 -34l15 34z"/><path d="M0 800V740a50 50 0 0 1 100 0V800z" opacity=".7"/><path d="M300 800V750a50 50 0 0 1 100 0V800z" opacity=".7"/></g>' +
        '</svg>';
    }
  }
  ,{
    id: 'isl-lily-garden', version: 1, status: 'published', collection: 'islamic',
    name: 'Lily Garden', desc: 'Lily of the valley and white anemones on soft blush pink, with a plum seal and an arched name frame.',
    bismillah: true, nameOrder: 'groom-first',
    theme: {
      bg: '#F6DCE4', page: '#EBCDD7', cover: '#EEDFE9', coverEdge: '#E3CFDD', panel: 'rgba(255,250,251,.9)', ink: '#3F2337', muted: '#7B5F70',
      accent: '#7A3B63', accentDeep: '#5C2A4B', onAccent: '#FFF4F7', bar: '#5C2A4B', barInk: '#F4DDE6', hero: '#5C2A4B',
      names: '#5C2A4B', namesShadow: '0 1px 0 rgba(255,255,255,.6)', line: 'rgba(122,59,99,.3)', line2: 'rgba(122,59,99,.22)', chip: 'rgba(122,59,99,.09)', credit: '#6E4A62',
      seal: '#5C2A4B', sealRing: '#CDB48A', sealInk: '#F7E9CF', sealSmall: '#E4CB8C',
      script: "'Pinyon Script','Great Vibes','Snell Roundhand',cursive", serif: "'Cormorant Garamond',Georgia,serif", sans: "'Inter',system-ui,sans-serif"
    },
    motion: { sway: true, twinkle: true },
    art: function () { return lilyArt('page'); },
    coverArt: function () { return lilyArt('cover'); },
    heroArt: function () {
      return '<div style="position:absolute;left:50%;top:50%;width:min(80%,330px);height:min(66vh,540px);transform:translate(-50%,-53%);border-radius:999px;background:rgba(255,252,252,.93);border:1.5px solid #D8C2A0;box-shadow:inset 0 0 0 7px rgba(255,255,255,.75),inset 0 0 0 8px rgba(216,194,160,.55),0 18px 40px rgba(92,42,75,.12)">' +
        '<div style="position:absolute;right:-34px;top:-30px;width:150px;height:150px">' + lilyCluster(1) + '</div>' +
        '<div style="position:absolute;left:-36px;bottom:-34px;width:170px;height:170px">' + lilyCluster(2) + '</div></div>';
    }
  }
,{
    id: 'cls-ivory-rose', version: 1, status: 'published', collection: 'classic',
    name: 'Ivory Rose', desc: 'Soft ivory with a fine gold frame, blush roses and eucalyptus that sway gently.',
    bismillah: false, nameOrder: 'bride-first',
    theme: {
      bg: '#F4EDE3', page: '#EDE3D6', cover: '#FBF7F0', coverEdge: '#E6DACA', panel: 'rgba(255,253,249,.94)', ink: '#3A3330', muted: '#7A706A',
      accent: '#B8975A', accentDeep: '#8C6E38', onAccent: '#FFFDF8', bar: '#3A3330', barInk: '#EFE4CF', hero: '#3A3330',
      names: '#3A3330', namesShadow: '0 1px 0 rgba(255,255,255,.7)', line: 'rgba(184,151,90,.35)', line2: 'rgba(184,151,90,.25)', chip: 'rgba(184,151,90,.1)', credit: '#7A6A58',
      seal: '#B8975A', sealRing: '#E7D7B5', sealInk: '#FFFDF8', sealSmall: '#F3E6C8',
      script: "'Pinyon Script','Great Vibes','Snell Roundhand',cursive", serif: "'Cormorant Garamond',Georgia,serif", sans: "'Inter',system-ui,sans-serif"
    },
    motion: { sway: true, twinkle: true },
    sample: { bride: 'Sophia Lee', groom: 'Ethan Wong', shortBride: 'Sophia', shortGroom: 'Ethan', parents: 'Mr & Mrs Lee Kok Wai  •  Mr & Mrs Wong Chee Meng', hashtag: '#EthanAndSophia', contactName: 'Mr Lee (Father)' },
    sampleText: {
      en: { type: 'Wedding Reception', message: 'Together with our families, we joyfully invite you to celebrate our wedding.', doa: 'Two hearts, one promise and a lifetime of joy ahead. Thank you for being part of our story.' },
      ms: { type: 'Majlis Resepsi', message: 'Bersama keluarga tercinta, kami dengan sukacitanya menjemput anda ke majlis perkahwinan kami.', doa: 'Dua hati, satu janji dan seumur hidup kebahagiaan. Terima kasih kerana menjadi sebahagian daripada kisah kami.' }
    },
    art: function () { return classicArt(false); },
    coverArt: function () { return classicArt(true); }
  }
  ,{
    id: 'cul-songket-diraja', version: 1, status: 'published', collection: 'cultural',
    name: 'Songket Diraja', desc: 'Royal Malay songket in maroon and gold, with a swaying wau bulan and bunga manggar.',
    bismillah: false, nameOrder: 'groom-first',
    theme: {
      bg: '#4A1422', page: '#3A0F1B', cover: '#F3E6CF', coverEdge: '#D9C29A', panel: 'rgba(253,246,234,.95)', ink: '#3B1520', muted: '#7A5A5F',
      accent: '#C9A04A', accentDeep: '#8E6A22', onAccent: '#2B0E16', bar: '#3B0F1B', barInk: '#EBD39A', hero: '#F3DFA8',
      seal: '#7E1B31', sealRing: '#D9B45C', sealInk: '#F6E3B0', sealSmall: '#E9CB7E',
      script: "'Pinyon Script','Great Vibes','Snell Roundhand',cursive", serif: "'Cormorant Garamond',Georgia,serif", sans: "'Inter',system-ui,sans-serif"
    },
    motion: { sway: true, twinkle: true },
    sample: { bride: 'Siti Hawa', groom: 'Adam Hakimi', shortBride: 'Hawa', shortGroom: 'Adam', hashtag: '#AdamHawaBersanding' },
    sampleText: {
      en: { type: 'Sanding Ceremony', doa: 'May this union be blessed with love, harmony and happiness, and bring our two families closer together.' },
      ms: { type: 'Majlis Sanding', doa: 'Semoga ikatan ini diberkati dengan kasih sayang, keharmonian dan kebahagiaan, serta mengeratkan silaturahim dua keluarga.' }
    },
    art: function () { return songketArt(false); },
    coverArt: function () { return songketArt(true); }
  }
];


/* ---------- Ivory Rose artwork (Classic, drawn for THEIDO) ---------- */
function classicRose(x, y, r, rot) {
  var p = '';
  for (var i = 0; i < 6; i++) p += '<ellipse cx="0" cy="' + (-r * 0.62) + '" rx="' + (r * 0.55) + '" ry="' + (r * 0.5) + '" transform="rotate(' + (i * 60) + ')" fill="#F4DCD6" stroke="#E2BFB6" stroke-width=".8"/>';
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')">' + p +
    '<circle r="' + (r * 0.72) + '" fill="#F7E5E0" stroke="#E2BFB6" stroke-width=".8"/>' +
    '<path d="M' + (-r * 0.5) + ' 0A' + (r * 0.5) + ' ' + (r * 0.5) + ' 0 1 1 ' + (r * 0.28) + ' ' + (r * 0.42) + '" fill="none" stroke="#D9AFA5" stroke-width="1"/>' +
    '<path d="M' + (-r * 0.28) + ' ' + (-r * 0.04) + 'A' + (r * 0.28) + ' ' + (r * 0.28) + ' 0 1 1 ' + (r * 0.14) + ' ' + (r * 0.24) + '" fill="none" stroke="#D9AFA5" stroke-width="1"/>' +
    '<circle r="' + (r * 0.09) + '" fill="#D9AFA5"/></g>';
}
function classicStem(x, y, len, ang, n) {
  var out = '<g transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')"><path d="M0 0Q' + (len * 0.15) + ' ' + (-len * 0.5) + ' 0 ' + (-len) + '" stroke="#97A890" stroke-width="1.3" fill="none"/>';
  for (var i = 1; i <= n; i++) {
    var t = i / (n + 1), yy = -len * t, side = i % 2 ? 1 : -1;
    out += '<ellipse cx="' + (side * 8) + '" cy="' + yy + '" rx="7" ry="5.5" fill="#B7C6B0" stroke="#97A890" stroke-width=".7" transform="rotate(' + (side * 20) + ' ' + (side * 8) + ' ' + yy + ')"/>';
  }
  return out + '</g>';
}
function classicCluster(x, y, rot, s) {
  return '<g class="ec-sway" style="transform-origin:' + x + 'px ' + y + 'px"><g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')">' +
    classicStem(0, 0, 120, 70, 7) + classicStem(0, 0, 100, 140, 6) + classicStem(0, 0, 80, 20, 5) +
    classicRose(10, 8, 30, 10) + classicRose(52, 34, 20, -20) + classicRose(-18, 44, 16, 30) +
    '<circle cx="70" cy="2" r="3" fill="#C9A86A"/><circle cx="-34" cy="16" r="2.4" fill="#C9A86A"/><circle cx="30" cy="70" r="2.6" fill="#C9A86A"/></g></g>';
}
function classicArt(cover) {
  var sp = function (x, y, s, d) { return '<path class="ec-twinkle" style="animation-delay:' + d + 's" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 -8 L1.6 -1.6 L8 0 L1.6 1.6 L0 8 L-1.6 1.6 L-8 0 L-1.6 -1.6Z" fill="#D7B877"/>'; };
  var corner = function (x, y, r) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')" fill="none" stroke="#B8975A" stroke-width="1"><path d="M0 0h26M0 0v26"/><path d="M6 6h14M6 6v14" opacity=".7"/><circle cx="6" cy="6" r="2" fill="#B8975A"/></g>'; };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><linearGradient id="crBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (cover ? '#FCF9F3' : '#FBF7F0') + '"/><stop offset="1" stop-color="' + (cover ? '#F1E8DA' : '#EFE5D6') + '"/></linearGradient>' +
    '<pattern id="crDots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="1.1" fill="#C9A86A" opacity=".35"/><path d="M0 13h4M22 13h4M13 0v4M13 22v4" stroke="#C9A86A" stroke-width=".5" opacity=".25"/></pattern>' +
    '<radialGradient id="crGlow" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="400" height="800" fill="url(#crBg)"/><rect width="400" height="800" fill="url(#crDots)"/><rect width="400" height="800" fill="url(#crGlow)"/>' +
    '<rect x="20" y="20" width="360" height="760" fill="none" stroke="#B8975A" stroke-width="1.4"/><rect x="30" y="30" width="340" height="740" fill="none" stroke="#B8975A" stroke-width=".6" opacity=".7"/>' +
    corner(30, 30, 0) + corner(370, 30, 90) + corner(370, 770, 180) + corner(30, 770, 270) +
    classicCluster(56, 84, 0, 1.15) + classicCluster(344, 650, 180, 1.15) +
    (cover ? '' : classicCluster(352, 150, 115, .7) + classicCluster(48, 560, -65, .7)) +
    sp(120, 60, .8, 0) + sp(300, 110, .9, -1.1) + sp(70, 340, .6, -2) + sp(340, 400, .7, -.6) + sp(90, 600, .7, -1.5) + sp(280, 690, .8, -2.4) +
    '</svg>';
}

/* ---------- Songket Diraja artwork (Cultural, drawn for THEIDO) ---------- */
function songketWau(x, y, s) {
  return '<g class="ec-sway" style="transform-origin:' + x + 'px ' + (y - 70 * s) + 'px;animation-duration:6.5s"><g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
    '<path d="M0 -70C10 -60 10 -48 0 -40C-10 -48 -10 -60 0 -70Z" fill="url(#sgGold)" stroke="#F6E3B0" stroke-width="1"/>' +
    '<path d="M0 -38C-30 -52 -78 -50 -104 -26C-70 -28 -36 -20 0 -8C36 -20 70 -28 104 -26C78 -50 30 -52 0 -38Z" fill="url(#sgGold)" stroke="#F6E3B0" stroke-width="1.2"/>' +
    '<path d="M-14 -36C-40 -44 -70 -40 -88 -28M14 -36C40 -44 70 -40 88 -28" fill="none" stroke="#7E1B31" stroke-width="1"/>' +
    '<path d="M0 10C-40 0 -90 10 -110 50C-96 44 -80 42 -66 46C-52 34 -24 30 0 36C24 30 52 34 66 46C80 42 96 44 110 50C90 10 40 0 0 10Z" fill="url(#sgGold)" stroke="#F6E3B0" stroke-width="1.2"/>' +
    '<path d="M-10 18C-40 14 -76 22 -94 42M10 18C40 14 76 22 94 42" fill="none" stroke="#7E1B31" stroke-width="1"/>' +
    '<path d="M0 -40V72" stroke="#F6E3B0" stroke-width="2"/>' +
    '<circle cy="-14" r="7" fill="#7E1B31" stroke="#F6E3B0" stroke-width="1.2"/><circle cy="-14" r="2.5" fill="#F6E3B0"/>' +
    '<path d="M0 72C-14 82 -24 98 -18 116M0 72C14 82 24 98 18 116M0 72V104" fill="none" stroke="#E6C77A" stroke-width="1.6" stroke-linecap="round"/>' +
    '<circle cx="-18" cy="118" r="3" fill="#E6C77A"/><circle cx="18" cy="118" r="3" fill="#E6C77A"/><circle cy="106" r="3" fill="#E6C77A"/></g></g>';
}
function songketManggar(x, base, h, dir, d) {
  var out = '<g class="ec-sway" style="transform-origin:' + x + 'px ' + base + 'px;animation-delay:' + d + 's"><path d="M' + x + ' ' + base + 'Q' + (x + dir * 10) + ' ' + (base - h * 0.5) + ' ' + x + ' ' + (base - h) + '" stroke="#C9A04A" stroke-width="2.4" fill="none"/>';
  for (var i = 0; i < 11; i++) {
    var t = 0.18 + i * 0.075, yy = base - h * t, w = 18 + i * 2.6, lift = 12 + i;
    [-1, 1].forEach(function (sd) {
      out += '<path d="M' + x + ' ' + yy + 'q' + (sd * w * 0.5) + ' ' + (-lift) + ' ' + (sd * w) + ' ' + (lift * 0.2) + '" stroke="#D9B45C" stroke-width="1.2" fill="none"/><circle cx="' + (x + sd * w) + '" cy="' + (yy + lift * 0.2) + '" r="2.4" fill="#F3D98B"/>';
    });
  }
  return out + '<path d="M' + x + ' ' + (base - h - 14) + 'l4 10l10 4l-10 4l-4 10l-4 -10l-10 -4l10 -4z" fill="#F3D98B"/></g>';
}
function songketBand(y, flip) {
  var t = '';
  for (var i = 0; i < 10; i++) {
    var x = i * 40;
    t += '<path d="M' + x + ' 52L' + (x + 20) + ' 10L' + (x + 40) + ' 52" fill="none" stroke="#D9B45C" stroke-width="1.4"/><path d="M' + (x + 8) + ' 52L' + (x + 20) + ' 26L' + (x + 32) + ' 52Z" fill="#C9A04A" opacity=".55"/><circle cx="' + (x + 20) + '" cy="40" r="2" fill="#F3D98B"/>';
  }
  return '<g transform="translate(0 ' + y + ')' + (flip ? ' scale(1 -1)' : '') + '"><rect width="400" height="60" fill="#33091A"/>' + t + '<path d="M0 56H400M0 59H400" stroke="#D9B45C" stroke-width=".8"/></g>';
}
function songketArt(cover) {
  var sp = function (x, y, s, d) { return '<path class="ec-twinkle" style="animation-delay:' + d + 's" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 -8 L1.8 -1.8 L8 0 L1.8 1.8 L0 8 L-1.8 1.8 L-8 0 L-1.8 -1.8Z" fill="#F3D98B"/>'; };
  var bg = cover ? '<rect width="400" height="800" fill="#F3E6CF"/><rect width="400" height="800" fill="url(#sgLatC)"/>' : '<rect width="400" height="800" fill="url(#sgBg)"/><rect width="400" height="800" fill="url(#sgLat)"/><rect width="400" height="800" fill="url(#sgGlow)"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><linearGradient id="sgBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E1A2C"/><stop offset=".6" stop-color="#4A1422"/><stop offset="1" stop-color="#330B17"/></linearGradient>' +
    '<linearGradient id="sgGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0D58C"/><stop offset="1" stop-color="#B8893A"/></linearGradient>' +
    '<radialGradient id="sgGlow" cx=".5" cy=".3" r=".55"><stop offset="0" stop-color="#E8C766" stop-opacity=".22"/><stop offset="1" stop-color="#E8C766" stop-opacity="0"/></radialGradient>' +
    '<pattern id="sgLat" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 3L37 20L20 37L3 20Z" fill="none" stroke="#C9A04A" stroke-width=".7" opacity=".3"/><path d="M20 13L27 20L20 27L13 20Z" fill="#C9A04A" opacity=".22"/><circle cx="0" cy="0" r="1.5" fill="#E6C77A" opacity=".4"/><circle cx="40" cy="40" r="1.5" fill="#E6C77A" opacity=".4"/></pattern>' +
    '<pattern id="sgLatC" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 3L37 20L20 37L3 20Z" fill="none" stroke="#B8893A" stroke-width=".8" opacity=".45"/><path d="M20 13L27 20L20 27L13 20Z" fill="#7E1B31" opacity=".25"/></pattern></defs>' +
    bg + songketBand(0, false) + songketBand(800, true) +
    '<path d="M16 60V740M384 60V740" stroke="#D9B45C" stroke-width="1" opacity="' + (cover ? '.6' : '.5') + '" stroke-dasharray="6 6"/>' +
    (cover ? '' : songketWau(200, 128, .72) + songketManggar(52, 744, 230, 1, 0) + songketManggar(348, 744, 230, -1, -1.6) +
      sp(80, 120, .8, 0) + sp(330, 96, .9, -1) + sp(60, 330, .6, -2) + sp(350, 300, .7, -.5) + sp(110, 450, .5, -1.4) + sp(300, 470, .6, -2.2)) +
    '</svg>';
}

/* ---------- Lily Garden artwork (drawn for THEIDO, no stock images) ---------- */
function lilyBell(x, y, s, rot) {
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
    '<path d="M0 -9V-2" stroke="#7FA05E" stroke-width="1" fill="none"/>' +
    '<path d="M-6 3C-6.5 -4 -3 -6 0 -6S6.5 -4 6 3C4.5 2 3.5 4.6 2 3.2C1 4.8 -1 4.8 -2 3.2C-3.5 4.6 -4.5 2 -6 3Z" fill="#FFFDF7" stroke="#DCD5C6" stroke-width=".6"/>' +
    '<path d="M-3.5 -3.5C-2 -5 1 -5 2.5 -4" stroke="#fff" stroke-width="1" fill="none" opacity=".9"/></g>';
}
function lilySpray(x, y, len, dir, n, s) {
  /* an arching stem with bells hanging along it; dir 1 arches right, -1 arches left */
  var ex = x + dir * len * 0.55, ey = y - len, cx = x + dir * len * 0.05, cy = y - len * 0.9, out = '';
  out += '<path d="M' + x + ' ' + y + 'Q' + cx + ' ' + cy + ' ' + ex + ' ' + ey + '" stroke="#86A766" stroke-width="' + (1.6 * s) + '" fill="none" stroke-linecap="round"/>';
  for (var i = 1; i <= n; i++) {
    var t = 0.35 + 0.6 * i / (n + 1), mt = 1 - t;
    var bx = mt * mt * x + 2 * mt * t * cx + t * t * ex, by = mt * mt * y + 2 * mt * t * cy + t * t * ey;
    out += lilyBell(bx + dir * 4 * s, by + 9 * s, s * (1.05 - i * 0.05), dir * -8);
  }
  return out;
}
function lilyLeaf(x, y, len, ang, w) {
  return '<path transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')" d="M0 0C' + (w || 9) + ' ' + (-len * 0.35) + ' ' + (w || 9) * 0.6 + ' ' + (-len * 0.8) + ' 0 ' + (-len) + 'C' + (-(w || 9) * 0.6) + ' ' + (-len * 0.8) + ' ' + (-(w || 9)) + ' ' + (-len * 0.35) + ' 0 0Z" fill="#9DBB7C" opacity=".85"/>' +
    '<path transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')" d="M0 0V' + (-len * 0.9) + '" stroke="#7E9F60" stroke-width=".7"/>';
}
function lilyAnemone(x, y, r, rot) {
  var p = '';
  for (var i = 0; i < 6; i++) p += '<ellipse cx="0" cy="' + (-r * 0.55) + '" rx="' + (r * 0.5) + '" ry="' + (r * 0.62) + '" transform="rotate(' + (i * 60) + ')" fill="url(#lgPetal)" stroke="#E7DED0" stroke-width=".7"/>';
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')"><ellipse cx="2" cy="4" rx="' + r * 1.05 + '" ry="' + r * 0.95 + '" fill="#8C5A70" opacity=".08"/>' + p +
    '<circle r="' + (r * 0.3) + '" fill="#E8D98C"/><circle r="' + (r * 0.3) + '" fill="none" stroke="#B6A24E" stroke-width="' + (r * 0.07) + '" stroke-dasharray="1 2.2"/><circle r="' + (r * 0.13) + '" fill="#C9B65E"/></g>';
}
var LILY_DEFS = '<defs><radialGradient id="lgPetal" cx=".5" cy=".75" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#FFFCF6"/><stop offset="1" stop-color="#F1E8DC"/></radialGradient>' +
  '<linearGradient id="lgBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8E2E9"/><stop offset="1" stop-color="#F2D3DD"/></linearGradient>' +
  '<linearGradient id="lgCov" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1E4EE"/><stop offset="1" stop-color="#E5D2E0"/></linearGradient>' +
  '<radialGradient id="lgGlow" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
function lilyVine(x, side) {
  /* a tall vine running up one edge of the card; side 1 = left edge, -1 = right edge */
  var g = '<path d="M' + x + ' 820C' + (x + side * 14) + ' 640 ' + (x - side * 10) + ' 430 ' + (x + side * 8) + ' 230S' + (x - side * 6) + ' 40 ' + (x + side * 4) + ' -20" stroke="#86A766" stroke-width="2.2" fill="none"/>';
  [[760, 70, -32], [610, 64, 28], [470, 70, -26], [330, 60, 24], [190, 66, -30], [60, 58, 26]].forEach(function (l, i) { g += lilyLeaf(x + side * (i % 2 ? 6 : -2), l[0], l[1], side * l[2], 9); });
  [[700, 5], [560, 4], [420, 5], [280, 4], [140, 5], [20, 4]].forEach(function (b, i) {
    g += '<g class="ec-sway" style="transform-origin:' + (x + side * 4) + 'px ' + b[0] + 'px;animation-delay:' + (-i * 0.9) + 's">' + lilySpray(x + side * 4, b[0], 70, side, b[1], 1) + '</g>';
  });
  [[650, 15], [380, 13], [110, 14]].forEach(function (a, i) { g += lilyAnemone(x + side * (10 + i % 2 * 6), a[0], a[1], i * 20); });
  return g;
}
function lilyArt(kind) {
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + LILY_DEFS;
  if (kind === 'cover') {
    svg += '<rect width="400" height="800" fill="url(#lgCov)"/>';
    var stems = [[30, 760, 230, 1], [92, 820, 330, -1], [150, 700, 190, 1], [250, 820, 300, -1], [312, 720, 210, 1], [372, 800, 320, -1], [60, 330, 200, 1], [340, 300, 190, -1], [120, 140, 110, 1], [292, 150, 120, -1]];
    stems.forEach(function (st, i) {
      svg += '<path d="M' + st[0] + ' ' + st[1] + 'L' + (st[0] + st[3] * 6) + ' ' + (st[1] - st[2]) + '" stroke="#8FAE70" stroke-width="1.8" stroke-linecap="round"/>' + lilySpray(st[0] + st[3] * 6, st[1] - st[2] + 40, 55, st[3], 4, 0.9);
      if (i % 3 === 0) svg += lilyAnemone(st[0] + st[3] * 6, st[1] - st[2], 17, i * 25);
    });
    svg += lilyAnemone(70, 560, 20, 10) + lilyAnemone(330, 520, 18, 40) + lilyAnemone(210, 760, 22, 5) + lilyAnemone(140, 80, 16, 30);
  } else {
    svg += '<rect width="400" height="800" fill="url(#lgBg)"/><rect width="400" height="800" fill="url(#lgGlow)"/>';
    svg += lilyVine(14, 1) + lilyVine(386, -1);
    [[90, 200], [300, 120], [210, 520], [80, 640], [330, 700], [250, 300]].forEach(function (d, i) { svg += '<circle class="ec-twinkle" style="animation-delay:' + (-i * 0.7) + 's" cx="' + d[0] + '" cy="' + d[1] + '" r="2.2" fill="#fff"/>'; });
  }
  return svg + '</svg>';
}
function lilyCluster(k) {
  var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150" width="100%" height="100%" aria-hidden="true">' + LILY_DEFS;
  if (k === 1) s += lilyLeaf(80, 120, 70, 30, 11) + lilyLeaf(70, 120, 60, -10, 9) + '<g class="ec-sway" style="transform-origin:75px 120px">' + lilySpray(75, 120, 90, -1, 5, 1.1) + '</g>' + lilyAnemone(92, 62, 22, 15) + lilyAnemone(118, 96, 13, 40);
  else s += lilyLeaf(60, 140, 80, 50, 12) + lilyLeaf(70, 140, 70, 10, 10) + '<g class="ec-sway" style="transform-origin:70px 140px">' + lilySpray(70, 140, 100, 1, 6, 1.1) + '</g>' + lilyAnemone(58, 96, 26, 0) + lilyAnemone(96, 122, 15, 30) + lilyAnemone(30, 126, 11, 60);
  return s + '</svg>';
}

function ecardGetTemplate(id, version) {
  var best = null;
  for (var i = 0; i < ECARD_TEMPLATES.length; i++) {
    var t = ECARD_TEMPLATES[i];
    if (t.id !== id) continue;
    if (version && t.version === version) return t;
    if (!best || t.version > best.version) best = t;
  }
  return best;
}
/* Templates offered to NEW customers: latest published version of each design. */
function ecardCatalogue() {
  var latest = {};
  ECARD_TEMPLATES.forEach(function (t) { if (t.status === 'published' && (!latest[t.id] || t.version > latest[t.id].version)) latest[t.id] = t; });
  return Object.keys(latest).map(function (k) { return latest[k]; });
}
function ecardIsTemplate(id) { return ECARD_TEMPLATES.some(function (t) { return t.id === id; }); }

/* ---------- music (freetouse.com). Files are 112 kbps MP3s in /music ---------- */
var ECARD_MUSIC_SOURCE = 'https://freetouse.com/music';
var ECARD_MUSIC = [
  { id: 'pufino-sentimental', title: 'Sentimental', artist: 'Pufino' },
  { id: 'pufino-loving', title: 'Loving', artist: 'Pufino' },
  { id: 'pufino-harmony', title: 'Harmony', artist: 'Pufino' },
  { id: 'pufino-thoughtful', title: 'Thoughtful', artist: 'Pufino' },
  { id: 'aeris-yellow-flower', title: 'Yellow Flower', artist: 'Aeris' },
  { id: 'aeris-pure-dream', title: 'Pure Dream', artist: 'Aeris' },
  { id: 'aeris-moving-mountains', title: 'Moving Mountains', artist: 'Aeris' },
  { id: 'aylex-married-life', title: 'Married Life', artist: 'Aylex' },
  { id: 'moavii-we-are', title: 'We Are', artist: 'Moavii' },
  { id: 'alegend-infinity', title: 'Infinity', artist: 'Alegend' },
  { id: 'alegend-majestic', title: 'Majestic', artist: 'Alegend' },
  { id: 'epic-spectrum-sky-clearing', title: 'Sky Clearing', artist: 'Epic Spectrum' }
].map(function (m) { m.file = 'music/' + m.id + '.mp3'; m.source = ECARD_MUSIC_SOURCE; return m; });
var ECARD_DEFAULT_MUSIC = 'pufino-sentimental';
function ecardTrack(id) { for (var i = 0; i < ECARD_MUSIC.length; i++) if (ECARD_MUSIC[i].id === id) return ECARD_MUSIC[i]; return null; }
/* ONE attribution format for every track. Only title, artist and source change. */
function ecardCreditLines(t) {
  return ['Music track: ' + t.title + ' by ' + t.artist, 'Source: ' + t.source, 'Music for Video (Free Download)'];
}

/* ---------- defaults (sample content, also used for previews) ---------- */
var ECARD_TYPES = {
  ms: ['Walimatul Urus', 'Akad Nikah', 'Akad Nikah & Resepsi', 'Majlis Resepsi', 'Majlis Sanding', 'Majlis Pertunangan', 'Majlis Kesyukuran'],
  en: ['Wedding Reception', 'Akad Nikah', 'Akad Nikah & Reception', 'Sanding Ceremony', 'Engagement Ceremony', 'Thanksgiving Ceremony']
};
var ECARD_DEFAULT_TEXT = {
  ms: {
    type: 'Walimatul Urus',
    message: 'Dengan penuh kesyukuran, kami menjemput Dato\' / Datin / Tuan / Puan / Encik / Cik ke majlis perkahwinan anakanda kami.',
    doa: 'Ya Allah, berkatilah majlis perkahwinan ini. Limpahkanlah rahmat dan keberkatan-Mu kepada kedua mempelai, dan kurniakanlah mereka keluarga yang sakinah, mawaddah dan warahmah.',
    programme: '11:30 pagi | Kehadiran tetamu\n12:30 tengah hari | Ketibaan pengantin\n1:30 petang | Makan beradab\n5:00 petang | Majlis berakhir'
  },
  en: {
    type: 'Wedding Reception',
    message: 'With heartfelt gratitude, we warmly invite you to celebrate the wedding of our beloved children.',
    doa: 'May Allah bless this marriage, shower the couple with mercy and barakah, and grant them a home of love, peace and compassion.',
    programme: '11:30 AM | Guests arrive\n12:30 PM | Arrival of the couple\n1:30 PM | Lunch is served\n5:00 PM | Event ends'
  }
};
function ecardDefaults(lang, tid) {
  var s = (typeof SAMPLE_INV !== 'undefined') ? SAMPLE_INV : {};
  var tpl = tid ? ecardGetTemplate(tid) : null;
  var tx = Object.assign({}, ECARD_DEFAULT_TEXT[lang] || ECARD_DEFAULT_TEXT.en, (tpl && tpl.sampleText && tpl.sampleText[lang]) || {});
  var base = {
    bride: 'Nur Hawa', groom: 'Muhammad Adam', parents: 'Hj. Rahman & Hjh. Salmah  •  Dato\' Faizal & Datin Noraini',
    type: tx.type, date: s.date || '2027-03-20', time: '11:00 AM – 5:00 PM', venue: s.venue || 'Dewan Seroja, Shah Alam',
    address: s.address || 'Persiaran Kayangan, Seksyen 7, 40000 Shah Alam, Selangor', map: '', message: tx.message, doa: tx.doa,
    programme: tx.programme, hijri: '', hashtag: '#AdamHawa', rsvpBy: s.rsvp || '2027-03-10', phone: '012-345 6789', contactName: 'Ahmad (Father)',
    shortBride: 'Hawa', shortGroom: 'Adam'
  };
  return Object.assign(base, (tpl && tpl.sample) || {});
}

/* ---------- storage (demo only: browser localStorage; a real launch needs a database) ---------- */
var ECardStore = {
  KEY: 'theido_invites_v1',
  all: function () { try { return JSON.parse(localStorage.getItem(this.KEY) || '{}') || {}; } catch (e) { return {}; } },
  get: function (slug) { return this.all()[slug] || null; },
  put: function (inv) {
    var a = this.all(); inv.updated = new Date().toISOString(); a[inv.slug] = inv;
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
  },
  slugFor: function (bride, groom) {
    var base = (String(groom).trim().split(/\s+/).pop() + '-' + String(bride).trim().split(/\s+/).pop()).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'our-wedding';
    var a = this.all(), s = base, n = 1;
    while (a[s]) { n++; s = base + '-' + n; }
    return s;
  },
  addResponse: function (slug, kind, item) {
    var a = this.all(), inv = a[slug]; if (!inv) return false;
    (inv[kind] = inv[kind] || []).push(item);
    try { localStorage.setItem(this.KEY, JSON.stringify(a)); return true; } catch (e) { return false; }
  }
};
