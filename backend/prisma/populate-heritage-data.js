import { PrismaClient } from '@prisma/client';
import { runSeed } from './seed.js';

const prisma = new PrismaClient();

const ENRICHED_INFO = {
  'taj-mahal': {
    summary:
      'An ivory-white marble mausoleum on the right bank of the Yamuna River in Agra, Uttar Pradesh. Set within formal Charbagh gardens bounded on three sides by crenellated walls, the 17-hectare complex also includes a mosque and a guest house.',
    significance:
      'Commissioned in 1631 by the fifth Mughal emperor Shah Jahan for his wife Mumtaz Mahal (and later housing Shah Jahan himself), the Taj Mahal is a UNESCO World Heritage Site showcasing symmetrical Indo-Islamic and Mughal architecture.',
  },
  'red-fort': {
    summary:
      'Lal Qila is a historic red sandstone Mughal fortress in Old Delhi, designed by architect Ustad Ahmad Lahori. It served as the principal residence of the Mughal emperors following Shah Jahan’s decision to shift the capital from Agra to Delhi.',
    significance:
      'A UNESCO World Heritage Site combining Persian and Indian architectural traditions. On 15 August 1947, India’s first Prime Minister Jawaharlal Nehru hoisted the national flag above Lahori Gate, beginning an enduring Independence Day tradition.',
  },
  'qutub-minar': {
    summary:
      'A towering fluted red sandstone minaret and victory tower in the Qutb complex at Mehrauli, South Delhi, containing 399 steps and intricate geometric and calligraphic bands with stalactite bracketing beneath each balcony.',
    significance:
      'Initiated by Qutab-ud-din Aibak around 1199 CE and completed by successive Delhi Sultanate rulers (including Firuz Shah Tughlaq in 1368), the Qutb Minar and its surrounding complex form a UNESCO World Heritage Site.',
  },
  'humayuns-tomb': {
    summary:
      'Maqbara-i Humayun in Nizamuddin East, Delhi, was the first garden-tomb built on the Indian subcontinent and the first monument to employ red sandstone at such monumental scale. Designed by Persian architects Mirak Mirza Ghiyas and Sayyid Muhammad.',
    significance:
      'Commissioned in 1558 by Empress Bega Begum for Emperor Humayun and inscribed as a UNESCO World Heritage Site in 1993, its Charbagh garden-tomb layout directly inspired later Mughal mausoleums including the Taj Mahal.',
  },
  'hawa-mahal': {
    summary:
      'Known as the "Palace of Winds," Hawa Mahal is a five-storey red and pink sandstone facade at the edge of Jaipur’s City Palace, extending to the royal zenana chambers with 953 honeycomb-latticed jharokha windows.',
    significance:
      'Built in 1799 by Maharaja Sawai Pratap Singh and designed by Lal Chand Ustad, the jharokha latticework enabled natural cross-ventilation while allowing royal women to observe street festivals unseen.',
  },
  'amer-fort': {
    summary:
      'Perched high on a hill overlooking Maota Lake 11 km from Jaipur, Amer (Amber) Fort is a four-level red sandstone and marble palace complex featuring the Diwan-e-Aam, Diwan-e-Khas, Sukh Niwas, and the mirrored Sheesh Mahal.',
    significance:
      'Commissioned in 1592 by Raja Man Singh I and expanded under Mirza Raja Jai Singh I, Amer served as the Kachwaha Rajput capital until 1727 and is part of the UNESCO-listed Hill Forts of Rajasthan.',
  },
  'hampi': {
    summary:
      'Spread across a boulder-strewn landscape near the Tungabhadra River in Karnataka, the Group of Monuments at Hampi preserves fortified gateways, temple complexes, markets, and royal enclosures of the historic city of Vijayanagara.',
    significance:
      'Capital of the Vijayanagara Empire from 1336 to 1565 and estimated by historians to be among the world’s largest cities around 1500 CE, Hampi is a UNESCO World Heritage Site and continuing Shaivite pilgrimage centre.',
  },
  'mysore-palace': {
    summary:
      'Amba Vilas Palace in Mysuru, Karnataka, is the grand royal residence of the Wadiyar dynasty, designed by Henry Irwin and Edwin Wolleston Fritchley in the Indo-Saracenic style blending Indo-Islamic, Rajput, Hoysala, and Gothic elements.',
    significance:
      'Commissioned in August 1897 by Krishnaraja Wodeyar IV after a fire destroyed the earlier wooden palace and completed in 1912, it remains the historic seat of the Kingdom of Mysore and focal point of the annual Mysore Dasara festival.',
  },
  'virupaksha-temple': {
    summary:
      'Situated on the banks of the Tungabhadra River in Hampi, the Virupaksha Temple dedicated to Shiva (as Virupaksha) features towering gopurams, pillared mandapas, and courtyards integrated into the Hemkuta Hill sacred landscape.',
    significance:
      'With uninterrupted worship since the 7th century CE, expanded under Vijayanagara ruler Deva Raya II and Emperor Krishnadevaraya (1510 CE), it is part of the UNESCO-listed Group of Monuments at Hampi.',
  },
  'meenakshi-temple': {
    summary:
      'Meenakshi Sundareswarar Temple stands on the southern bank of the Vaigai River in Madurai, Tamil Nadu, celebrated for its towering, brightly sculpted Dravidian gopurams, thousand-pillar hall, and sacred Golden Lotus tank.',
    significance:
      'Referenced in 6th-century Tamil texts and Tevaram hymns, rebuilt in the 14th century, and extensively expanded by the Madurai Nayaks in the 16th–17th centuries, it is a major theological confluence of Shaivism, Shaktism, and Vaishnavism.',
  },
  'shore-temple': {
    summary:
      'Built of sculpted granite blocks overlooking the Bay of Bengal at Mahabalipuram (Mamallapuram), Tamil Nadu, the Shore Temple complex houses shrines to Shiva and Vishnu in one of South India’s earliest structural stone temples.',
    significance:
      'Constructed around 725 CE during the reign of Pallava King Narasimhavarman II, it forms part of the Group of Monuments at Mahabalipuram, inscribed as a UNESCO World Heritage Site in 1984.',
  },
  'charminar': {
    summary:
      'Located on the east bank of the Musi River in Hyderabad beside Makkah Masjid and Laad Bazaar, the Charminar ("four minarets") is a square granite and lime-mortar monument crowned by four ornate minarets and an upper-floor mosque.',
    significance:
      'Constructed in 1591 CE at the heart of the newly founded city of Hyderabad, it served as the city’s defining skyline landmark for nearly four centuries and is officially incorporated into the emblem of Telangana.',
  },
  'golconda-fort': {
    summary:
      'A fortified granite citadel and ruined royal city on the western outskirts of Hyderabad, featuring layered defensive walls, acoustic entryways, royal halls, and water systems ascending a 120-metre granite hill.',
    significance:
      'Originating as an 11th–12th century Kakatiya mud fort before Sultan Quli established the Qutb Shahi capital in 1518, Golconda became a world-renowned diamond trading centre before falling to Aurangzeb’s Mughal siege in 1687.',
  },
  'gateway-of-india': {
    summary:
      'A 26-metre basalt ceremonial arch on Mumbai’s Apollo Bunder waterfront facing the Arabian Sea, designed by architect George Wittet in the Indo-Saracenic style drawing on 16th-century Gujarati architectural motifs.',
    significance:
      'Built to commemorate King George V’s December 1911 landing and completed in 1924, it served as a ceremonial entrance to India and became the historic point of departure for the last British troops in 1948.',
  },
  'ajanta-caves': {
    summary:
      'A horseshoe-shaped gorge in Aurangabad district, Maharashtra, housing 30 rock-cut Buddhist monastic halls (viharas) and worship sanctuaries (chaityas) carved into a 75-metre basalt cliff wall.',
    significance:
      'Created in two major phases from the 2nd century BCE to c. 480 CE, the UNESCO World Heritage Site is celebrated for expressive Jataka murals and rock-cut Buddhist sculptures.',
  },
  'ellora-caves': {
    summary:
      'Carved out of the basalt Charanandri Hills near Aurangabad, Ellora comprises over 100 rock-cut excavations (34 open to visitors), including 12 Buddhist, 17 Hindu, and 5 Jain caves—anchored by Cave 16, the monolithic Kailash temple.',
    significance:
      'Dating between 600 and 1000 CE and constructed largely under the Rashtrakuta dynasty, this UNESCO World Heritage Site showcases India’s largest single monolithic rock excavation alongside multi-faith religious harmony.',
  },
  'statue-of-unity': {
    summary:
      'Standing 182 metres tall on the Narmada River facing the Sardar Sarovar Dam near Kevadia, Gujarat, the Statue of Unity is the world’s tallest statue, sculpted by Ram V. Sutar and constructed by Larsen & Toubro.',
    significance:
      'Honouring Sardar Vallabhbhai Patel (1875–1950), India’s first Deputy Prime Minister and Home Minister who led the political integration of independent India, the monument was inaugurated on 31 October 2018.',
  },
  'rani-ki-vav': {
    summary:
      'Literally "The Queen’s Stepwell," Rani ki Vav in Patan, Gujarat, is an inverted subterranean temple descending seven terraced stair levels on the banks of the Saraswati River, adorned with over 500 principal sculptures.',
    significance:
      'Attributed to Queen Udayamati of the 11th-century Chaulukya dynasty, rediscovered in the 1940s, restored by the ASI in the 1980s, and inscribed as a UNESCO World Heritage Site in 2014.',
  },
  'khajuraho': {
    summary:
      'Located in Chhatarpur district, Madhya Pradesh, the surviving 25 Hindu and Digambara Jain temples of Khajuraho—led by the soaring Kandariya Mahadeva Temple—exemplify Nagara-style spires and richly carved sandstone friezes.',
    significance:
      'Built largely between 885 CE and 1000 CE under the Chandela dynasty and documented in 1838 by Captain T.S. Burt, the complex is a UNESCO World Heritage Site renowned for its sculptural artistry.',
  },
  'sanchi-stupa': {
    summary:
      'Set on a hilltop in Raisen district, Madhya Pradesh, the Great Stupa at Sanchi is a monumental hemispherical stone-clad dome topped by a ceremonial chatra parasol and surrounded by four intricately carved torana gateways.',
    significance:
      'Originally commissioned in brick by Mauryan Emperor Ashoka in the 3rd century BCE over Buddhist relics and enlarged with carved stone gateways in the 1st century BCE, Sanchi is a UNESCO World Heritage Site.',
  },
  'konark': {
    summary:
      'Dedicated to the Sun-god Surya on Odisha’s coastline near Puri, the 13th-century Konark Sun Temple is sculpted in the form of a colossal 30-metre stone chariot pulled by seven carved horses on immense stone wheels.',
    significance:
      'Attributed to King Narasingha Deva I of the Eastern Ganga dynasty around 1250 CE, this UNESCO World Heritage Site represents a pinnacle of Kalinga architecture and iconography.',
  },
  'victoria-memorial': {
    summary:
      'A grand white Makrana marble monument and museum set in 26 hectares of landscaped gardens on Kolkata’s Maidan, blending British neoclassical proportions with Indo-Saracenic domes and pavilions.',
    significance:
      'Constructed between 1906 and 1921 in memory of Queen Victoria (Empress of India, 1876–1901) and today managed by India’s Ministry of Culture as a major historical museum.',
  },
  'nalanda': {
    summary:
      'Archaeological remains of a vast brick Buddhist mahavihara (monastic university) near Rajgir in Bihar, preserving multi-storeyed residential viharas, lecture courtyards, votive stupas, and temple plinths.',
    significance:
      'Established around 427 CE under Gupta Emperor Kumaragupta I and active until c. 1400 CE, Nalanda was one of the ancient world’s foremost residential centres of scholarship and is a UNESCO World Heritage Site.',
  },
  'tawang': {
    summary:
      'Officially named Gaden Namgyal Lhatse, Tawang Monastery rises three storeys inside a 282-metre fortified wall in the Tawang Chu valley of Arunachal Pradesh, housing 65 residential buildings and valuable Kangyur and Tengyur scriptures.',
    significance:
      'Founded in 1680–1681 by Merak Lama Lodre Gyatso in accordance with the 5th Dalai Lama, it is the largest Buddhist monastery in India and a vital centre of the Gelug school of Vajrayana Buddhism.',
  },
  'kaziranga': {
    summary:
      'Stretching along the Brahmaputra River floodplains across Golaghat, Nagaon, Sonitpur, and Biswanath districts in Assam, Kaziranga combines tall elephant grass, wetlands (beels), and tropical moist broadleaf forests.',
    significance:
      'First established as a reserve forest in 1905 and later designated a UNESCO World Heritage Site and Tiger Reserve (2006), it protects the world’s largest population of the Indian one-horned rhinoceros alongside tigers, elephants, and swamp deer.',
  },
  'munnar': {
    summary:
      'Situated at roughly 1,600 metres in Kerala’s Western Ghats at the confluence of the Muthirapuzha, Nallathanni, and Kundali rivers ("three rivers"), Munnar is famed for rolling emerald tea estates and misty shola-grassland valleys.',
    significance:
      'Inhabited historically by indigenous Malayarayan and Muthuvan communities, surveyed in 1816–1817, and developed into tea plantations from the 1880s, Munnar sits within the Western Ghats UNESCO World Heritage mountain chain (2012).',
  },
  'ooty': {
    summary:
      'Udhagamandalam (Ooty), at 2,240 metres in Tamil Nadu’s Nilgiri Mountains, is known as the "Queen of Hill Stations," anchored by its artificial lake, botanical gardens, and the historic Nilgiri Mountain Railway.',
    significance:
      'Referenced in Sangam literature and home to Toda, Badaga, and Kota communities, Ooty was made a municipality in 1866 and served as the summer capital of the Madras Presidency.',
  },
  'coorg': {
    summary:
      'Kodagu (Coorg) occupies 4,102 sq km along the forested eastern slopes of Karnataka’s Western Ghats, rising to Tadiandamol peak (1,750 m) and containing Talakaveri, the sacred source of the Kaveri River.',
    significance:
      'Mentioned in Sangam-era history, ruled by the Haleri dynasty from the 16th century until 1834, and integrated into Mysore State in 1956, Kodagu’s Western Ghats sanctuaries form part of the 2012 UNESCO World Heritage region.',
  },
  'dal-lake': {
    summary:
      'An 18 sq km urban freshwater lake in Srinagar, Jammu & Kashmir, encircled by a 15.5 km boulevard of historic Mughal gardens, floating lotus beds, shikara boats, and carved cedar houseboats.',
    significance:
      'Revered as "Srinagar’s Jewel," Dal Lake flourished culturally in the 16th–17th centuries when Mughal emperors such as Jahangir laid out Shalimar Bagh and Nishat Bagh along its shores.',
  },
  'valley-of-flowers': {
    summary:
      'A high-altitude (3,352–3,658 m) alpine valley in Chamoli district, Uttarakhand, stretching 8 km through the transition zone between the Zanskar and Great Himalayas, renowned for seasonal meadows of endemic alpine blooms.',
    significance:
      'Established as an Indian national park in 1982 and inscribed as a UNESCO World Heritage Site in 2005 alongside Nanda Devi National Park, it forms part of the Nanda Devi Biosphere Reserve.',
  },
  'sundarbans': {
    summary:
      'Formed at the confluence of the Ganges, Brahmaputra, and Meghna rivers in the Bay of Bengal, the Sundarbans spans 10,277 sq km across West Bengal and Bangladesh—the largest contiguous tidal mangrove forest on Earth.',
    significance:
      'Named for its abundant sundri (Heritiera fomes) mangroves and home to 453 wildlife species including the Bengal tiger, India’s Sundarbans National Park was inscribed as a UNESCO World Heritage Site in 1987.',
  },
  'rann-of-kutch': {
    summary:
      'A vast 7,500 sq km seasonal salt marsh and clay desert in Kutch District, Gujarat—the southern extension of the Thar Desert—which floods during the monsoon and dries into blinding white crystalline salt flats in winter.',
    significance:
      'Derived from the Sanskrit word irina ("salt flat") attested in Vedic texts, the region is celebrated for Kutchi crafts, Banni grasslands, and the winter Rann Utsav cultural festival.',
  },
};

const TIMELINES = {
  'taj-mahal': [
    { year: 1631, title: 'Commissioned by Shah Jahan', description: 'Mughal Emperor Shah Jahan commissioned the mausoleum in Agra following the death of Mumtaz Mahal.', sourceNote: 'Wikipedia — Taj Mahal (https://en.wikipedia.org/wiki/Taj_Mahal)' },
    { year: 1643, title: '12th Anniversary Observance', description: 'On 6 February 1643, Shah Jahan held the first recorded ceremony at the mausoleum marking the 12th anniversary of Mumtaz Mahal’s death.', sourceNote: 'Wikipedia — Taj Mahal (https://en.wikipedia.org/wiki/Taj_Mahal)' },
    { year: 1648, title: 'Main Mausoleum Completed', description: 'Construction of the ivory-white marble central mausoleum reached completion, while surrounding garden and courtyard structures continued.', sourceNote: 'Wikipedia — Taj Mahal (https://en.wikipedia.org/wiki/Taj_Mahal)' },
    { year: 1653, title: 'Full Complex Completed', description: 'Work on the mosque, guest house, gates, and Charbagh gardens across the 17-hectare complex was completed.', sourceNote: 'Wikipedia — Taj Mahal (https://en.wikipedia.org/wiki/Taj_Mahal)' },
  ],
  'red-fort': [
    { year: 1639, title: 'Foundation Commissioned', description: 'On 12 May 1639, Emperor Shah Jahan commissioned the Red Fort as the palace citadel of Shahjahanabad when moving the Mughal capital from Agra to Delhi.', sourceNote: 'Wikipedia — Red Fort (https://en.wikipedia.org/wiki/Red_Fort)' },
    { year: 1739, title: 'Invasion of Nadir Shah', description: 'During the Afsharid invasion by Nadir Shah, the fort was plundered and stripped of artwork and royal jewels.', sourceNote: 'Wikipedia — Red Fort (https://en.wikipedia.org/wiki/Red_Fort)' },
    { year: 1857, title: 'Post-1857 British Garrison', description: 'Following the Indian Rebellion of 1857, several interior marble pavilions were demolished and the fort was repurposed as a military garrison.', sourceNote: 'Wikipedia — Red Fort (https://en.wikipedia.org/wiki/Red_Fort)' },
    { year: 1947, title: 'First Independence Day Flag Hoisting', description: 'On 15 August 1947, Prime Minister Jawaharlal Nehru hoisted the Indian national flag above Lahori Gate.', sourceNote: 'Wikipedia — Red Fort (https://en.wikipedia.org/wiki/Red_Fort)' },
  ],
  'qutub-minar': [
    { year: 1199, title: 'Victory Tower Initiated', description: 'Qutab-ud-din Aibak initiated construction of the red sandstone minaret in Mehrauli to mark the start of Delhi Sultanate rule, completing the first storey.', sourceNote: 'Wikipedia — Qutb Minar (https://en.wikipedia.org/wiki/Qutb_Minar)' },
    { year: 1220, title: 'Early Sultanate Completion', description: 'Successive rulers of the Delhi Sultanate continued building the upper stages of the fluted sandstone shaft between 1199 and 1220.', sourceNote: 'Wikipedia — Qutb Minar (https://en.wikipedia.org/wiki/Qutb_Minar)' },
    { year: 1368, title: 'Tughlaq Reconstruction', description: 'Firuz Shah Tughlaq rebuilt the uppermost storeys of the tower and added a decorative cupola.', sourceNote: 'Wikipedia — Qutb Minar (https://en.wikipedia.org/wiki/Qutb_Minar)' },
  ],
  'humayuns-tomb': [
    { year: 1538, title: 'Dina-panah Citadel Founded', description: 'Emperor Humayun founded the nearby Dina-panah Citadel (Purana Qila) in Delhi, establishing the imperial setting of Nizamuddin East.', sourceNote: "Wikipedia — Humayun's tomb (https://en.wikipedia.org/wiki/Humayun%27s_tomb)" },
    { year: 1547, title: 'Tomb of Isa Khan Niazi', description: 'The octagonal tomb complex of Isa Khan Niazi was constructed along the western approach twenty years before Humayun’s main tomb.', sourceNote: "Wikipedia — Humayun's tomb (https://en.wikipedia.org/wiki/Humayun%27s_tomb)" },
    { year: 1558, title: 'Mausoleum Commissioned', description: 'Empress Bega Begum commissioned the garden-tomb, designed by Persian architects Mirak Mirza Ghiyas and Sayyid Muhammad.', sourceNote: "Wikipedia — Humayun's tomb (https://en.wikipedia.org/wiki/Humayun%27s_tomb)" },
    { year: 1993, title: 'UNESCO World Heritage Inscription', description: 'Humayun’s Tomb was declared a UNESCO World Heritage Site and subsequently underwent comprehensive conservation.', sourceNote: "Wikipedia — Humayun's tomb (https://en.wikipedia.org/wiki/Humayun%27s_tomb)" },
  ],
  'hawa-mahal': [
    { year: 1799, title: 'Construction of the Palace of Winds', description: 'Maharaja Sawai Pratap Singh commissioned Hawa Mahal in Jaipur, designed by architect Lal Chand Ustad with 953 honeycomb jharokha windows.', sourceNote: 'Wikipedia — Hawa Mahal (https://en.wikipedia.org/wiki/Hawa_Mahal)' },
  ],
  'amer-fort': [
    { year: 1592, title: 'Kachwaha Fort Commissioned', description: 'Raja Man Singh I commissioned the present red sandstone and marble palace complex at Amer overlooking Maota Lake.', sourceNote: 'Wikipedia — Amber Fort (https://en.wikipedia.org/wiki/Amber_Fort)' },
    { year: 1727, title: 'Capital Shifted to Jaipur', description: 'Maharaja Sawai Jai Singh II moved the Kachwaha capital from the hilltop fort of Amber to the newly planned city of Jaipur.', sourceNote: 'Wikipedia — Amber Fort (https://en.wikipedia.org/wiki/Amber_Fort)' },
  ],
  'hampi': [
    { year: 1336, title: 'Vijayanagara Capital Founded', description: 'Hampi became the imperial capital of the Vijayanagara (Karnata) Empire along the Tungabhadra River.', sourceNote: 'Wikipedia — Hampi (https://en.wikipedia.org/wiki/Hampi)' },
    { year: 1500, title: 'Peak Imperial Metropolis', description: 'By 1500 CE, Hampi-Vijayanagara is estimated by historians to have been the world’s second-largest city and a thriving hub for Persian and European trade.', sourceNote: 'Wikipedia — Hampi (https://en.wikipedia.org/wiki/Hampi)' },
    { year: 1565, title: 'Fall & Abandonment of Vijayanagara', description: 'Following defeat by a coalition of Deccan sultanates in 1565, the capital was sacked and abandoned, leaving extensive stone ruins.', sourceNote: 'Wikipedia — Hampi (https://en.wikipedia.org/wiki/Hampi)' },
  ],
  'mysore-palace': [
    { year: 1897, title: 'New Palace Commissioned', description: 'In August 1897, Krishnaraja Wodeyar IV commissioned architects Henry Irwin and Edwin Wolleston Fritchley to design a new Indo-Saracenic palace after a fire destroyed the earlier structure.', sourceNote: 'Wikipedia — Mysore Palace (https://en.wikipedia.org/wiki/Mysore_Palace)' },
    { year: 1912, title: 'Completion of Amba Vilas Palace', description: 'Construction of the present Mysore Palace was completed, serving as the royal residence of the Wadiyar dynasty and host of Mysore Dasara.', sourceNote: 'Wikipedia — Mysore Palace (https://en.wikipedia.org/wiki/Mysore_Palace)' },
  ],
  'virupaksha-temple': [
    { year: 650, title: 'Early Shaiva Sanctuary', description: 'Uninterrupted worship at the Virupaksha-Pampa sanctuary began around the 7th century CE, predating the Vijayanagara capital.', sourceNote: 'Wikipedia — Virupaksha Temple, Hampi (https://en.wikipedia.org/wiki/Virupaksha_Temple,_Hampi)' },
    { year: 1430, title: 'Expansion Under Deva Raya II', description: 'Lakkan Dandesha, a chieftain under Vijayanagara ruler Deva Raya II, carried out major structural expansions of the temple complex.', sourceNote: 'Wikipedia — Virupaksha Temple, Hampi (https://en.wikipedia.org/wiki/Virupaksha_Temple,_Hampi)' },
    { year: 1510, title: 'Krishnadevaraya’s Coronation Additions', description: 'Inscriptions dated 1510 CE record Emperor Krishnadevaraya commissioning the central pillared hall and eastern gateway gopuram.', sourceNote: 'Wikipedia — Virupaksha Temple, Hampi (https://en.wikipedia.org/wiki/Virupaksha_Temple,_Hampi)' },
  ],
  'meenakshi-temple': [
    { year: 550, title: 'Early Tamil Literary References', description: 'Tamil texts from the 6th century CE reference the temple in Madurai, later celebrated in Nayanar Tevaram hymns.', sourceNote: 'Wikipedia — Meenakshi Temple (https://en.wikipedia.org/wiki/Meenakshi_Temple)' },
    { year: 1150, title: 'Pandya Era Construction', description: 'Early surviving stone structures of the Madurai temple complex were erected under Pandya patronage during the 12th and 13th centuries.', sourceNote: 'Wikipedia — Meenakshi Temple (https://en.wikipedia.org/wiki/Meenakshi_Temple)' },
    { year: 1350, title: 'Vijayanagara Rebuilding', description: 'Following Delhi Sultanate raids, the temple was rebuilt under the Vijayanagara Empire in the 14th century.', sourceNote: 'Wikipedia — Meenakshi Temple (https://en.wikipedia.org/wiki/Meenakshi_Temple)' },
    { year: 1600, title: 'Madurai Nayak Expansions', description: 'The Madurai Nayaks extensively expanded the temple corridors, mandapas, and towering sculpted gopurams across the 16th and 17th centuries.', sourceNote: 'Wikipedia — Meenakshi Temple (https://en.wikipedia.org/wiki/Meenakshi_Temple)' },
  ],
  'shore-temple': [
    { year: 725, title: 'Built Under Pallava Rule', description: 'Constructed of granite blocks c. 725 CE during the reign of Pallava King Narasimhavarman II overlooking the busy port of Mahabalipuram.', sourceNote: 'Wikipedia — Shore Temple (https://en.wikipedia.org/wiki/Shore_Temple)' },
    { year: 1984, title: 'UNESCO World Heritage Site', description: 'Classified as part of the Group of Monuments at Mahabalipuram UNESCO World Heritage Site.', sourceNote: 'Wikipedia — Shore Temple (https://en.wikipedia.org/wiki/Shore_Temple)' },
  ],
  'charminar': [
    { year: 1591, title: 'Monument Constructed in Hyderabad', description: 'Built in 1591 CE on the east bank of the Musi River with four ornate minarets and a top-floor mosque, anchoring the city of Hyderabad.', sourceNote: 'Wikipedia — Charminar (https://en.wikipedia.org/wiki/Charminar)' },
    { year: 1987, title: '396 Years as Tallest Structure', description: 'The Charminar remained Hyderabad’s tallest structure for 396 years until 1987 and endures as the emblem of Telangana.', sourceNote: 'Wikipedia — Charminar (https://en.wikipedia.org/wiki/Charminar)' },
  ],
  'golconda-fort': [
    { year: 1150, title: 'Kakatiya Mud Fort Origins', description: 'Initially built out of mud walls on a granite hill under Kakatiya ruler Prataparudra in the 11th–12th centuries.', sourceNote: 'Wikipedia — Golconda (https://en.wikipedia.org/wiki/Golconda)' },
    { year: 1518, title: 'Qutb Shahi Capital Established', description: 'Sultan Quli declared independence from the Bahmani Sultanate in 1518, fortifying Golconda in stone as the capital and diamond trading hub.', sourceNote: 'Wikipedia — Golconda (https://en.wikipedia.org/wiki/Golconda)' },
    { year: 1687, title: 'Mughal Siege & Annexation', description: 'After an eight-month siege led by Mughal Emperor Aurangzeb, Golconda fell on 22 September 1687.', sourceNote: 'Wikipedia — Golconda (https://en.wikipedia.org/wiki/Golconda)' },
    { year: 2014, title: 'UNESCO Tentative List', description: 'Added to India’s UNESCO World Heritage Tentative List under Monuments and Forts of the Deccan Sultanate.', sourceNote: 'Wikipedia — Golconda (https://en.wikipedia.org/wiki/Golconda)' },
  ],
  'gateway-of-india': [
    { year: 1911, title: 'Commemorating Royal Landing', description: 'Erected to mark the December 1911 landing of King George V at Apollo Bunder, Mumbai.', sourceNote: 'Wikipedia — Gateway of India (https://en.wikipedia.org/wiki/Gateway_of_India)' },
    { year: 1913, title: 'Foundation Stone Laid', description: 'The foundation stone was laid in March 1913, with George Wittet’s final Indo-Saracenic design sanctioned in 1914.', sourceNote: 'Wikipedia — Gateway of India (https://en.wikipedia.org/wiki/Gateway_of_India)' },
    { year: 1924, title: 'Basalt Arch Completed', description: 'Construction of the 26-metre basalt ceremonial arch was completed.', sourceNote: 'Wikipedia — Gateway of India (https://en.wikipedia.org/wiki/Gateway_of_India)' },
    { year: 1948, title: 'Departure of Last British Troops', description: 'Following Indian independence in 1947, the final British troops departed India through the Gateway in 1948.', sourceNote: 'Wikipedia — Gateway of India (https://en.wikipedia.org/wiki/Gateway_of_India)' },
  ],
  'ajanta-caves': [
    { year: -150, title: 'First Phase Excavations', description: 'Early Hinayana Buddhist rock-cut chaityas and viharas were excavated into the basalt cliff starting around the 2nd century BCE.', sourceNote: 'Wikipedia — Ajanta Caves (https://en.wikipedia.org/wiki/Ajanta_Caves)' },
    { year: 460, title: 'Second Phase Murals & Sculptures', description: 'Between roughly 460 and 480 CE, Vakataka-era patrons created elaborate murals depicting the Jataka tales and Mahayana sculptures.', sourceNote: 'Wikipedia — Ajanta Caves (https://en.wikipedia.org/wiki/Ajanta_Caves)' },
  ],
  'ellora-caves': [
    { year: 600, title: 'Early Rock-Cut Caves Begun', description: 'Excavation of the Buddhist and early Hindu caves into the basalt Charanandri Hills began around 600 CE.', sourceNote: 'Wikipedia — Ellora Caves (https://en.wikipedia.org/wiki/Ellora_Caves)' },
    { year: 753, title: 'Rashtrakuta Monolithic Kailash Temple', description: 'Under the Rashtrakuta dynasty (from 753 CE onward), Cave 16—the monolithic Kailash Temple—and Jain caves were carved through 1000 CE.', sourceNote: 'Wikipedia — Ellora Caves (https://en.wikipedia.org/wiki/Ellora_Caves)' },
  ],
  'statue-of-unity': [
    { year: 2010, title: 'Project Announced', description: 'First announced in 2010 by then Chief Minister of Gujarat Narendra Modi to honour Sardar Vallabhbhai Patel.', sourceNote: 'Wikipedia — Statue of Unity (https://en.wikipedia.org/wiki/Statue_of_Unity)' },
    { year: 2013, title: 'Construction Commenced', description: 'In October 2013, Larsen & Toubro began construction of the 182-metre statue designed by sculptor Ram V. Sutar.', sourceNote: 'Wikipedia — Statue of Unity (https://en.wikipedia.org/wiki/Statue_of_Unity)' },
    { year: 2018, title: 'Inauguration on Patel’s 143rd Birth Anniversary', description: 'Inaugurated on 31 October 2018 facing the Sardar Sarovar Dam in Kevadia.', sourceNote: 'Wikipedia — Statue of Unity (https://en.wikipedia.org/wiki/Statue_of_Unity)' },
  ],
  'rani-ki-vav': [
    { year: 1050, title: 'Chaulukya Stepwell Constructed', description: 'Attributed to Queen Udayamati, wife of 11th-century Chaulukya king Bhima I, designed as a seven-level subterranean inverted temple.', sourceNote: 'Wikipedia — Rani ki Vav (https://en.wikipedia.org/wiki/Rani_ki_Vav)' },
    { year: 1304, title: 'Recorded in Prabandha-Chintamani', description: 'Jain scholar Merutunga documented Udayamati’s construction of the Patan stepwell in the Prabandha-Chintamani.', sourceNote: 'Wikipedia — Rani ki Vav (https://en.wikipedia.org/wiki/Rani_ki_Vav)' },
    { year: 1980, title: 'ASI Desilting & Restoration', description: 'Rediscovered in the 1940s after silting over, the stepwell was excavated and restored by the Archaeological Survey of India in the 1980s.', sourceNote: 'Wikipedia — Rani ki Vav (https://en.wikipedia.org/wiki/Rani_ki_Vav)' },
    { year: 2014, title: 'UNESCO World Heritage Inscription', description: 'Listed as a UNESCO World Heritage Site in 2014.', sourceNote: 'Wikipedia — Rani ki Vav (https://en.wikipedia.org/wiki/Rani_ki_Vav)' },
  ],
  'khajuraho': [
    { year: 885, title: 'Chandela Temple Construction', description: 'Most of the Hindu and Digambara Jain temples at Khajuraho were built between 885 CE and 1000 CE under the Chandela dynasty.', sourceNote: 'Wikipedia — Khajuraho Group of Monuments (https://en.wikipedia.org/wiki/Khajuraho_Group_of_Monuments)' },
    { year: 1838, title: 'Modern Redocumentation', description: 'Engineer Captain T.S. Burt visited the overgrown temple site in 1838 and published his findings in the Journal of the Asiatic Society of Bengal.', sourceNote: 'Wikipedia — Khajuraho Group of Monuments (https://en.wikipedia.org/wiki/Khajuraho_Group_of_Monuments)' },
  ],
  'sanchi-stupa': [
    { year: -250, title: 'Ashokan Brick Stupa Built', description: 'Mauryan Emperor Ashoka commissioned the original hemispherical brick stupa over Buddhist relics in the 3rd century BCE.', sourceNote: 'Wikipedia — Sanchi Stupa (https://en.wikipedia.org/wiki/Sanchi_Stupa)' },
    { year: -50, title: 'Carved Stone Toranas Added', description: 'In the 1st century BCE, four elaborately sculpted torana gateways and a stone balustrade were erected around the Great Stupa.', sourceNote: 'Wikipedia — Sanchi Stupa (https://en.wikipedia.org/wiki/Sanchi_Stupa)' },
  ],
  'konark': [
    { year: 1250, title: 'Sun Temple Built by Narasingha Deva I', description: 'Constructed c. 1250 CE by King Narasingha Deva I of the Eastern Ganga dynasty in Kalinga architectural style as a monumental stone chariot for Surya.', sourceNote: 'Wikipedia — Konark Sun Temple (https://en.wikipedia.org/wiki/Konark_Sun_Temple)' },
  ],
  'victoria-memorial': [
    { year: 1906, title: 'Memorial Construction Begun', description: 'Construction began in Central Kolkata’s Maidan in 1906 following Lord Curzon’s proposal after Queen Victoria’s death in 1901.', sourceNote: 'Wikipedia — Victoria Memorial, Kolkata (https://en.wikipedia.org/wiki/Victoria_Memorial,_Kolkata)' },
    { year: 1910, title: 'Marble Superstructure Raised', description: 'Martin & Co. of Calcutta began work on the white marble superstructure.', sourceNote: 'Wikipedia — Victoria Memorial, Kolkata (https://en.wikipedia.org/wiki/Victoria_Memorial,_Kolkata)' },
    { year: 1921, title: 'Completed & Opened', description: 'Completed in 1921 as an Indo-Saracenic marble monument and museum set in 26 hectares of gardens.', sourceNote: 'Wikipedia — Victoria Memorial, Kolkata (https://en.wikipedia.org/wiki/Victoria_Memorial,_Kolkata)' },
  ],
  'nalanda': [
    { year: 427, title: 'Mahavihara Established', description: 'Established around 427 CE under Gupta Emperor Kumaragupta I near Rajagriha (Rajgir), growing into a premier residential centre of Buddhist learning.', sourceNote: 'Wikipedia — Nalanda mahavihara (https://en.wikipedia.org/wiki/Nalanda_mahavihara)' },
    { year: 1400, title: 'End of Active Monastic Era', description: 'Nalanda mahavihara operated across nearly a millennium from 427 CE until around 1400 CE.', sourceNote: 'Wikipedia — Nalanda mahavihara (https://en.wikipedia.org/wiki/Nalanda_mahavihara)' },
  ],
  'tawang': [
    { year: 1680, title: 'Monastery Founded in Tawang Chu Valley', description: 'Founded in 1680–1681 by Merak Lama Lodre Gyatso in accordance with the wishes of the 5th Dalai Lama, Ngawang Lobsang Gyatso.', sourceNote: 'Wikipedia — Tawang Monastery (https://en.wikipedia.org/wiki/Tawang_Monastery)' },
  ],
  'kaziranga': [
    { year: 1905, title: 'Established as Reserve Forest', description: 'Kaziranga was established in 1905 as a reserve forest along the Brahmaputra floodplains.', sourceNote: 'Wikipedia — Kaziranga National Park (https://en.wikipedia.org/wiki/Kaziranga_National_Park)' },
    { year: 2005, title: 'Centennial Year Celebrated', description: 'Marked 100 years of wildlife conservation since its 1905 establishment.', sourceNote: 'Wikipedia — Kaziranga National Park (https://en.wikipedia.org/wiki/Kaziranga_National_Park)' },
    { year: 2006, title: 'Declared a Tiger Reserve', description: 'Designated an Indian Tiger Reserve in 2006 in addition to its UNESCO World Heritage status.', sourceNote: 'Wikipedia — Kaziranga National Park (https://en.wikipedia.org/wiki/Kaziranga_National_Park)' },
  ],
  'munnar': [
    { year: 1816, title: 'First Terrain Survey', description: 'Benjamin Swayne Ward undertook the first recorded survey of Munnar’s Western Ghats terrain in 1816–1817.', sourceNote: 'Wikipedia — Munnar (https://en.wikipedia.org/wiki/Munnar)' },
    { year: 1879, title: 'Plantation Concessions Granted', description: 'John Daniel Munro obtained land concessions in 1879 from the Poonjar Royal Family, leading to tea plantation development through the 1880s.', sourceNote: 'Wikipedia — Munnar (https://en.wikipedia.org/wiki/Munnar)' },
    { year: 2012, title: 'Western Ghats UNESCO Inscription', description: 'The surrounding Western Ghats mountain range was inscribed as a UNESCO World Heritage Site in 2012.', sourceNote: 'Wikipedia — Munnar (https://en.wikipedia.org/wiki/Munnar)' },
  ],
  'ooty': [
    { year: 1866, title: 'Ooty Made a Municipality', description: 'Developed around an artificial lake in the early 19th century, Ooty was constituted as a municipality in 1866 and served as summer capital of the Madras Presidency.', sourceNote: 'Wikipedia — Ooty (https://en.wikipedia.org/wiki/Ooty)' },
  ],
  'coorg': [
    { year: 1834, title: 'End of Haleri Dynasty', description: 'After centuries of Haleri rule from the 16th century, the British annexed Coorg in 1834 following the Coorg War.', sourceNote: 'Wikipedia — Kodagu district (https://en.wikipedia.org/wiki/Kodagu_district)' },
    { year: 1956, title: 'Merged into Mysore State', description: 'Administratively separate Coorg State was merged into the enlarged Mysore State (later Karnataka) in 1956.', sourceNote: 'Wikipedia — Kodagu district (https://en.wikipedia.org/wiki/Kodagu_district)' },
    { year: 2012, title: 'Western Ghats UNESCO Recognition', description: 'Protected sanctuaries in Kodagu’s Western Ghats became part of the Western Ghats UNESCO World Heritage Site in 2012.', sourceNote: 'Wikipedia — Kodagu district (https://en.wikipedia.org/wiki/Kodagu_district)' },
  ],
  'dal-lake': [
    { year: 1619, title: 'Mughal Gardens Laid Along Shore', description: 'During Mughal Emperor Jahangir’s reign in the early 17th century, formal Mughal gardens including Shalimar Bagh and Nishat Bagh were developed along Dal Lake’s shores.', sourceNote: 'Wikipedia — Dal Lake (https://en.wikipedia.org/wiki/Dal_Lake)' },
  ],
  'valley-of-flowers': [
    { year: 1982, title: 'National Park Established', description: 'Designated as Valley of Flowers National Park in Chamoli, Uttarakhand, to protect its endemic alpine meadows and Himalayan wildlife.', sourceNote: 'Wikipedia — Valley of Flowers National Park (https://en.wikipedia.org/wiki/Valley_of_Flowers_National_Park)' },
    { year: 2005, title: 'UNESCO World Heritage Extension', description: 'Inscribed as a UNESCO World Heritage Site in 2005 as an extension to Nanda Devi National Park.', sourceNote: 'Wikipedia — Valley of Flowers National Park (https://en.wikipedia.org/wiki/Valley_of_Flowers_National_Park)' },
  ],
  'sundarbans': [
    { year: 1987, title: 'UNESCO World Heritage Inscription', description: 'Sundarbans National Park in West Bengal was inscribed as a UNESCO World Heritage Site in 1987.', sourceNote: 'Wikipedia — Sundarbans (https://en.wikipedia.org/wiki/Sundarbans)' },
    { year: 2020, title: 'IUCN Red List Ecosystem Assessment', description: 'The Indian Sundarbans mangrove ecosystem was assessed as endangered under the IUCN Red List of Ecosystems framework.', sourceNote: 'Wikipedia — Sundarbans (https://en.wikipedia.org/wiki/Sundarbans)' },
  ],
  'rann-of-kutch': [
    { year: 1750, title: 'Historical Kalhora Era Reference', description: 'Historically noted in regional records when the northern portion of the Great Rann lay under Sindh’s Kalhora dynasty.', sourceNote: 'Wikipedia — Great Rann of Kutch (https://en.wikipedia.org/wiki/Great_Rann_of_Kutch)' },
  ],
};

async function populate() {
  await runSeed();

  console.log('Enriching destination information and verified timelines...');
  for (const [id, info] of Object.entries(ENRICHED_INFO)) {
    await prisma.destination.update({
      where: { id },
      data: {
        summary: info.summary,
        significance: info.significance,
      },
    });
  }

  let totalEvents = 0;
  for (const [destinationId, events] of Object.entries(TIMELINES)) {
    await prisma.timelineEvent.deleteMany({ where: { destinationId } });
    await prisma.timelineEvent.createMany({
      data: events.map((ev, idx) => ({
        destinationId,
        year: ev.year,
        title: ev.title,
        description: ev.description,
        sourceNote: ev.sourceNote,
        sortOrder: idx,
      })),
    });
    totalEvents += events.length;
  }

  console.log(`Populated enriched details for ${Object.keys(ENRICHED_INFO).length} destinations and ${totalEvents} cited timeline events.`);
}

populate()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
