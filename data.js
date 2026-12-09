/* THEIDO – sample data (all fictional, for prototype only) */

/* ---------- Generated artwork (SVG data URIs, no external images) ---------- */
function art(motif, c1, c2, ac) {
  ac = ac || '#BFA779';
  var w = 600, h = 400, s = '', i, j;
  var defs = "<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='" + c1 + "'/><stop offset='1' stop-color='" + c2 + "'/></linearGradient></defs><rect width='600' height='400' fill='url(#g)'/>";
  if (motif === 'arch') {
    for (i = 0; i < 5; i++) { var r = 170 - i * 28; s += "<path d='M" + (300 - r) + " 400V230A" + r + " " + r + " 0 0 1 " + (300 + r) + " 230V400' fill='none' stroke='" + ac + "' stroke-opacity='.5' stroke-width='2'/>"; }
  } else if (motif === 'floral') {
    var pts = [[90, 90], [510, 80], [300, 200], [120, 320], [490, 320]];
    pts.forEach(function (p, k) {
      s += "<g transform='translate(" + p[0] + " " + p[1] + ") scale(" + (1.6 - k * .1) + ")'>";
      for (j = 0; j < 8; j++) s += "<ellipse rx='9' ry='24' cy='-22' transform='rotate(" + (j * 45) + ")' fill='" + ac + "' fill-opacity='.35'/>";
      s += "<circle r='7' fill='" + ac + "' fill-opacity='.7'/></g>";
    });
  } else if (motif === 'diamond') {
    for (i = 0; i < 8; i++) for (j = 0; j < 6; j++) {
      var x = i * 90 - 20 + (j % 2) * 45, y = j * 75 - 10;
      s += "<path d='M" + x + " " + (y + 37) + "L" + (x + 45) + " " + y + "L" + (x + 90) + " " + (y + 37) + "L" + (x + 45) + " " + (y + 75) + "Z' fill='none' stroke='" + ac + "' stroke-opacity='.45' stroke-width='1.6'/>";
      s += "<circle cx='" + (x + 45) + "' cy='" + (y + 37) + "' r='4' fill='" + ac + "' fill-opacity='.5'/>";
    }
  } else if (motif === 'rings') {
    s += "<circle cx='255' cy='200' r='95' fill='none' stroke='" + ac + "' stroke-width='5' stroke-opacity='.75'/><circle cx='345' cy='200' r='95' fill='none' stroke='" + ac + "' stroke-width='5' stroke-opacity='.75'/>";
  } else if (motif === 'leaf') {
    for (i = 0; i < 14; i++) s += "<ellipse cx='" + (40 + i * 40) + "' cy='" + (60 + Math.sin(i) * 40 + (i % 2) * 220) + "' rx='12' ry='34' transform='rotate(" + (i * 25) + " " + (40 + i * 40) + " 200)' fill='" + ac + "' fill-opacity='.3'/>";
  } else if (motif === 'lines') {
    for (i = 0; i < 12; i++) s += "<line x1='" + (i * 55) + "' y1='0' x2='" + (i * 55 - 160) + "' y2='400' stroke='" + ac + "' stroke-opacity='.35'/>";
  } else {
    s += "<circle cx='140' cy='120' r='120' fill='" + ac + "' fill-opacity='.18'/><circle cx='470' cy='290' r='150' fill='#fff' fill-opacity='.14'/><circle cx='330' cy='60' r='50' fill='" + ac + "' fill-opacity='.25'/>";
  }
  var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + w + " " + h + "' preserveAspectRatio='xMidYMid slice'>" + defs + s + "</svg>";
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/'/g, '%27');
}
function bg(motif, c1, c2, ac) { return "url('" + art(motif, c1, c2, ac) + "')"; }

/* ---------- Categories ---------- */
var VENDOR_CATS = [
  { name: 'Wedding Planner', motif: 'arch', c1: '#9B8CFF', c2: '#2A2340' },
  { name: 'Venue', motif: 'arch', c1: '#EEE9FB', c2: '#B7A9F0' },
  { name: 'Catering', motif: 'leaf', c1: '#F6D7B0', c2: '#E08DA8' },
  { name: 'Decoration', motif: 'floral', c1: '#F7D9E6', c2: '#B89BEA' },
  { name: 'Photographer', motif: 'lines', c1: '#2E2745', c2: '#0F0C18' },
  { name: 'Videographer', motif: 'lines', c1: '#3A2F5C', c2: '#120F1C' },
  { name: 'Bridal Makeup', motif: 'dots', c1: '#FBE3EC', c2: '#F0A3BF' },
  { name: 'Bridal Boutique', motif: 'floral', c1: '#EFE9FF', c2: '#B9A8F5' },
  { name: 'Wedding Attire', motif: 'diamond', c1: '#4B3B78', c2: '#1A1528' },
  { name: 'Wedding Gifts', motif: 'dots', c1: '#E8C78F', c2: '#F08DB0' },
  { name: 'Emcee', motif: 'rings', c1: '#221C33', c2: '#6E5BD6' },
  { name: 'Wedding Cake & Desserts', motif: 'floral', c1: '#FFF1DE', c2: '#E8C78F' }
];
function catStyle(name) {
  for (var i = 0; i < VENDOR_CATS.length; i++) if (VENDOR_CATS[i].name === name) return VENDOR_CATS[i];
  return VENDOR_CATS[0];
}

/* ---------- Locations ---------- */
var STATES = {
  'Selangor': ['Petaling Jaya', 'Shah Alam', 'Subang Jaya', 'Klang', 'Kajang', 'Bangi', 'Sepang', 'Gombak'],
  'Kuala Lumpur': ['Bangsar', 'Cheras', 'Kepong', 'Bukit Bintang', 'Setiawangsa', 'Wangsa Maju'],
  'Putrajaya': ['Presint 8', 'Presint 15'],
  'Johor': ['Johor Bahru', 'Iskandar Puteri', 'Muar', 'Batu Pahat'],
  'Melaka': ['Melaka Tengah', 'Alor Gajah', 'Jasin'],
  'Negeri Sembilan': ['Seremban', 'Nilai', 'Port Dickson'],
  'Perak': ['Ipoh', 'Taiping', 'Teluk Intan'],
  'Penang': ['George Town', 'Bayan Lepas', 'Butterworth'],
  'Kedah': ['Alor Setar', 'Sungai Petani', 'Langkawi'],
  'Perlis': ['Kangar', 'Arau'],
  'Kelantan': ['Kota Bharu', 'Pasir Mas'],
  'Terengganu': ['Kuala Terengganu', 'Kemaman'],
  'Pahang': ['Kuantan', 'Temerloh', 'Bentong'],
  'Sabah': ['Kota Kinabalu', 'Sandakan', 'Tawau'],
  'Sarawak': ['Kuching', 'Miri', 'Sibu']
};

/* ---------- Invitation templates ---------- */
var TEMPLATES = [
  { id: 'batik-kain', name: 'Batik Kain', style: 'Batik', desc: 'Cream batik cloth with bunga raya blooms and pucuk rebung borders.', cls: 'inv--batik-kain', bg: '#F6EEDF', ink: '#1B2D55', ac: '#C0392B', motif: null, deco: '<i class="bi bi-pat"></i><i class="bi bi-top"></i><i class="bi bi-bot"></i><i class="bi bi-sp bi-sp1"></i><i class="bi bi-sp bi-sp2"></i>' },
  { id: 'batik-nila', name: 'Batik Nila', style: 'Batik', desc: 'Deep indigo batik with a gold pucuk rebung border and red hibiscus.', cls: 'inv--batik-nila', bg: '#1B2D55', ink: '#F6EEDF', ac: '#E3A72F', motif: null, deco: '<i class="bi bi-pat"></i><i class="bi bi-top"></i><i class="bi bi-bot"></i><i class="bi bi-sp bi-sp1"></i><i class="bi bi-sp bi-sp2"></i>' },
  { id: 'minimalist', name: 'Simple Sage', style: 'Minimalist', desc: 'Clean lines, generous space and a calm sage accent.', cls: 'inv--minimalist', bg: '#FFFFFF', ink: '#30312E', ac: '#879785', motif: null },
  { id: 'modern', name: 'Noir Gold', style: 'Modern Elegant', desc: 'Charcoal backdrop with refined soft-gold details.', cls: 'inv--modern', bg: '#30312E', ink: '#F8F6F0', ac: '#BFA779', motif: 'lines', m1: '#30312E', m2: '#3b3c38' },
  { id: 'malay', name: 'Songket Heritage', style: 'Traditional Malay', desc: 'Songket-inspired diamond motifs for a heritage feel.', cls: 'inv--malay', bg: '#E8E1D6', ink: '#3b2f17', ac: '#A38B5C', motif: 'diamond', m1: '#efe6d3', m2: '#e0d3b8' },
  { id: 'floral', name: 'Taman Bunga', style: 'Floral', desc: 'Soft botanical blooms in an ivory garden palette.', cls: 'inv--floral', bg: '#F8F6F0', ink: '#30312E', ac: '#879785', motif: 'floral', m1: '#F8F6F0', m2: '#eef0e8' },
  { id: 'classic', name: 'Classic Ivory', style: 'Classic', desc: 'A timeless double border with traditional typography.', cls: 'inv--classic', bg: '#F8F6F0', ink: '#30312E', ac: '#BFA779', motif: null },
  { id: 'contemporary', name: 'Arch Modern', style: 'Contemporary', desc: 'Bold uppercase names on a sage arch backdrop.', cls: 'inv--contemporary', bg: '#879785', ink: '#FFFFFF', ac: '#F8F6F0', motif: 'arch', m1: '#879785', m2: '#6B7D69' }
];
function getTemplate(id) { for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i]; return TEMPLATES[0]; }

var SAMPLE_INV = {
  bride: 'Nur Aisyah', groom: 'Muhammad Hakim', parents: 'Hj. Rahman & Hjh. Salmah  •  Dato\' Faizal & Datin Noraini',
  type: 'Wedding Reception', date: '2027-03-20', time: '11:00 AM – 4:00 PM', venue: 'Dewan Seroja, Shah Alam',
  address: 'Persiaran Kayangan, Seksyen 7, 40000 Shah Alam, Selangor', map: '', message: 'With heartfelt gratitude, we warmly invite you to celebrate the wedding of our beloved children.',
  rsvp: '2027-03-10', phone: '012-000 0000', photo: ''
};

/* ---------- Vendors (fictional) ---------- */
var VENDORS = [
  { id: 'seri-nikah', name: 'Seri Nikah Planners', cat: 'Wedding Planner', state: 'Selangor', district: 'Petaling Jaya', featured: 1, desc: 'Full-service and on-the-day coordination for nikah and sanding.', services: ['Full planning', 'Day-of coordination', 'Vendor sourcing', 'Budget tracking'], address: 'Jalan SS2/24, Petaling Jaya, Selangor', phone: '012-000 0001', ig: 'serinikah.sample' },
  { id: 'dewan-seroja', name: 'Dewan Seroja', cat: 'Venue', state: 'Selangor', district: 'Shah Alam', featured: 1, desc: 'Air-conditioned hall for up to 800 guests with bridal suite and ample parking.', services: ['Hall rental', 'Bridal suite', 'Basic PA system', 'Parking for 200 cars'], address: 'Persiaran Kayangan, Seksyen 7, Shah Alam', phone: '012-000 0002', ig: 'dewanseroja.sample' },
  { id: 'dapur-kenduri', name: 'Dapur Kenduri Mak Long', cat: 'Catering', state: 'Negeri Sembilan', district: 'Seremban', featured: 1, desc: 'Traditional kenduri menus, from nasi minyak to rendang tok.', services: ['Buffet catering', 'Kenduri packages', 'Live stations', 'Halal-certified kitchen'], address: 'Taman Seremban Jaya, Seremban', phone: '012-000 0003', ig: 'dapurmaklong.sample' },
  { id: 'lenggok-pelamin', name: 'Lenggok Pelamin', cat: 'Decoration', state: 'Johor', district: 'Johor Bahru', featured: 0, desc: 'Pelamin, door arches and table styling in modern-traditional looks.', services: ['Pelamin design', 'Aisle styling', 'Table centrepieces', 'Photo backdrops'], address: 'Taman Molek, Johor Bahru', phone: '012-000 0004', ig: 'lenggokpelamin.sample' },
  { id: 'cahaya-lensa', name: 'Cahaya Lensa Studio', cat: 'Photographer', state: 'Kuala Lumpur', district: 'Bangsar', featured: 1, desc: 'Natural-light storytelling photography for nikah, sanding and outdoor sessions.', services: ['Nikah coverage', 'Sanding coverage', 'Pre-wedding session', 'Albums'], address: 'Jalan Telawi, Bangsar, Kuala Lumpur', phone: '012-000 0005', ig: 'cahayalensa.sample' },
  { id: 'bingkai-rasa', name: 'Bingkai Rasa Films', cat: 'Videographer', state: 'Penang', district: 'George Town', featured: 0, desc: 'Cinematic highlight films and same-day edits.', services: ['Highlight film', 'Same-day edit', 'Drone footage', 'Full ceremony film'], address: 'Lebuh Armenian, George Town, Penang', phone: '012-000 0006', ig: 'bingkairasa.sample' },
  { id: 'sentuhan-seri', name: 'Sentuhan Seri Makeup', cat: 'Bridal Makeup', state: 'Melaka', district: 'Melaka Tengah', featured: 1, desc: 'Soft, long-lasting bridal looks and hijab-friendly styling.', services: ['Bridal makeup', 'Hijab styling', 'Family makeup', 'Trial session'], address: 'Bandar Hilir, Melaka', phone: '012-000 0007', ig: 'sentuhanseri.sample' },
  { id: 'butik-kasih', name: 'Butik Kasih Sayang', cat: 'Bridal Boutique', state: 'Kuala Lumpur', district: 'Cheras', featured: 0, desc: 'Ready-to-wear and made-to-measure bridal gowns and kebaya.', services: ['Gown rental', 'Made-to-measure', 'Alterations', 'Accessories'], address: 'Jalan Cheras, Kuala Lumpur', phone: '012-000 0008', ig: 'butikkasih.sample' },
  { id: 'songket-house', name: 'Songket Mahsuri House', cat: 'Wedding Attire', state: 'Terengganu', district: 'Kuala Terengganu', featured: 0, desc: 'Handwoven songket baju melayu and sampin for bridal parties.', services: ['Baju melayu sets', 'Songket sampin', 'Couple matching', 'Rental'], address: 'Kampung Cabang Tiga, Kuala Terengganu', phone: '012-000 0009', ig: 'songketmahsuri.sample' },
  { id: 'pelita-gifts', name: 'Pelita Door Gifts', cat: 'Wedding Gifts', state: 'Selangor', district: 'Bangi', featured: 0, desc: 'Customisable door gifts, hampers and hantaran trays.', services: ['Door gifts', 'Hantaran trays', 'Hampers', 'Custom packaging'], address: 'Seksyen 9, Bandar Baru Bangi', phone: '012-000 0010', ig: 'pelitagifts.sample' },
  { id: 'suara-majlis', name: 'Suara Majlis Emcee', cat: 'Emcee', state: 'Pahang', district: 'Kuantan', featured: 0, desc: 'Warm, professional emcee in Bahasa Melayu and English.', services: ['Bilingual emcee', 'Run-of-show', 'Live games', 'Sound coordination'], address: 'Bandar Indera Mahkota, Kuantan', phone: '012-000 0012', ig: 'suaramajlis.sample' },
  { id: 'manis-rasa', name: 'Manis Rasa Cakes', cat: 'Wedding Cake & Desserts', state: 'Putrajaya', district: 'Presint 8', featured: 1, desc: 'Custom wedding cakes, dessert tables and kuih platters.', services: ['Wedding cakes', 'Dessert tables', 'Kuih platters', 'Cupcake towers'], address: 'Presint 8, Putrajaya', phone: '012-000 0013', ig: 'manisrasa.sample' },
  { id: 'taman-pelangi', name: 'Taman Pelangi Garden Venue', cat: 'Venue', state: 'Penang', district: 'Bayan Lepas', featured: 0, desc: 'Garden venue for intimate nikah and outdoor receptions.', services: ['Garden hall', 'Chapel-style nikah area', 'Catering partners', 'Parking'], address: 'Bayan Lepas, Penang', phone: '012-000 0014', ig: 'tamanpelangi.sample' },
  { id: 'borneo-bloom', name: 'Borneo Bloom Decor', cat: 'Decoration', state: 'Sabah', district: 'Kota Kinabalu', featured: 0, desc: 'Fresh-flower arrangements and tropical-inspired styling.', services: ['Fresh flowers', 'Pelamin', 'Aisle decor', 'Hand bouquets'], address: 'Luyang, Kota Kinabalu', phone: '012-000 0015', ig: 'borneobloom.sample' },
  { id: 'kuching-kasih', name: 'Kuching Kasih Planners', cat: 'Wedding Planner', state: 'Sarawak', district: 'Kuching', featured: 0, desc: 'Planning and coordination for multicultural Sarawak weddings.', services: ['Full planning', 'Partial planning', 'Cultural ceremonies', 'Guest management'], address: 'Jalan Tunku Abdul Rahman, Kuching', phone: '012-000 0016', ig: 'kuchingkasih.sample' },
  { id: 'seri-perak', name: 'Seri Perak Catering', cat: 'Catering', state: 'Perak', district: 'Ipoh', featured: 0, desc: 'Ipoh-style wedding feasts with bespoke menus for 100–1,000 pax.', services: ['Buffet', 'Set dishes', 'Canopy and tables', 'Staff service'], address: 'Jalan Kuala Kangsar, Ipoh', phone: '012-000 0017', ig: 'seriperak.sample' },
  { id: 'laman-nikah', name: 'Laman Nikah Johor', cat: 'Venue', state: 'Johor', district: 'Iskandar Puteri', featured: 0, desc: 'A serene hall and mosque-view lawn for nikah and receptions.', services: ['Nikah hall', 'Reception hall', 'Lawn area', 'In-house coordinator'], address: 'Nusajaya, Iskandar Puteri', phone: '012-000 0018', ig: 'lamannikah.sample' },
  { id: 'kelantan-rias', name: 'Rias Kota Bharu', cat: 'Bridal Makeup', state: 'Kelantan', district: 'Kota Bharu', featured: 0, desc: 'Traditional and modern bridal makeup with Kelantanese accents.', services: ['Bridal makeup', 'Mak andam services', 'Henna night', 'Hair styling'], address: 'Jalan Hospital, Kota Bharu', phone: '012-000 0019', ig: 'riaskb.sample' }
];
function getVendor(id) { for (var i = 0; i < VENDORS.length; i++) if (VENDORS[i].id === id) return VENDORS[i]; return null; }

/* ---------- Articles ---------- */
var ARTICLE_CATS = ['Wedding Planning', 'Nikah Preparation', 'Budget Planning', 'Decoration', 'Wedding Attire', 'Wedding Gifts', 'Venue Ideas', 'Wedding Tips'];
var ARTICLES = [
  { id: 'planning-checklist', cat: 'Wedding Planning', title: 'Your Complete Malaysian Wedding Planning Checklist', excerpt: 'A month-by-month checklist from engagement to the big day.', motif: 'arch', c1: '#9B8CFF', c2: '#2A2340',
    intro: 'Planning a wedding can feel overwhelming. Break it into stages and the whole journey becomes far calmer.',
    body: [['12 to 9 months before', 'Set your budget, agree on a guest estimate and decide on your wedding style. Begin shortlisting venues and dates early, especially for popular months.'], ['8 to 5 months before', 'Book your venue, planner, caterer and photographer. Start discussing attire, hantaran and the nikah arrangements with both families.'], ['4 to 2 months before', 'Finalise your guest list, send digital invitations and confirm decoration, makeup and cake. Schedule fittings and a makeup trial.'], ['The final month', 'Confirm every vendor, prepare an on-the-day timeline and share it with your family. Keep a little time to rest.']] },
  { id: 'nikah-guide', cat: 'Nikah Preparation', title: 'How to Plan Your Nikah Ceremony', excerpt: 'Requirements, timelines and tips for a smooth akad nikah.', motif: 'rings', c1: '#EEE9FB', c2: '#B7A9F0',
    intro: 'The akad nikah is the heart of your wedding. A little preparation keeps the day meaningful and stress-free.',
    body: [['Know the requirements', 'Requirements differ between states, so check with your local religious department for the documents, courses and approvals you need. Start early so there are no last-minute surprises.'], ['Choose the setting', 'Nikah ceremonies can take place at a mosque, at home or at a venue. Pick somewhere comfortable for both families with enough room for witnesses.'], ['Prepare the details', 'Confirm your wali, witnesses and the mas kahwin. Rehearse the lafaz and plan simple seating, sound and photography arrangements.']] },
  { id: 'budget-guide', cat: 'Budget Planning', title: 'A Practical Guide to Wedding Budget Planning', excerpt: 'Allocate your budget wisely and avoid surprise costs.', motif: 'dots', c1: '#F6D7B0', c2: '#E08DA8',
    intro: 'A realistic budget is the best gift you can give yourselves. Start with what you can comfortably afford, not what you wish to spend.',
    body: [['Decide your total', 'Discuss contributions from both families and your own savings. Agree on a total before you speak to a single vendor.'], ['Prioritise', 'Choose two or three things that matter most, such as food, photography or the venue, and allocate more there. Be flexible elsewhere.'], ['Add a buffer', 'Keep around ten percent aside for unexpected expenses like extra guests, alterations or transport.'], ['Track everything', 'Use a simple spreadsheet to record quotes, deposits and balances. Review it monthly.']] },
  { id: 'door-gifts', cat: 'Wedding Gifts', title: 'Wedding Door Gift Ideas Your Guests Will Love', excerpt: 'Thoughtful, useful and memorable door gift ideas.', motif: 'floral', c1: '#FBE3EC', c2: '#F0A3BF',
    intro: 'A good door gift is useful, memorable and reflects who you are as a couple.',
    body: [['Edible favours', 'Cookies, kuih, honey or local sweets are always popular. Check packaging and shelf life, and consider allergy labels.'], ['Useful keepsakes', 'Think reusable tote bags, scented candles, mini plants or tumblers that guests will actually use.'], ['Personal touches', 'A handwritten thank-you card or a small custom tag makes even a simple gift feel special.']] },
  { id: 'choose-venue', cat: 'Venue Ideas', title: 'How to Choose the Right Wedding Venue', excerpt: 'Questions to ask before you book your venue.', motif: 'arch', c1: '#EFE9FF', c2: '#B9A8F5',
    intro: 'Your venue sets the tone for the whole celebration, so it deserves careful thought.',
    body: [['Capacity and layout', 'Choose a space that fits your guest count comfortably, with room for the pelamin, buffet and flow of guests.'], ['Location and parking', 'Consider travel for elderly relatives and out-of-town guests. Ask about parking and nearby accommodation.'], ['Ask the right questions', 'Clarify what is included, such as tables, sound and decor, along with overtime fees, vendor restrictions and cancellation policy.']] },
  { id: 'attire-trends', cat: 'Wedding Attire', title: 'Bridal Attire: Choosing an Outfit You Will Love', excerpt: 'From songket to modern kebaya, find your look.', motif: 'diamond', c1: '#4B3B78', c2: '#1A1528',
    intro: 'Your attire should feel like you, comfortable enough to enjoy the day and beautiful enough to treasure.',
    body: [['Start with comfort', 'Fabric, fit and breathability matter more than you expect, especially in Malaysian weather.'], ['Mix tradition and modern', 'Songket, lace and satin can be combined for a look that honours heritage while feeling current.'], ['Book fittings early', 'Allow time for at least two fittings and alterations, and keep a spare outfit option for the sanding.']] },
  { id: 'pelamin-ideas', cat: 'Decoration', title: 'Pelamin and Decoration Ideas for a Modern Wedding', excerpt: 'Minimal, floral and heritage styles to inspire your setup.', motif: 'floral', c1: '#F7D9E6', c2: '#B89BEA',
    intro: 'Decoration is where your story becomes visible. Pick a palette and let it guide every choice.',
    body: [['Choose a palette', 'Soft sage, ivory and gold work beautifully together and photograph well in most venues.'], ['Focus the budget', 'Invest in a striking pelamin and entrance, and keep tables simple.'], ['Mix real and faux', 'Combine fresh flowers with high-quality faux arrangements for beauty that lasts the day.']] },
  { id: 'wedding-tips', cat: 'Wedding Tips', title: 'Ten Tips for a Calm and Happy Wedding Day', excerpt: 'Small habits that make the day feel effortless.', motif: 'dots', c1: '#E8C78F', c2: '#F08DB0',
    intro: 'The best weddings are not the most expensive. They are the ones where the couple is relaxed and present.',
    body: [['Delegate early', 'Assign family and friends specific jobs so you are free to enjoy your day.'], ['Share a timeline', 'Give every vendor the same schedule and a point of contact other than you.'], ['Eat and rest', 'Have a proper meal and keep water nearby. Take a few quiet minutes together before the crowds arrive.']] }
];
function getArticle(id) { for (var i = 0; i < ARTICLES.length; i++) if (ARTICLES[i].id === id) return ARTICLES[i]; return null; }

/* ---------- Pricing (prototype values; confirm before launch) ---------- */
var MONEY_GIFT = { price: 19.90, maxQr: 5, minSlots: 3 };
var LISTING_FEES = {
  'Wedding Planner': 199, 'Venue': 199,
  'Catering': 149, 'Photographer': 149, 'Videographer': 149, 'Decoration': 149,
  'Bridal Boutique': 129,
  'Bridal Makeup': 99, 'Wedding Attire': 99,
  'Emcee': 79, 'Wedding Cake & Desserts': 79,
  'Wedding Gifts': 69
};
var FEE_NOTES = {
  199: 'Premium: high-ticket, high-value leads',
  149: 'Standard: strong lead value, larger teams',
  129: 'Boutique: mid-high ticket, physical store',
  99: 'Essential: solo or small service providers',
  79: 'Lite: smaller-ticket services',
  69: 'Starter: low-ticket products'
};
function listingFee(cat) { return LISTING_FEES[cat] || null; }
var FEE_CAP = 199; /* hard cap: annual vendor listing fee, RM */
function feeFor(cat) { return Math.min(LISTING_FEES[cat] || 99, FEE_CAP); }
function rm(n) { return 'RM' + Number(n).toFixed(2); }

/* =====================================================================
   MARKETPLACE + WEDDING JOURNEY SAMPLE DATA (prototype values only)
   ===================================================================== */

/* Packages by category: [name, price RM, description]. Sample prices, fictional. */
var CAT_PACKAGES = {
  'Wedding Planner': [['Day-of Coordination', 2500, 'Lead coordinator and two assistants on the day, run-of-show and vendor briefing.'], ['Partial Planning', 6000, 'Planning support from 4 months out, vendor shortlist and timeline.'], ['Full Planning', 12000, 'End-to-end planning from 12 months out, budget tracking and on-the-day team.']],
  'Venue': [['Akad Nikah Hall (half day)', 3500, 'Hall for up to 150 guests, 5 hours, basic sound and bridal room.'], ['Reception Hall (full day)', 9000, 'Hall for up to 800 guests, 10 hours, PA system, parking.'], ['Akad & Reception Combo', 15000, 'Two-day hall booking for nikah and reception.']],
  'Catering': [['Kenduri 300 pax', 7500, 'Nasi minyak set with two mains, dessert and drinks for 300 guests.'], ['Kenduri 600 pax', 14000, 'Buffet for 600 guests with canopy and serving staff.'], ['Premium Buffet 800 pax', 24000, 'Premium menu, live stations and full service team.']],
  'Decoration': [['Nikah Setup', 2200, 'Nikah backdrop, cushions and floral accents.'], ['Pelamin & Hall Deco', 5500, 'Pelamin, entrance arch and table styling.'], ['Full Venue Styling', 9500, 'Pelamin, aisle, tables, lighting and photo corner.']],
  'Photographer': [['Nikah Coverage', 1800, 'One photographer, 3 hours, 300 edited photos.'], ['Sanding Coverage', 3000, 'Two photographers, 6 hours, 600 edited photos.'], ['Nikah + Sanding + Album', 4800, 'Both events, two photographers and a premium album.']],
  'Videographer': [['Highlight Film', 2000, '3 to 5 minute highlight film.'], ['Highlight + Full Ceremony', 3800, 'Highlight film plus full ceremony edit.'], ['Cinematic + Drone', 5500, 'Cinematic film, drone footage and same-day edit.']],
  'Bridal Makeup': [['Nikah Makeup', 800, 'Bride makeup and hijab styling for the nikah.'], ['Sanding Makeup', 1200, 'Bride makeup, styling and touch-up for the reception.'], ['Nikah + Sanding Package', 1900, 'Both events with a trial session.']],
  'Bridal Boutique': [['Gown Rental (1 set)', 900, 'One bridal set with accessories.'], ['Rental (3 sets)', 2400, 'Three sets for nikah, sanding and family reception.'], ['Made-to-measure', 4500, 'Custom design with two fittings.']],
  'Wedding Attire': [['Baju Melayu Set', 650, 'Songket baju melayu with sampin.'], ['Couple Matching Set', 1500, 'Matching couple outfits.'], ['Bridal Party (6 sets)', 3200, 'Six matching sets for the bridal party.']],
  'Wedding Gifts': [['Door Gifts 300 pcs', 1200, '300 custom door gifts with tags.'], ['Door Gifts 600 pcs', 2200, '600 custom door gifts with tags.'], ['Hantaran Trays (9)', 900, 'Nine decorated hantaran trays.']],
  'Emcee': [['Nikah Emcee', 600, 'Emcee for the akad nikah.'], ['Reception Emcee', 1200, 'Bilingual emcee for the reception.'], ['Full Day Bilingual', 1800, 'Emcee for both events with run-of-show.']],
  'Wedding Cake & Desserts': [['3-tier Wedding Cake', 850, 'Three-tier fondant or buttercream cake.'], ['Dessert Table 300 pax', 2200, 'Kuih and dessert table for 300 guests.'], ['Cake + Dessert Table', 2900, 'Wedding cake and full dessert table.']]
};
function vendorPackages(v) {
  /* Vendor-edited packages (Services & Packages panel) override the sample list */
  if (window.TD && TD.db().pkgs && TD.db().pkgs[v.id]) return TD.db().pkgs[v.id];
  var base = CAT_PACKAGES[v.cat] || [], k = 0.95 + (v.id.length % 3) * 0.05;
  return base.map(function (p, i) { return { id: v.id + '-p' + i, name: p[0], price: Math.round(p[1] * k / 50) * 50, desc: p[2] }; });
}
function vendorFrom(v) { var p = vendorPackages(v); return p.length ? Math.min.apply(null, p.map(function (x) { return x.price; })) : 0; }

/* Dates already booked outside the platform (sample) */
var VENDOR_BOOKED = {
  'seri-nikah': ['2027-03-13', '2027-05-08'], 'dewan-seroja': ['2027-02-13', '2027-04-03'], 'cahaya-lensa': ['2027-03-27', '2027-04-10'],
  'dapur-kenduri': ['2027-03-20'], 'sentuhan-seri': ['2027-03-06'], 'manis-rasa': ['2027-03-21'], 'lenggok-pelamin': ['2027-03-20']
};

var BUDGET_RANGES = [['', 'Any budget'], ['0-2000', 'Under RM2,000'], ['2000-5000', 'RM2,000 to RM5,000'], ['5000-10000', 'RM5,000 to RM10,000'], ['10000-999999', 'Above RM10,000']];

/* Commission: SAMPLE rate for demonstration only. Admin can change it per category. */
var SAMPLE_COMMISSION_RATE = 10;
/* Payment processing fees: SAMPLE values, confirm with the chosen provider before launch. */
var PAYMENT_METHODS = {
  fpx: { label: 'FPX Online Banking', pct: 1.0, min: 1.20 },
  card: { label: 'Credit / Debit Card', pct: 2.2, min: 0.65 },
  ewallet: { label: 'DuitNow QR / E-wallet', pct: 1.5, min: 0.50 }
};

var BOOKING_STATUSES = ['New Enquiry', 'Vendor Replied', 'Quotation Sent', 'Awaiting Customer Confirmation', 'Awaiting Payment', 'Booking Confirmed', 'Service Completed', 'Cancelled', 'Refund Pending', 'Refunded'];

var WA_TEMPLATES = [
  { key: 'new_enquiry', name: 'theido_new_enquiry', label: 'New customer enquiry', body: 'THEIDO – New Wedding Enquiry!\n\nYou have received a new enquiry through THEIDO.\n\nCustomer: {{customer}}\nService: {{service}}\nEvent Date: {{date}}\nLocation: {{location}}\n\nPlease log in to your THEIDO Vendor Dashboard to view and reply to this enquiry.\n\n{{link}}' },
  { key: 'new_message', name: 'theido_new_message', label: 'New customer message', body: 'THEIDO – New message from {{customer}} about your {{service}} enquiry ({{date}}). Log in to reply.\n\n{{link}}' },
  { key: 'quote_change', name: 'theido_quote_change', label: 'Quotation update requested', body: 'THEIDO – {{customer}} has asked for changes to your quotation for {{service}} ({{date}}). Log in to review.\n\n{{link}}' },
  { key: 'quote_accepted', name: 'theido_quote_accepted', label: 'Quotation accepted', body: 'THEIDO – Good news! {{customer}} accepted your quotation for {{service}} ({{date}}). Waiting for payment.\n\n{{link}}' },
  { key: 'payment', name: 'theido_payment_received', label: 'Customer payment completed', body: 'THEIDO – Payment of {{amount}} received for booking {{ref}} ({{service}}, {{date}}).\n\n{{link}}' },
  { key: 'booking_confirmed', name: 'theido_booking_confirmed', label: 'Booking confirmed', body: 'THEIDO – Booking {{ref}} is confirmed. {{customer}}, {{service}}, {{date}}.\n\n{{link}}' },
  { key: 'booking_changed', name: 'theido_booking_update', label: 'Booking cancelled or updated', body: 'THEIDO – Booking {{ref}} has been updated: {{change}}. Log in for details.\n\n{{link}}' },
  { key: 'reminder', name: 'theido_response_reminder', label: 'Vendor response reminder', body: 'THEIDO – Reminder: an enquiry from {{customer}} ({{service}}, {{date}}) is waiting for your reply.\n\n{{link}}' }
];

/* ---------- My Wedding Journey ---------- */
var JOURNEY_STAGES = ['Initial Planning', 'Budget & Guest Planning', 'Venue & Vendor Selection', 'Wedding Details & Attire', 'Invitations & Guest Management', 'Final Wedding Preparation', 'Wedding Day', 'Post-Wedding'];

/* [category, task, description, months before wedding (negative = after), priority, stage index] */
var CHECKLIST_TEMPLATE = [
  ['Initial Planning', 'Set wedding date', 'Agree on a date with both families.', 12, 'High', 0],
  ['Initial Planning', 'Decide wedding event type', 'Nikah, reception, or both, and how many events.', 12, 'High', 0],
  ['Initial Planning', 'Set total wedding budget', 'Agree on a total before speaking to vendors.', 11, 'High', 1],
  ['Initial Planning', 'Estimate number of guests', 'A rough guest count for each event.', 11, 'Medium', 1],
  ['Initial Planning', 'Discuss wedding requirements with families', 'Traditions, roles and expectations.', 11, 'Medium', 0],
  ['Initial Planning', 'Choose wedding venue location', 'Decide the town or area for each event.', 10, 'Medium', 0],
  ['Wedding Venue', 'Research wedding venues', 'Shortlist halls or venues that fit your guest count.', 10, 'Medium', 2],
  ['Wedding Venue', 'Compare venue packages', 'Compare what each package includes.', 10, 'Medium', 2],
  ['Wedding Venue', 'Check venue availability', 'Confirm your date is open.', 9, 'High', 2],
  ['Wedding Venue', 'Arrange venue visit', 'Visit with family if possible.', 9, 'Medium', 2],
  ['Wedding Venue', 'Confirm venue booking', 'Sign and confirm the booking.', 9, 'High', 2],
  ['Wedding Venue', 'Pay booking deposit', 'Pay the venue deposit and keep the receipt.', 9, 'High', 2],
  ['Wedding Venue', 'Confirm final venue arrangements', 'Layout, timing and access.', 1, 'Medium', 5],
  ['Wedding Vendors', 'Find wedding planner', '', 9, 'Low', 2],
  ['Wedding Vendors', 'Find caterer', '', 8, 'High', 2],
  ['Wedding Vendors', 'Find decorator', '', 8, 'Medium', 2],
  ['Wedding Vendors', 'Find photographer', '', 8, 'High', 2],
  ['Wedding Vendors', 'Find videographer', '', 7, 'Low', 2],
  ['Wedding Vendors', 'Find makeup artist', '', 7, 'Medium', 2],
  ['Wedding Vendors', 'Find bridal boutique', '', 7, 'Medium', 2],
  ['Wedding Vendors', 'Find emcee', '', 5, 'Low', 2],
  ['Wedding Vendors', 'Compare quotations', 'Use THEIDO quotations to compare side by side.', 6, 'Medium', 2],
  ['Wedding Vendors', 'Confirm vendor bookings', 'Book and pay deposits through THEIDO.', 6, 'High', 2],
  ['Nikah Preparation', 'Check relevant marriage application requirements', 'Requirements depend on your state religious authority. Check with them directly.', 8, 'High', 3],
  ['Nikah Preparation', 'Prepare required documents', 'Gather the documents your state authority asks for.', 6, 'High', 3],
  ['Nikah Preparation', 'Complete necessary appointments', 'Courses, tests or interviews required by your state.', 5, 'High', 3],
  ['Nikah Preparation', 'Confirm solemnisation arrangements', 'Wali, witnesses, jurunikah and mas kahwin.', 2, 'High', 3],
  ['Nikah Preparation', 'Prepare marriage ceremony details', 'Seating, sound and the order of the ceremony.', 1, 'Medium', 5],
  ['Wedding Attire & Preparation', 'Choose wedding attire', '', 6, 'Medium', 3],
  ['Wedding Attire & Preparation', 'Arrange outfit fittings', 'Allow time for at least two fittings.', 3, 'Medium', 3],
  ['Wedding Attire & Preparation', 'Confirm makeup arrangements', 'Book a trial session.', 3, 'Medium', 3],
  ['Wedding Attire & Preparation', 'Arrange accessories', '', 2, 'Low', 3],
  ['Wedding Attire & Preparation', 'Prepare family outfits', 'Agree on colours with both families.', 2, 'Low', 3],
  ['Invitations & Guest Management', 'Prepare digital wedding invitation', 'Use the THEIDO invitation editor.', 4, 'Medium', 4],
  ['Invitations & Guest Management', 'Create guest list', '', 4, 'High', 1],
  ['Invitations & Guest Management', 'Share invitations', '', 3, 'Medium', 4],
  ['Invitations & Guest Management', 'Monitor RSVP responses', '', 2, 'Medium', 4],
  ['Invitations & Guest Management', 'Follow up with guests', '', 1, 'Low', 4],
  ['Invitations & Guest Management', 'Finalise guest count', 'Send the final number to your caterer.', 1, 'High', 4],
  ['Wedding Gifts & Decoration', 'Choose door gifts', '', 4, 'Low', 3],
  ['Wedding Gifts & Decoration', 'Confirm gift quantities', '', 1, 'Low', 5],
  ['Wedding Gifts & Decoration', 'Confirm decoration theme', '', 4, 'Medium', 3],
  ['Wedding Gifts & Decoration', 'Prepare welcome signage', '', 1, 'Low', 5],
  ['Wedding Gifts & Decoration', 'Prepare table arrangements', '', 1, 'Low', 5],
  ['Wedding Gifts & Decoration', 'Confirm final decoration details', '', 0.5, 'Medium', 5],
  ['Final Preparation', 'Confirm all vendors', '', 0.5, 'High', 5],
  ['Final Preparation', 'Confirm outstanding payments', '', 0.5, 'High', 5],
  ['Final Preparation', 'Finalise guest attendance', '', 0.5, 'Medium', 5],
  ['Final Preparation', 'Prepare wedding-day programme', '', 0.5, 'High', 5],
  ['Final Preparation', 'Confirm vendor arrival times', '', 0.25, 'Medium', 6],
  ['Final Preparation', 'Prepare emergency contact list', '', 0.25, 'Medium', 6],
  ['Final Preparation', 'Complete final venue checks', '', 0.1, 'High', 6],
  ['After Wedding', 'Complete outstanding vendor payments', '', -0.5, 'High', 7],
  ['After Wedding', 'Collect wedding photographs and videos', '', -1.5, 'Medium', 7],
  ['After Wedding', 'Send appreciation messages', '', -0.5, 'Low', 7],
  ['After Wedding', 'Record final wedding expenses', '', -1, 'Medium', 7],
  ['After Wedding', 'Mark wedding preparation as completed', '', -2, 'Low', 7]
];
var CHECKLIST_CATS = ['Initial Planning', 'Wedding Venue', 'Wedding Vendors', 'Nikah Preparation', 'Wedding Attire & Preparation', 'Invitations & Guest Management', 'Wedding Gifts & Decoration', 'Final Preparation', 'After Wedding'];

/* Budget categories with a suggested share of the total (%) */
var BUDGET_CATS = [['Venue', 20], ['Catering', 30], ['Decoration', 8], ['Photography', 6], ['Videography', 4], ['Wedding attire', 6], ['Makeup', 3], ['Wedding gifts', 4], ['Invitations and stationery', 1], ['Entertainment and emcee', 2], ['Transportation', 2], ['Accommodation', 3], ['Marriage preparation', 2], ['Miscellaneous', 9]];
var VENDOR_TO_BUDGET = { 'Wedding Planner': 'Miscellaneous', 'Venue': 'Venue', 'Catering': 'Catering', 'Decoration': 'Decoration', 'Photographer': 'Photography', 'Videographer': 'Videography', 'Bridal Makeup': 'Makeup', 'Bridal Boutique': 'Wedding attire', 'Wedding Attire': 'Wedding attire', 'Wedding Gifts': 'Wedding gifts', 'Emcee': 'Entertainment and emcee', 'Wedding Cake & Desserts': 'Catering' };

/* RSVPs received through the published demo invitation (inv-1) */
var SAMPLE_RSVPS = [
  ['Ustaz Imran & Family', 4, 'Attending', '12 Feb', 'Family'], ['Kak Long Salmah', 2, 'Attending', '12 Feb', 'Family'], ['Encik Zulkifli', 1, 'Not attending', '13 Feb', 'Other'],
  ['Dr. Farah & Husband', 2, 'Attending', '14 Feb', 'Friends'], ['Cik Nabila', 1, 'Attending', '14 Feb', 'Friends'], ['Pak Cik Hamid & Family', 5, 'Not attending', '15 Feb', 'Family'],
  ['Syafiq & Wife', 2, 'Attending', '16 Feb', 'Friends'], ['Puan Rohana', 1, 'Attending', '16 Feb', 'Colleagues'], ['Encik Adli', 2, 'Pending', '–', 'Colleagues'], ['Cik Wani', 1, 'Pending', '–', 'Friends']
];
