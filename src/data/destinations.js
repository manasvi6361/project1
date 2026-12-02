import images from './images.json';
/* SAMPLE DATA – temporary until the backend is ready (see services/api.js).
   IMAGES: `image`/`gallery`/`attribution` are intentionally empty. Each URL must be verified on Wikimedia Commons
   (file page + licence) before being added. Until then <SmartImage> shows the local fallback. */
export const regions=['North India','South India','West & Central India','East & Northeast India','Natural Destinations'];
const d=(id,name,city,state,region,category,summary,significance,lat,lng)=>({id,name,city,state,region,category,summary,significance,lat,lng,image:'',gallery:[],attribution:''});
const base=[
d('taj-mahal','Taj Mahal','Agra','Uttar Pradesh','North India','Monument','Ivory-white marble mausoleum on the Yamuna river.','Commissioned by Shah Jahan; UNESCO World Heritage Site.',27.1751,78.0421),
d('red-fort','Red Fort','Delhi','Delhi','North India','Fort','Red sandstone Mughal fort in Old Delhi.','UNESCO World Heritage Site.',28.6562,77.2410),
d('qutub-minar','Qutub Minar','Delhi','Delhi','North India','Monument','Towering medieval minaret of red sandstone.','UNESCO World Heritage Site.',28.5245,77.1855),
d('humayuns-tomb','Humayun’s Tomb','Delhi','Delhi','North India','Monument','Garden tomb of the second Mughal emperor.','UNESCO World Heritage Site.',28.5933,77.2507),
d('hawa-mahal','Hawa Mahal','Jaipur','Rajasthan','North India','Palace','Pink sandstone façade with many small windows.','Built in 1799.',26.9239,75.8267),
d('amer-fort','Amer Fort','Jaipur','Rajasthan','North India','Fort','Hilltop fort-palace above Maota Lake.','Part of the UNESCO-listed Hill Forts of Rajasthan.',26.9855,75.8513),
d('hampi','Hampi','Hampi','Karnataka','South India','Ruins','Boulder-strewn ruins of the Vijayanagara capital.','UNESCO World Heritage Site.',15.3350,76.4600),
d('mysore-palace','Mysore Palace','Mysuru','Karnataka','South India','Palace','Indo-Saracenic palace of the Wadiyar dynasty.','Historic seat of the Kingdom of Mysore.',12.3052,76.6552),
d('virupaksha-temple','Virupaksha Temple','Hampi','Karnataka','South India','Temple','Active temple to Shiva within the Hampi complex.','Part of the Hampi World Heritage Site.',15.3350,76.4600),
d('meenakshi-temple','Meenakshi Temple','Madurai','Tamil Nadu','South India','Temple','Dravidian temple with towering gopurams.','Dedicated to Meenakshi and Sundareswarar.',9.9195,78.1193),
d('shore-temple','Shore Temple','Mahabalipuram','Tamil Nadu','South India','Temple','Granite temple facing the Bay of Bengal.','UNESCO-listed Mahabalipuram monuments.',12.6169,80.1993),
d('charminar','Charminar','Hyderabad','Telangana','South India','Monument','Four-minaret monument in Hyderabad’s old city.','Built in 1591.',17.3616,78.4747),
d('golconda-fort','Golconda Fort','Hyderabad','Telangana','South India','Fort','Granite fort of the Qutb Shahi dynasty.','Known for its acoustics.',17.3833,78.4011),
d('gateway-of-india','Gateway of India','Mumbai','Maharashtra','West & Central India','Monument','Basalt arch on Mumbai’s waterfront.','Completed in 1924.',18.9220,72.8347),
d('ajanta-caves','Ajanta Caves','Aurangabad','Maharashtra','West & Central India','Caves','Rock-cut Buddhist caves with ancient murals.','UNESCO World Heritage Site.',20.5519,75.7033),
d('ellora-caves','Ellora Caves','Aurangabad','Maharashtra','West & Central India','Caves','Rock-cut Buddhist, Hindu and Jain temples.','UNESCO World Heritage Site.',20.0258,75.1780),
d('statue-of-unity','Statue of Unity','Kevadia','Gujarat','West & Central India','Monument','Statue honouring Sardar Vallabhbhai Patel.','Inaugurated in 2018.',21.8380,73.7191),
d('rani-ki-vav','Rani ki Vav','Patan','Gujarat','West & Central India','Stepwell','Intricately carved stepwell.','UNESCO World Heritage Site.',23.8593,72.1020),
d('khajuraho','Khajuraho Temples','Khajuraho','Madhya Pradesh','West & Central India','Temple','Medieval temples noted for sculpture.','UNESCO World Heritage Site.',24.8318,79.9199),
d('sanchi-stupa','Sanchi Stupa','Sanchi','Madhya Pradesh','West & Central India','Stupa','Ancient Buddhist stupa with carved gateways.','UNESCO World Heritage Site.',23.4793,77.7396),
d('konark','Konark Sun Temple','Konark','Odisha','East & Northeast India','Temple','Temple designed as a colossal chariot.','UNESCO World Heritage Site.',19.8876,86.0945),
d('victoria-memorial','Victoria Memorial','Kolkata','West Bengal','East & Northeast India','Monument','White-marble memorial and museum.','Completed in 1921.',22.5448,88.3426),
d('nalanda','Nalanda Ruins','Nalanda','Bihar','East & Northeast India','Ruins','Remains of an ancient Buddhist monastic university.','UNESCO World Heritage Site.',25.1357,85.4438),
d('tawang','Tawang Monastery','Tawang','Arunachal Pradesh','East & Northeast India','Monastery','Large Buddhist monastery in the Himalayas.','One of India’s largest monasteries.',27.5860,91.8594),
d('kaziranga','Kaziranga National Park','Golaghat','Assam','East & Northeast India','National Park','Wetland reserve of the one-horned rhinoceros.','UNESCO World Heritage Site.',26.5775,93.1711),
d('munnar','Munnar','Munnar','Kerala','Natural Destinations','Hill Station','Tea-covered hills in the Western Ghats.','Hill station in Idukki district.',10.0889,77.0595),
d('ooty','Ooty','Udhagamandalam','Tamil Nadu','Natural Destinations','Hill Station','Hill station in the Nilgiris.','Historic summer retreat.',11.4064,76.6932),
d('coorg','Coorg','Madikeri','Karnataka','Natural Destinations','Hill Station','Coffee-growing hills of the Western Ghats.','Also known as Kodagu.',12.4244,75.7382),
d('dal-lake','Dal Lake','Srinagar','Jammu & Kashmir','Natural Destinations','Lake','Himalayan lake known for its houseboats.','Central to Srinagar’s landscape.',34.1180,74.8680),
d('valley-of-flowers','Valley of Flowers','Chamoli','Uttarakhand','Natural Destinations','National Park','High-altitude valley of alpine flowers.','UNESCO World Heritage Site.',30.7280,79.6050),
d('sundarbans','Sundarbans','South 24 Parganas','West Bengal','Natural Destinations','Mangrove','Vast mangrove delta.','UNESCO World Heritage Site.',21.9497,88.8998),
d('rann-of-kutch','Rann of Kutch','Kutch','Gujarat','Natural Destinations','Salt Desert','Vast seasonal salt marsh.','Known for the Rann Utsav festival.',23.8333,69.6667)];
export const destinations=base.map(x=>({...x,...(images[x.id]||{})})); // real photos merged from images.json (npm run images)
