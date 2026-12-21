// Ready-made quizzes the admin can add to a course with one click
// (Website Quizzes > Add ready-made quiz). Each student gets 30 questions drawn at random (30 marks).
// Each question: [English, Bangla,
// options, index of the right option]. Options are shuffled when the quiz
// is created, so the right answer is not always in the same place.

const ILM = [
  // Aqidah
  ["In the Hadith of Jibril, belief in Qadr (divine decree) is which pillar of Iman?", "হাদীসে জিবরীলে তাকদীরের প্রতি বিশ্বাস ঈমানের কততম রুকন হিসেবে এসেছে?", ["Sixth / ষষ্ঠ", "First / প্রথম", "Third / তৃতীয়", "Fifth / পঞ্চম"], 0],
  ["Which angel is entrusted with blowing the Trumpet (Sur)?", "শিঙ্গায় (সূর) ফুঁ দেওয়ার দায়িত্বে কোন ফেরেশতা?", ["Israfil / ইসরাফীল", "Mikail / মীকাঈল", "Jibril / জিবরীল", "Malik / মালিক"], 0],
  ["The Prophet ﷺ called which sin 'the minor shirk' (ash-shirk al-asghar)?", "নবী ﷺ কোন গুনাহকে 'ছোট শিরক' বলেছেন?", ["Riya (showing off) / রিয়া (লোক দেখানো)", "Backbiting / গীবত", "Lying / মিথ্যা বলা", "Envy / হিংসা"], 0],
  ["What are the names of the two angels who question the dead in the grave?", "কবরে প্রশ্ন করেন যে দুই ফেরেশতা, তাঁদের নাম কী?", ["Munkar and Nakir / মুনকার ও নাকীর", "Harut and Marut / হারূত ও মারূত", "Raqib and Atid / রাকীব ও আতীদ", "Jibril and Mikail / জিবরীল ও মীকাঈল"], 0],
  ["Which of these is NOT one of the Ulul-Azm (greatest resolve) messengers?", "নিচের কোনজন উলুল আযম রাসূলদের অন্তর্ভুক্ত নন?", ["Yusuf / ইউসুফ (আ.)", "Nuh / নূহ (আ.)", "Ibrahim / ইবরাহীম (আ.)", "Musa / মূসা (আ.)"], 0],
  ["The Mu'tazilah held a deviant belief about the Quran. What was it?", "মু'তাযিলারা কুরআন সম্পর্কে কোন ভ্রান্ত আকীদা পোষণ করত?", ["That it is created (makhluq) / কুরআন মাখলুক (সৃষ্ট)", "That it is incomplete / কুরআন অসম্পূর্ণ", "That it was revealed all at once / একবারে সম্পূর্ণ নাযিল হয়েছে", "That it has no meaning / এর কোনো অর্থ নেই"], 0],
  ["Who wrote the famous creed 'Al-Aqidah at-Tahawiyyah'?", "প্রসিদ্ধ গ্রন্থ 'আল-আকীদা আত-তাহাবিয়্যা' কে লিখেছেন?", ["Imam Abu Ja'far at-Tahawi", "Imam Abu Hanifa", "Imam an-Nawawi", "Imam al-Ghazali"], 0],
  ["Which sign of the Hour is mentioned in the Hadith of Jibril?", "হাদীসে জিবরীলে কিয়ামতের কোন আলামত বর্ণিত হয়েছে?", ["Barefoot shepherds competing in tall buildings / খালি পায়ের রাখালরা উঁচু দালান নিয়ে প্রতিযোগিতা করবে", "The sun rising from the west / পশ্চিম দিক থেকে সূর্যোদয়", "The coming of Dajjal / দাজ্জালের আগমন", "The smoke (Dukhan) / ধোঁয়া (দুখান)"], 0],
  ["Which book was revealed to Prophet Dawud (AS)?", "দাউদ (আ.)-এর উপর কোন কিতাব নাযিল হয়েছিল?", ["Zabur / যাবূর", "Tawrat / তাওরাত", "Injil / ইঞ্জীল", "Suhuf / সহীফা"], 0],
  ["In Ahl as-Sunnah belief, a Muslim who commits a major sin (without making it halal) is:", "আহলুস সুন্নাহর আকীদা অনুযায়ী কবীরা গুনাহকারী মুসলিম (হালাল মনে না করলে):", ["A sinful believer, not a kafir / গুনাহগার মুমিন, কাফির নয়", "A kafir / কাফির", "Neither believer nor kafir / না মুমিন, না কাফির", "Forever in Hell / চিরস্থায়ী জাহান্নামী"], 0],

  // Fiqh (Hanafi)
  ["According to the Hanafi madhhab, how many fard acts are there in wudu?", "হানাফী মাযহাব অনুযায়ী অযুর ফরয কয়টি?", ["4 / ৪টি", "3 / ৩টি", "6 / ৬টি", "7 / ৭টি"], 0],
  ["According to Imam Abu Hanifa, the Witr prayer is:", "ইমাম আবু হানীফা (রহ.)-এর মতে বিতর নামায:", ["Wajib / ওয়াজিব", "Fard / ফরয", "Sunnah Mu'akkadah only / শুধু সুন্নাতে মুয়াক্কাদা", "Mustahab / মুস্তাহাব"], 0],
  ["Sajdah as-sahw (prostration of forgetfulness) is done when someone forgets:", "সিজদায়ে সাহু কখন দিতে হয়?", ["A wajib act of salah / নামাযের কোনো ওয়াজিব ভুলে ছুটে গেলে", "A fard act of salah / নামাযের কোনো ফরয ছুটে গেলে", "Any sunnah act / যেকোনো সুন্নাত ছুটে গেলে", "To make wudu / অযু করতে ভুলে গেলে"], 0],
  ["Which of these breaks tayammum but does NOT break wudu?", "কোনটি তায়াম্মুম ভঙ্গ করে, কিন্তু অযু ভঙ্গ করে না?", ["Becoming able to use water / পানি ব্যবহারের সামর্থ্য পাওয়া", "Sleeping lying down / শুয়ে ঘুমানো", "Bleeding that flows / রক্ত বের হয়ে গড়িয়ে পড়া", "Passing wind / বায়ু বের হওয়া"], 0],
  ["The nisab of gold for zakat is 20 mithqal, which is about:", "যাকাতের জন্য স্বর্ণের নিসাব ২০ মিসকাল, যা প্রায়:", ["7.5 tola (about 87.5 g) / সাড়ে ৭ তোলা", "52.5 tola / সাড়ে ৫২ তোলা", "5 tola / ৫ তোলা", "10 tola / ১০ তোলা"], 0],
  ["What is the rate of zakat on gold, silver and cash?", "স্বর্ণ, রূপা ও নগদ অর্থে যাকাতের হার কত?", ["2.5% (one fortieth) / আড়াই শতাংশ (চল্লিশ ভাগের এক ভাগ)", "5%", "10%", "20%"], 0],
  ["The Prophet ﷺ said 'Hajj is ...'. Which pillar completes this hadith?", "নবী ﷺ বলেছেন, 'হজ্জ হলো ...'। কোন রুকন দিয়ে হাদীসটি পূর্ণ হয়?", ["Arafah / আরাফা", "Tawaf / তাওয়াফ", "Sa'i / সাঈ", "Mina / মিনা"], 0],
  ["The kaffarah for deliberately breaking a Ramadan fast by intercourse, if one cannot free a slave, is:", "রমযানের রোযা ইচ্ছাকৃত সহবাসের মাধ্যমে ভাঙলে, গোলাম আযাদ করতে না পারলে কাফফারা কী?", ["Fasting 60 days in a row / একটানা ৬০ দিন রোযা", "Fasting 30 days / ৩০ দিন রোযা", "Fasting 1 day only / শুধু ১ দিন কাযা", "Feeding 10 poor people / ১০ জন মিসকীনকে খাওয়ানো"], 0],
  ["Which is NOT one of the four agreed sources of fiqh (al-adillah al-arba'ah)?", "ফিকহের চার মৌলিক দলীলের মধ্যে কোনটি নয়?", ["Al-Masalih al-Mursalah / মাসালিহে মুরসালা", "Qiyas / কিয়াস", "Ijma / ইজমা", "Sunnah / সুন্নাহ"], 0],
  ["Who wrote 'Al-Hidayah', the famous book of Hanafi fiqh?", "হানাফী ফিকহের প্রসিদ্ধ কিতাব 'আল-হিদায়া' কে লিখেছেন?", ["Burhanuddin al-Marghinani", "Imam Muhammad ash-Shaybani", "Imam as-Sarakhsi", "Ibn Abidin ash-Shami"], 0],
  ["Imam Abu Hanifa's two great students, called 'as-Sahibayn', are:", "ইমাম আবু হানীফা (রহ.)-এর যে দুই শাগরিদকে 'সাহিবাইন' বলা হয়:", ["Abu Yusuf and Muhammad ash-Shaybani", "Zufar and al-Hasan ibn Ziyad", "Malik and ash-Shafi'i", "Ahmad and Ishaq"], 0],
  ["In the Hanafi madhhab, Sadaqat al-Fitr is:", "হানাফী মাযহাবে সাদাকাতুল ফিতর:", ["Wajib / ওয়াজিব", "Fard / ফরয", "Sunnah / সুন্নাত", "Nafl / নফল"], 0],
  ["In the Hanafi madhhab, the travel distance that makes qasr (shortening salah) allowed is about:", "হানাফী মাযহাবে কতটুকু দূরত্বের সফরে কসর করা যায়?", ["48 miles (about 77 km) / ৪৮ মাইল (প্রায় ৭৭ কিমি)", "10 miles / ১০ মাইল", "24 miles / ২৪ মাইল", "100 miles / ১০০ মাইল"], 0],
  ["Praying nafl salah between the fard of Fajr and sunrise is, in the Hanafi madhhab:", "হানাফী মাযহাবে ফজরের ফরযের পর থেকে সূর্যোদয় পর্যন্ত নফল নামায পড়া:", ["Makruh / মাকরূহ", "Sunnah / সুন্নাত", "Mustahab / মুস্তাহাব", "Wajib / ওয়াজিব"], 0],

  // Hadith
  ["Which Companion narrated the hadith 'Actions are only by intentions'?", "'নিশ্চয়ই সকল আমল নিয়তের উপর নির্ভরশীল' হাদীসটি কোন সাহাবী বর্ণনা করেছেন?", ["Umar ibn al-Khattab / উমর ইবনুল খাত্তাব (রা.)", "Abu Hurairah / আবু হুরায়রা (রা.)", "Aishah / আয়েশা (রা.)", "Anas ibn Malik / আনাস ইবনে মালিক (রা.)"], 0],
  ["Which Companion narrated the most hadith?", "কোন সাহাবী সবচেয়ে বেশি হাদীস বর্ণনা করেছেন?", ["Abu Hurairah / আবু হুরায়রা (রা.)", "Abdullah ibn Umar / আব্দুল্লাহ ইবনে উমর (রা.)", "Ali ibn Abi Talib / আলী (রা.)", "Abu Bakr / আবু বকর (রা.)"], 0],
  ["Who compiled 'Al-Muwatta'?", "'আল-মুওয়াত্তা' কে সংকলন করেছেন?", ["Imam Malik", "Imam al-Bukhari", "Imam Muslim", "Imam Abu Dawud"], 0],
  ["Which book is NOT one of the Six Books (Kutub as-Sittah)?", "কোন কিতাবটি সিহাহ সিত্তার অন্তর্ভুক্ত নয়?", ["Musnad Ahmad / মুসনাদে আহমাদ", "Sunan at-Tirmidhi / সুনানে তিরমিযী", "Sunan an-Nasa'i / সুনানে নাসাঈ", "Sunan Abi Dawud / সুনানে আবু দাউদ"], 0],
  ["A hadith whose chain ends at a Companion (his own words or deeds) is called:", "যে হাদীসের সনদ সাহাবী পর্যন্ত গিয়ে শেষ হয় (সাহাবীর কথা বা কাজ), তাকে বলে:", ["Mawquf / মাওকূফ", "Marfu' / মারফূ", "Maqtu' / মাকতূ", "Mursal / মুরসাল"], 0],
  ["A hadith in which a Tabi'i narrates directly from the Prophet ﷺ, leaving out the Companion, is called:", "তাবেঈ সাহাবীর নাম বাদ দিয়ে সরাসরি নবী ﷺ থেকে বর্ণনা করলে সেই হাদীসকে বলে:", ["Mursal / মুরসাল", "Mawquf / মাওকূফ", "Mutawatir / মুতাওয়াতির", "Gharib / গরীব"], 0],
  ["A Hadith Qudsi is:", "হাদীসে কুদসী হলো:", ["Meaning from Allah, words from the Prophet ﷺ / অর্থ আল্লাহর, ভাষা নবী ﷺ-এর", "Part of the Quran / কুরআনের অংশ", "Words of a Companion / সাহাবীর কথা", "A weak hadith / দুর্বল হাদীস"], 0],
  ["A hadith narrated by so many people in every generation that they could not agree on a lie is called:", "প্রতিটি স্তরে এত বেশি বর্ণনাকারী যে তাদের মিথ্যার উপর একমত হওয়া অসম্ভব, এমন হাদীসকে বলে:", ["Mutawatir / মুতাওয়াতির", "Ahad / আহাদ", "Hasan / হাসান", "Mashhur / মাশহূর"], 0],
  ["Which dhikr is in the last hadith of Sahih al-Bukhari?", "সহীহ বুখারীর সর্বশেষ হাদীসে কোন যিকিরের কথা এসেছে?", ["SubhanAllahi wa bihamdihi, SubhanAllahil Azim", "La ilaha illallah", "Allahu Akbar", "Astaghfirullah"], 0],
  ["Complete the hadith: 'None of you truly believes until he loves for his brother ...'", "হাদীসটি পূর্ণ করুন: 'তোমাদের কেউ পূর্ণ মুমিন হবে না, যতক্ষণ না সে তার ভাইয়ের জন্য তা পছন্দ করে ...'", ["What he loves for himself / যা নিজের জন্য পছন্দ করে", "What his parents love / যা তার বাবা-মা পছন্দ করেন", "Paradise only / শুধু জান্নাত", "Wealth / সম্পদ"], 0],

  // Tafsir and Quranic sciences
  ["Who wrote Tafsir al-Jalalayn?", "তাফসীরে জালালাইন কারা লিখেছেন?", ["Jalaluddin al-Mahalli and Jalaluddin as-Suyuti", "Ibn Kathir and at-Tabari", "Al-Qurtubi and al-Baghawi", "Ar-Razi and az-Zamakhshari"], 0],
  ["Who wrote the tafsir 'Jami' al-Bayan'?", "'জামিউল বায়ান' তাফসীরটি কে লিখেছেন?", ["Ibn Jarir at-Tabari", "Ibn Kathir", "Al-Qurtubi", "As-Suyuti"], 0],
  ["Ayat al-Kursi is in Surah al-Baqarah, verse:", "আয়াতুল কুরসী সূরা বাকারার কত নম্বর আয়াত?", ["255", "256", "285", "152"], 0],
  ["Which surah does NOT begin with Bismillah?", "কোন সূরার শুরুতে বিসমিল্লাহ নেই?", ["At-Tawbah / আত-তাওবা", "Al-Anfal / আল-আনফাল", "Al-Fatihah / আল-ফাতিহা", "An-Naml / আন-নামল"], 0],
  ["The verse 'Today I have perfected your religion for you' was revealed:", "'আজ আমি তোমাদের জন্য তোমাদের দ্বীনকে পূর্ণ করে দিলাম' আয়াতটি কোথায় নাযিল হয়েছিল?", ["At Arafah, during the Farewell Hajj / বিদায় হজ্জে আরাফার দিনে", "In the Cave of Hira / হেরা গুহায়", "At Badr / বদরে", "On the night of Hijrah / হিজরতের রাতে"], 0],
  ["The longest verse in the Quran is:", "কুরআনের সবচেয়ে দীর্ঘ আয়াত কোনটি?", ["The verse of debt (al-Baqarah 282) / ঋণের আয়াত (বাকারা ২৮২)", "Ayat al-Kursi (al-Baqarah 255) / আয়াতুল কুরসী", "The last verse of al-Baqarah / বাকারার শেষ আয়াত", "The first verse of an-Nisa / নিসার প্রথম আয়াত"], 0],
  ["In Quranic sciences, 'naskh' means:", "উলূমুল কুরআনে 'নাসখ' অর্থ:", ["A ruling replaced by a later ruling / পরবর্তী বিধান দ্বারা পূর্বের বিধান রহিত হওয়া", "Writing the Quran / কুরআন লেখা", "Reasons of revelation / নাযিলের প্রেক্ষাপট", "Different recitations / বিভিন্ন কিরাআত"], 0],
  ["Which surah equals one third of the Quran, according to the hadith?", "হাদীস অনুযায়ী কোন সূরা কুরআনের এক-তৃতীয়াংশের সমান?", ["Al-Ikhlas / আল-ইখলাস", "Al-Fatihah / আল-ফাতিহা", "Yasin / ইয়াসীন", "Al-Mulk / আল-মুলক"], 0],
  // More Aqidah
  ["The name of Allah 'Al-Qayyum' means:", "আল্লাহর নাম 'আল-কাইয়ূম'-এর অর্থ:", ["The Self-Subsisting, who sustains all / চিরস্থায়ী, সবকিছুর ধারক", "The Most Forgiving / ক্ষমাশীল", "The Creator / সৃষ্টিকর্তা", "The Judge / বিচারক"], 0],
  ["The Prophet's ﷺ night journey from Makkah to Bayt al-Maqdis is called:", "মক্কা থেকে বাইতুল মাকদিস পর্যন্ত নবী ﷺ-এর রাত্রিকালীন সফরকে বলে:", ["Isra / ইসরা", "Mi'raj / মি'রাজ", "Hijrah / হিজরত", "Ghazwah / গাযওয়া"], 0],
  ["The belief that Muhammad ﷺ is the last prophet is called:", "মুহাম্মাদ ﷺ শেষ নবী, এই আকীদাকে বলে:", ["Khatm an-Nubuwwah / খতমে নবুওয়াত", "Ismah / ইসমত", "Shafa'ah / শাফাআত", "Wahy / ওহী"], 0],
  ["The bridge over Hell that people will cross on the Day of Judgment is:", "কিয়ামতের দিন জাহান্নামের উপর দিয়ে যে পুল পার হতে হবে:", ["As-Sirat / পুলসিরাত", "Al-Mizan / মীযান", "Al-A'raf / আ'রাফ", "Al-Barzakh / বারযাখ"], 0],
  ["The Prophet's ﷺ pond (Hawd) on the Day of Judgment is called:", "কিয়ামতের দিন নবী ﷺ-এর হাউযের নাম:", ["Al-Kawthar / কাওসার", "Salsabil / সালসাবীল", "Tasnim / তাসনীম", "Zamzam / যমযম"], 0],
  ["Which book on aqidah is attributed to Imam Abu Hanifa?", "আকীদা বিষয়ে কোন কিতাবটি ইমাম আবু হানীফা (রহ.)-এর দিকে সম্পৃক্ত?", ["Al-Fiqh al-Akbar / আল-ফিকহুল আকবার", "Kitab at-Tawhid / কিতাবুত তাওহীদ", "Al-Ibanah / আল-ইবানা", "Al-Aqidah al-Wasitiyyah / আল-আকীদা আল-ওয়াসিতিয়্যা"], 0],

  // More Fiqh (Hanafi)
  ["In the Hanafi madhhab, how many extra takbirs are said in the Eid salah (both rak'ahs together)?", "হানাফী মাযহাবে ঈদের নামাযে (দুই রাকাত মিলিয়ে) অতিরিক্ত তাকবীর কয়টি?", ["6 / ৬টি", "12 / ১২টি", "7 / ৭টি", "4 / ৪টি"], 0],
  ["In the Hanafi madhhab, speaking during salah by mistake:", "হানাফী মাযহাবে নামাযে ভুলবশত কথা বললে:", ["Breaks the salah / নামায ভেঙে যায়", "Is forgiven, no effect / মাফ, কোনো প্রভাব নেই", "Needs only sajdah sahw / শুধু সিজদায়ে সাহু লাগে", "Is makruh only / শুধু মাকরূহ"], 0],
  ["The nisab of silver for zakat is about:", "যাকাতের জন্য রূপার নিসাব প্রায়:", ["52.5 tola (about 612 g) / সাড়ে ৫২ তোলা", "7.5 tola / সাড়ে ৭ তোলা", "20 tola / ২০ তোলা", "100 tola / ১০০ তোলা"], 0],
  ["Zakat becomes due on wealth at the nisab after:", "নিসাব পরিমাণ সম্পদে যাকাত ফরয হয়:", ["One lunar year passes (hawl) / এক চান্দ্র বছর পূর্ণ হলে", "One month / এক মাস পর", "Ramadan begins / রমযান এলে", "Immediately / সঙ্গে সঙ্গে"], 0],
  ["In the Hanafi madhhab, the fard acts of ghusl are:", "হানাফী মাযহাবে গোসলের ফরয:", ["Rinsing the mouth, rinsing the nose, washing the whole body / কুলি, নাকে পানি, সারা শরীর ধোয়া", "Niyyah, wudu, washing the head / নিয়ত, অযু, মাথা ধোয়া", "Washing the body three times / তিনবার শরীর ধোয়া", "Wudu only / শুধু অযু"], 0],
  ["The waiting period (iddah) of a widow who is not pregnant is:", "গর্ভবতী নন এমন বিধবার ইদ্দত:", ["4 months and 10 days / ৪ মাস ১০ দিন", "3 months / ৩ মাস", "3 menstrual cycles / ৩ হায়েয", "1 year / ১ বছর"], 0],
  ["A husband's share of inheritance when his wife leaves no children is:", "স্ত্রী নিঃসন্তান অবস্থায় মারা গেলে স্বামীর অংশ:", ["One half / অর্ধেক", "One quarter / এক-চতুর্থাংশ", "One eighth / এক-অষ্টমাংশ", "One third / এক-তৃতীয়াংশ"], 0],
  ["According to Imam Abu Hanifa, Qurbani (udhiyah) for someone who owns the nisab is:", "ইমাম আবু হানীফা (রহ.)-এর মতে নিসাবের মালিকের উপর কুরবানী:", ["Wajib / ওয়াজিব", "Sunnah / সুন্নাত", "Mustahab / মুস্তাহাব", "Fard / ফরয"], 0],

  // More Hadith
  ["Who compiled 'Riyad as-Salihin'?", "'রিয়াদুস সালিহীন' কে সংকলন করেছেন?", ["Imam an-Nawawi", "Imam al-Bukhari", "Ibn Hajar al-Asqalani", "Imam at-Tirmidhi"], 0],
  ["A hadith with one narrator missing in the middle of its chain is called:", "সনদের মাঝখান থেকে একজন বর্ণনাকারী বাদ পড়লে সেই হাদীসকে বলে:", ["Munqati' / মুনকাতি", "Mu'dal / মু'দাল", "Mawquf / মাওকূফ", "Musnad / মুসনাদ"], 0],
  ["Complete the hadith: 'The best of you are those who learn the Quran and ...'", "হাদীসটি পূর্ণ করুন: 'তোমাদের মধ্যে সর্বোত্তম সে, যে কুরআন শেখে এবং ...'", ["Teach it / অন্যকে শেখায়", "Memorize it / মুখস্থ করে", "Recite it at night / রাতে তিলাওয়াত করে", "Write it / লেখে"], 0],
  ["About how many hadiths are in 'Al-Arba'in an-Nawawiyyah'?", "'আল-আরবাঈন আন-নাবাবিয়্যা'-তে প্রায় কয়টি হাদীস আছে?", ["42 / ৪২টি", "40 exactly / ঠিক ৪০টি", "100 / ১০০টি", "30 / ৩০টি"], 0],
  ["Which famous scholar is called 'Amir al-Mu'minin fil-Hadith' (leader of the believers in hadith)?", "কোন প্রসিদ্ধ আলেমকে 'আমীরুল মুমিনীন ফিল হাদীস' বলা হয়?", ["Imam al-Bukhari", "Imam Abu Hanifa", "Imam at-Tabari", "Imam al-Ghazali"], 0],

  // More Tafsir
  ["Which surah has 'Bismillahir-Rahmanir-Rahim' twice (once inside the surah)?", "কোন সূরায় 'বিসমিল্লাহির রাহমানির রাহীম' দুইবার আছে (একবার সূরার ভেতরে)?", ["An-Naml / আন-নামল", "Al-Baqarah / আল-বাকারা", "Al-Fatihah / আল-ফাতিহা", "Maryam / মারইয়াম"], 0],
  ["The Quran was revealed over about how many years?", "কুরআন প্রায় কত বছরে নাযিল হয়েছে?", ["23 years / ২৩ বছর", "10 years / ১০ বছর", "40 years / ৪০ বছর", "13 years / ১৩ বছর"], 0],
  ["Standard copies of the Quran were written and sent to the main cities in the caliphate of:", "কার খিলাফতকালে কুরআনের প্রমিত কপি লিখে প্রধান শহরগুলোতে পাঠানো হয়?", ["Uthman / উসমান (রা.)", "Abu Bakr / আবু বকর (রা.)", "Umar / উমর (রা.)", "Ali / আলী (রা.)"], 0],
  ["Surah al-Fatihah is also called:", "সূরা ফাতিহার আরেক নাম:", ["As-Sab' al-Mathani / আস-সাবউল মাসানী", "Qalb al-Quran / কালবুল কুরআন", "Arus al-Quran / আরূসুল কুরআন", "Al-Mumtahanah / আল-মুমতাহিনা"], 0],
  ["Who wrote the tafsir 'Ma'ariful Quran'?", "'মাআরিফুল কুরআন' তাফসীর কে লিখেছেন?", ["Mufti Muhammad Shafi' / মুফতী মুহাম্মাদ শফী (রহ.)", "Ibn Kathir / ইবনে কাসীর", "Maulana Ashraf Ali Thanwi / আশরাফ আলী থানভী", "Imam al-Qurtubi / ইমাম কুরতুবী"], 0],
];

const ARABIC = [
  // Sarf
  ["Which letters are used as the scale (mizan) in Sarf?", "সরফে মীযান (ওজন) হিসেবে কোন অক্ষরগুলো ব্যবহার হয়?", ["ف ع ل", "ك ت ب", "ن ص ر", "ض ر ب"], 0],
  ["'كَاتِبٌ' is what kind of word?", "'كَاتِبٌ' কোন ধরনের শব্দ?", ["Ism Fa'il / ইসমে ফায়েল", "Ism Maf'ul / ইসমে মাফউল", "Masdar / মাসদার", "Fi'l Madi / ফে'লে মাযী"], 0],
  ["'مَكْتُوبٌ' is what kind of word?", "'مَكْتُوبٌ' কোন ধরনের শব্দ?", ["Ism Maf'ul / ইসমে মাফউল", "Ism Fa'il / ইসমে ফায়েল", "Ism Zarf / ইসমে যরফ", "Ism Tafdil / ইসমে তাফযীল"], 0],
  ["'مَسْجِدٌ' (place of prostration) is what kind of word?", "'مَسْجِدٌ' (সিজদার স্থান) কোন ধরনের শব্দ?", ["Ism Zarf (noun of place) / ইসমে যরফ", "Ism Alah (tool) / ইসমে আলা", "Ism Fa'il / ইসমে ফায়েল", "Masdar / মাসদার"], 0],
  ["What is the masdar of 'أَكْرَمَ'?", "'أَكْرَمَ'-এর মাসদার কী?", ["إِكْرَامٌ", "تَكْرِيمٌ", "كَرَامَةٌ", "اِسْتِكْرَامٌ"], 0],
  ["'اِسْتَغْفَرَ' belongs to which bab?", "'اِسْتَغْفَرَ' কোন বাবের?", ["Istif'al / ইসতিফআল", "If'al / ইফআল", "Ifti'al / ইফতিআল", "Tafa''ul / তাফাউল"], 0],
  ["'تَعَلَّمَ' belongs to which bab?", "'تَعَلَّمَ' কোন বাবের?", ["Tafa''ul (تَفَعُّل) / তাফাউল", "Taf'il (تَفْعِيل) / তাফঈল", "Mufa'alah / মুফাআলা", "Infi'al / ইনফিআল"], 0],
  ["A verb whose first root letter is weak, like 'وَعَدَ', is called:", "যে ফে'লের প্রথম মূল অক্ষর হরফে ইল্লত, যেমন 'وَعَدَ', তাকে বলে:", ["Mithal / মিসাল", "Ajwaf / আজওয়াফ", "Naqis / নাকিস", "Mahmuz / মাহমূয"], 0],
  ["A verb whose middle root letter is weak, like 'قَالَ', is called:", "যে ফে'লের মাঝের মূল অক্ষর হরফে ইল্লত, যেমন 'قَالَ', তাকে বলে:", ["Ajwaf / আজওয়াফ", "Mithal / মিসাল", "Naqis / নাকিস", "Mudha'af / মুযাআফ"], 0],
  ["'دَعَا' is which type of verb?", "'دَعَا' কোন প্রকারের ফে'ল?", ["Naqis / নাকিস", "Ajwaf / আজওয়াফ", "Mithal / মিসাল", "Sahih Salim / সহীহ সালিম"], 0],
  ["'مَدَّ' (root م د د) is which type of verb?", "'مَدَّ' (মূল م د د) কোন প্রকারের ফে'ল?", ["Mudha'af / মুযাআফ", "Mahmuz / মাহমূয", "Naqis / নাকিস", "Ajwaf / আজওয়াফ"], 0],
  ["What is the amr (command) of 'كَتَبَ – يَكْتُبُ'?", "'كَتَبَ – يَكْتُبُ'-এর আমর (আদেশ) কী?", ["اُكْتُبْ", "اِكْتِبْ", "كَتِّبْ", "يَكْتُبْ"], 0],
  ["What is the mudari' of 'نَصَرَ'?", "'نَصَرَ'-এর মুযারে কী?", ["يَنْصُرُ", "يَنْصِرُ", "يَنْصَرُ", "يُنَاصِرُ"], 0],
  ["How many forms (sigha) are there in the conjugation of the past tense (madi)?", "ফে'লে মাযীর গরদানে কয়টি সীগা?", ["14 / ১৪টি", "12 / ১২টি", "9 / ৯টি", "6 / ৬টি"], 0],
  ["What is the dual (nominative) of 'كِتَابٌ'?", "'كِتَابٌ'-এর দ্বিবচন (রফা অবস্থায়) কী?", ["كِتَابَانِ", "كُتُبٌ", "كِتَابُونَ", "كِتَابَاتٌ"], 0],

  // Nahu
  ["The fa'il (doer of the verb) is always:", "ফায়েল সবসময়:", ["Marfu' / মারফূ", "Mansub / মানসূব", "Majrur / মাজরূর", "Majzum / মাজযূম"], 0],
  ["The maf'ul bihi (object) is:", "মাফউল বিহী হয়:", ["Mansub / মানসূব", "Marfu' / মারফূ", "Majrur / মাজরূর", "Mabni / মাবনী"], 0],
  ["A noun after a harf jarr is:", "হরফে জারের পরের ইসম হয়:", ["Majrur / মাজরূর", "Marfu' / মারফূ", "Mansub / মানসূব", "Majzum / মাজযূম"], 0],
  ["In 'اَلْحَمْدُ لِلّٰهِ', the word 'اَلْحَمْدُ' is:", "'اَلْحَمْدُ لِلّٰهِ'-এ 'اَلْحَمْدُ' শব্দটি:", ["Mubtada / মুবতাদা", "Khabar / খবর", "Fa'il / ফায়েল", "Maf'ul / মাফউল"], 0],
  ["'إِنَّ' and its sisters make their ism (subject):", "'إِنَّ' ও তার সহোদররা তাদের ইসমকে করে:", ["Mansub / মানসূব", "Marfu' / মারফূ", "Majrur / মাজরূর", "Majzum / মাজযূম"], 0],
  ["'كَانَ' and its sisters make their khabar:", "'كَانَ' ও তার সহোদররা তাদের খবরকে করে:", ["Mansub / মানসূব", "Marfu' / মারফূ", "Majrur / মাজরূর", "Unchanged / অপরিবর্তিত"], 0],
  ["Which of these is NOT a harf jarr?", "নিচের কোনটি হরফে জার নয়?", ["لَنْ", "مِنْ", "إِلَى", "فِي"], 0],
  ["'لَمْ' makes the mudari' verb:", "'لَمْ' ফে'লে মুযারেকে করে:", ["Majzum / মাজযূম", "Mansub / মানসূব", "Marfu' / মারফূ", "Majrur / মাজরূর"], 0],
  ["'لَنْ' makes the mudari' verb:", "'لَنْ' ফে'লে মুযারেকে করে:", ["Mansub / মানসূব", "Majzum / মাজযূম", "Marfu' / মারফূ", "Mabni / মাবনী"], 0],
  ["The mudaf ilayh is always:", "মুযাফ ইলাইহি সবসময়:", ["Majrur / মাজরূর", "Marfu' / মারফূ", "Mansub / মানসূব", "Like the mudaf / মুযাফের মতো"], 0],
  ["In 'جَاءَ زَيْدٌ رَاكِبًا', the word 'رَاكِبًا' is:", "'جَاءَ زَيْدٌ رَاكِبًا'-এ 'رَاكِبًا' শব্দটি:", ["Hal / হাল", "Tamyiz / তাময়ীয", "Maf'ul bihi / মাফউল বিহী", "Na't / না'ত"], 0],
  ["In 'اِشْتَرَيْتُ عِشْرِينَ كِتَابًا', the word 'كِتَابًا' is:", "'اِشْتَرَيْتُ عِشْرِينَ كِتَابًا'-এ 'كِتَابًا' শব্দটি:", ["Tamyiz / তাময়ীয", "Hal / হাল", "Maf'ul fihi / মাফউল ফীহ", "Mustathna / মুসতাসনা"], 0],
  ["A diptote (ghayr munsarif) without 'al' and not mudaf, in the jarr case, takes:", "গায়রে মুনসারিফ শব্দ (আলিফ-লাম ও ইযাফত ছাড়া) জার অবস্থায় পায়:", ["Fathah instead of kasrah / কাসরার বদলে ফাতহা", "Kasrah with tanwin / তানবীনসহ কাসরা", "Dammah / দাম্মা", "Sukun / সুকূন"], 0],
  ["The sound masculine plural (jam' mudhakkar salim) in the raf' case ends in:", "জমা মুযাক্কার সালিম রফা অবস্থায় শেষ হয়:", ["ـُونَ (waw)", "ـِينَ (ya)", "ـَانِ (alif)", "ـَاتٌ"], 0],
  ["The na't (adjective) follows its noun in:", "না'ত (সিফাত) তার মাউসূফের অনুসরণ করে:", ["I'rab, gender, number and definiteness / ই'রাব, লিঙ্গ, বচন ও নির্দিষ্টতায়", "Only i'rab / শুধু ই'রাবে", "Only gender / শুধু লিঙ্গে", "Nothing / কোনোটিতেই নয়"], 0],

  // Word meanings and rules
  ["'قَلَمٌ' means:", "'قَلَمٌ' অর্থ:", ["Pen / কলম", "Book / বই", "Door / দরজা", "House / ঘর"], 0],
  ["What is the plural of 'بَابٌ'?", "'بَابٌ'-এর বহুবচন কী?", ["أَبْوَابٌ", "بُيُوتٌ", "بَابَاتٌ", "بُوبٌ"], 0],
  ["What is the plural of 'مَسْجِدٌ'?", "'مَسْجِدٌ'-এর বহুবচন কী?", ["مَسَاجِدُ", "مَسْجِدَاتٌ", "سُجُودٌ", "مَسَاجِيدُ"], 0],
  ["'عِلْمٌ' means:", "'عِلْمٌ' অর্থ:", ["Knowledge / জ্ঞান", "World / দুনিয়া", "Flag / পতাকা", "Teacher / শিক্ষক"], 0],
  ["'صَبْرٌ' means:", "'صَبْرٌ' অর্থ:", ["Patience / ধৈর্য", "Thanks / কৃতজ্ঞতা", "Morning / সকাল", "Prayer / দোয়া"], 0],
  ["What is the opposite of 'كَبِيرٌ'?", "'كَبِيرٌ'-এর বিপরীত শব্দ কী?", ["صَغِيرٌ", "قَصِيرٌ", "قَلِيلٌ", "جَدِيدٌ"], 0],
  ["What is the feminine of 'مُسْلِمٌ'?", "'مُسْلِمٌ'-এর স্ত্রীলিঙ্গ কী?", ["مُسْلِمَةٌ", "مُسْلِمَاتٌ", "مُسْلِمُونَ", "سَلْمَى"], 0],
  ["In 'الشَّمْسُ', the lam of 'al' is not pronounced because 'ش' is:", "'الشَّمْسُ'-এ 'আল'-এর লাম উচ্চারিত হয় না, কারণ 'ش' হলো:", ["A sun letter (harf shamsi) / হরফে শামসী", "A moon letter (harf qamari) / হরফে কামারী", "A weak letter / হরফে ইল্লত", "A throat letter / হলকী হরফ"], 0],
  ["'يَوْمٌ' means:", "'يَوْمٌ' অর্থ:", ["Day / দিন", "Night / রাত", "Week / সপ্তাহ", "Sea / সমুদ্র"], 0],
  ["'رَحْمَةٌ' means:", "'رَحْمَةٌ' অর্থ:", ["Mercy / রহমত, দয়া", "Journey / সফর", "Comfort / আরাম", "Wind / বাতাস"], 0],
  // More Sarf
  ["What is the masdar of 'عَلَّمَ'?", "'عَلَّمَ'-এর মাসদার কী?", ["تَعْلِيمٌ", "تَعَلُّمٌ", "إِعْلَامٌ", "عِلْمٌ"], 0],
  ["What is the masdar of 'قَاتَلَ' on its bab's pattern (مُفَاعَلَة)?", "'قَاتَلَ'-এর বাবের ওজনে (مُفَاعَلَة) মাসদার কী?", ["مُقَاتَلَةٌ", "تَقْتِيلٌ", "اِقْتِتَالٌ", "قَتْلٌ"], 0],
  ["'اِنْكَسَرَ' belongs to which bab?", "'اِنْكَسَرَ' কোন বাবের?", ["Infi'al / ইনফিআল", "Ifti'al / ইফতিআল", "If'al / ইফআল", "Istif'al / ইসতিফআল"], 0],
  ["'اِجْتَمَعَ' belongs to which bab?", "'اِجْتَمَعَ' কোন বাবের?", ["Ifti'al / ইফতিআল", "Infi'al / ইনফিআল", "Tafa''ul / তাফাউল", "Taf'il / তাফঈল"], 0],
  ["What is the ism tafdil (comparative) from 'كَبِيرٌ'?", "'كَبِيرٌ' থেকে ইসমে তাফযীল কী?", ["أَكْبَرُ", "كِبَارٌ", "مُكَبَّرٌ", "كُبْرَى"], 0],
  ["'مِفْتَاحٌ' (key) is what kind of word?", "'مِفْتَاحٌ' (চাবি) কোন ধরনের শব্দ?", ["Ism Alah (tool) / ইসমে আলা", "Ism Zarf / ইসমে যরফ", "Ism Fa'il / ইসমে ফায়েল", "Masdar / মাসদার"], 0],
  ["What is the passive (majhul) past of 'نَصَرَ'?", "'نَصَرَ'-এর মাজহূল (কর্মবাচ্য) মাযী কী?", ["نُصِرَ", "يُنْصَرُ", "اُنْصُرْ", "نَاصَرَ"], 0],
  ["What is the passive (majhul) mudari' of 'يَكْتُبُ'?", "'يَكْتُبُ'-এর মাজহূল মুযারে কী?", ["يُكْتَبُ", "كُتِبَ", "يُكَتِّبُ", "يَكْتَتِبُ"], 0],
  ["What is the nahy (prohibition) of 'تَذْهَبُ'?", "'تَذْهَبُ'-এর নাহী (নিষেধ) কী?", ["لَا تَذْهَبْ", "لَمْ تَذْهَبْ", "لَنْ تَذْهَبَ", "مَا ذَهَبْتَ"], 0],
  ["What are the root letters of 'اِسْتَخْرَجَ'?", "'اِسْتَخْرَجَ'-এর মূল অক্ষর কী?", ["خ ر ج", "س ت خ", "س خ ر", "ت خ ر"], 0],
  ["What is the mudari' of 'ضَرَبَ'?", "'ضَرَبَ'-এর মুযারে কী?", ["يَضْرِبُ", "يَضْرُبُ", "يَضْرَبُ", "يُضَارِبُ"], 0],
  ["What is the mudari' of 'فَتَحَ'?", "'فَتَحَ'-এর মুযারে কী?", ["يَفْتَحُ", "يَفْتُحُ", "يَفْتِحُ", "يُفَتِّحُ"], 0],

  // More Nahu
  ["The khabar of a mubtada is:", "মুবতাদার খবর হয়:", ["Marfu' / মারফূ", "Mansub / মানসূব", "Majrur / মাজরূর", "Majzum / মাজযূম"], 0],
  ["In 'كَانَ الْجَوُّ جَمِيلًا', the word 'الْجَوُّ' is:", "'كَانَ الْجَوُّ جَمِيلًا'-এ 'الْجَوُّ' শব্দটি:", ["Ism of kana / কানার ইসম", "Khabar of kana / কানার খবর", "Fa'il / ফায়েল", "Maf'ul bihi / মাফউল বিহী"], 0],
  ["The particle 'هَلْ' is used for:", "'هَلْ' অব্যয়টি ব্যবহৃত হয়:", ["Asking a question / প্রশ্ন করতে", "Negation / না-বোধক অর্থে", "Command / আদেশে", "Swearing an oath / কসম করতে"], 0],
  ["One of the five nouns, 'أَبُوكَ', in the nasb case becomes:", "আসমায়ে খামসার 'أَبُوكَ' নসব অবস্থায় হয়:", ["أَبَاكَ", "أَبِيكَ", "أَبُوكَ", "أَبَكَ"], 0],
  ["The sound feminine plural (jam' mu'annath salim) in the nasb case takes:", "জমা মুআন্নাস সালিম নসব অবস্থায় পায়:", ["Kasrah / কাসরা", "Fathah / ফাতহা", "Alif / আলিফ", "Ya / ইয়া"], 0],
  ["In 'ضَرَبَ مُوسَى عِيسَى' (i'rab not visible, no other clue), who is the fa'il?", "'ضَرَبَ مُوسَى عِيسَى'-এ (ই'রাব দৃশ্যমান নয়, অন্য কোনো আলামত নেই) ফায়েল কে?", ["مُوسَى (the first noun) / প্রথম শব্দ", "عِيسَى (the second noun) / দ্বিতীয় শব্দ", "Either one / যেকোনোটি", "Neither / কোনোটিই নয়"], 0],
  ["In 'لَا رَيْبَ فِيهِ', the 'لَا' is:", "'لَا رَيْبَ فِيهِ'-এ 'لَا' হলো:", ["Lā that negates the whole kind (nafiya lil-jins) / লা নাফিয়া লিল জিনস", "Lā of prohibition (nahiya) / লা নাহিয়া", "Extra lā (za'idah) / অতিরিক্ত লা", "Lā like laysa / লাইসার মতো লা"], 0],
  ["A single proper-noun munada, like 'يَا زَيْدُ', is:", "একক নামবাচক মুনাদা, যেমন 'يَا زَيْدُ', হয়:", ["Mabni on dammah / দাম্মার উপর মাবনী", "Mansub / মানসূব", "Majrur / মাজরূর", "Mabni on fathah / ফাতহার উপর মাবনী"], 0],

  // More words
  ["'بَحْرٌ' means:", "'بَحْرٌ' অর্থ:", ["Sea / সমুদ্র", "River / নদী", "Rain / বৃষ্টি", "Land / স্থল"], 0],
  ["What is the plural of 'رَجُلٌ'?", "'رَجُلٌ'-এর বহুবচন কী?", ["رِجَالٌ", "رَجُلُونَ", "أَرْجُلٌ", "رَجُلَاتٌ"], 0],
  ["What is the opposite of 'قَرِيبٌ'?", "'قَرِيبٌ'-এর বিপরীত শব্দ কী?", ["بَعِيدٌ", "كَثِيرٌ", "صَغِيرٌ", "قَدِيمٌ"], 0],
  ["'شَجَرَةٌ' means:", "'شَجَرَةٌ' অর্থ:", ["Tree / গাছ", "Fruit / ফল", "Flower / ফুল", "Leaf / পাতা"], 0],
  ["What is the plural of 'قَلْبٌ'?", "'قَلْبٌ'-এর বহুবচন কী?", ["قُلُوبٌ", "أَقْلَابٌ", "قَلْبَاتٌ", "قِلَابٌ"], 0],
];

const ENGLISH = [
  // Grammar: tenses and verbs
  ["She ___ to school every day.", "শূন্যস্থান পূরণ করুন: She ___ to school every day.", ["goes", "go", "going", "gone"], 0],
  ["They ___ football when it started to rain.", "শূন্যস্থান পূরণ করুন: They ___ football when it started to rain.", ["were playing", "are playing", "have played", "play"], 0],
  ["I ___ my homework already.", "শূন্যস্থান পূরণ করুন: I ___ my homework already.", ["have finished", "finished have", "am finish", "finishing"], 0],
  ["By next year, he ___ here for ten years.", "শূন্যস্থান পূরণ করুন: By next year, he ___ here for ten years.", ["will have worked", "will work", "has worked", "worked"], 0],
  ["If I ___ you, I would study harder.", "শূন্যস্থান পূরণ করুন: If I ___ you, I would study harder.", ["were", "am", "be", "was being"], 0],
  ["If it rains tomorrow, we ___ at home.", "শূন্যস্থান পূরণ করুন: If it rains tomorrow, we ___ at home.", ["will stay", "would stayed", "stayed", "had stayed"], 0],
  ["If she had left earlier, she ___ the train.", "শূন্যস্থান পূরণ করুন: If she had left earlier, she ___ the train.", ["would have caught", "will catch", "would catch", "caught"], 0],
  ["What is the past participle of 'write'?", "'write'-এর past participle কী?", ["written", "wrote", "writed", "writing"], 0],
  ["What is the past tense of 'teach'?", "'teach'-এর past tense কী?", ["taught", "teached", "teaches", "tought"], 0],
  ["He has been living in Sylhet ___ 2015.", "শূন্যস্থান পূরণ করুন: He has been living in Sylhet ___ 2015.", ["since", "for", "from", "at"], 0],
  ["We have known each other ___ ten years.", "শূন্যস্থান পূরণ করুন: We have known each other ___ ten years.", ["for", "since", "during", "by"], 0],
  ["Which sentence is correct?", "কোন বাক্যটি সঠিক?", ["He doesn't like tea.", "He don't like tea.", "He not like tea.", "He doesn't likes tea."], 0],
  ["Which sentence is in the passive voice?", "কোন বাক্যটি passive voice-এ?", ["The letter was written by Ali.", "Ali wrote the letter.", "Ali is writing the letter.", "Ali writes letters."], 0],
  ["Change to passive: 'They are building a mosque.'", "Passive করুন: 'They are building a mosque.'", ["A mosque is being built by them.", "A mosque was built by them.", "A mosque has built by them.", "A mosque is built by them."], 0],
  ["Change to indirect speech: He said, \"I am tired.\"", "Indirect speech করুন: He said, \"I am tired.\"", ["He said that he was tired.", "He said that I am tired.", "He said that he is being tired.", "He told that I was tired."], 0],
  ["She asked me, \"Where do you live?\" In indirect speech:", "Indirect speech: She asked me, \"Where do you live?\"", ["She asked me where I lived.", "She asked me where did I live.", "She asked me where do you live.", "She asked where I live me."], 0],

  // Grammar: articles, prepositions, agreement
  ["___ honest man is respected by all.", "শূন্যস্থান পূরণ করুন: ___ honest man is respected by all.", ["An", "A", "The", "No article"], 0],
  ["He is ___ university student.", "শূন্যস্থান পূরণ করুন: He is ___ university student.", ["a", "an", "the", "no article"], 0],
  ["___ Quran is the holy book of Muslims.", "শূন্যস্থান পূরণ করুন: ___ Quran is the holy book of Muslims.", ["The", "A", "An", "No article"], 0],
  ["The book is ___ the table.", "শূন্যস্থান পূরণ করুন: The book is ___ the table.", ["on", "at", "in", "to"], 0],
  ["I will meet you ___ Friday.", "শূন্যস্থান পূরণ করুন: I will meet you ___ Friday.", ["on", "in", "at", "by"], 0],
  ["She was born ___ 2010.", "শূন্যস্থান পূরণ করুন: She was born ___ 2010.", ["in", "on", "at", "since"], 0],
  ["He is good ___ English.", "শূন্যস্থান পূরণ করুন: He is good ___ English.", ["at", "in", "on", "with"], 0],
  ["She is afraid ___ dogs.", "শূন্যস্থান পূরণ করুন: She is afraid ___ dogs.", ["of", "from", "with", "by"], 0],
  ["Neither the teacher nor the students ___ present.", "শূন্যস্থান পূরণ করুন: Neither the teacher nor the students ___ present.", ["were", "was", "is", "has"], 0],
  ["Each of the boys ___ a book.", "শূন্যস্থান পূরণ করুন: Each of the boys ___ a book.", ["has", "have", "are having", "were"], 0],
  ["The news ___ good.", "শূন্যস্থান পূরণ করুন: The news ___ good.", ["is", "are", "were", "have been"], 0],
  ["This is the man ___ helped me.", "শূন্যস্থান পূরণ করুন: This is the man ___ helped me.", ["who", "which", "whom", "whose"], 0],
  ["That is the boy ___ father is a doctor.", "শূন্যস্থান পূরণ করুন: That is the boy ___ father is a doctor.", ["whose", "who", "whom", "which"], 0],
  ["He is ___ than his brother.", "শূন্যস্থান পূরণ করুন: He is ___ than his brother.", ["taller", "tallest", "more tall", "tall"], 0],
  ["This is the ___ book I have ever read.", "শূন্যস্থান পূরণ করুন: This is the ___ book I have ever read.", ["best", "better", "good", "most good"], 0],
  ["She speaks English very ___.", "শূন্যস্থান পূরণ করুন: She speaks English very ___.", ["well", "good", "best", "nice"], 0],
  ["You ___ respect your parents. (it is a duty)", "শূন্যস্থান পূরণ করুন: You ___ respect your parents. (এটি কর্তব্য)", ["must", "might", "may", "could"], 0],
  ["He is used to ___ early.", "শূন্যস্থান পূরণ করুন: He is used to ___ early.", ["getting up", "get up", "got up", "gets up"], 0],
  ["I look forward to ___ you.", "শূন্যস্থান পূরণ করুন: I look forward to ___ you.", ["meeting", "meet", "met", "be meet"], 0],
  ["You are coming, ___?", "Tag question: You are coming, ___?", ["aren't you", "are you", "don't you", "isn't it"], 0],
  ["He can swim, ___?", "Tag question: He can swim, ___?", ["can't he", "can he", "doesn't he", "isn't he"], 0],

  // Parts of speech and sentence
  ["In 'She runs quickly', the word 'quickly' is a/an:", "'She runs quickly'-এ 'quickly' শব্দটি:", ["Adverb", "Adjective", "Noun", "Verb"], 0],
  ["In 'Honesty is the best policy', 'Honesty' is a/an:", "'Honesty is the best policy'-এ 'Honesty' শব্দটি:", ["Abstract noun", "Proper noun", "Collective noun", "Adjective"], 0],
  ["Which word is a collective noun?", "কোনটি collective noun?", ["Team", "Ali", "Happiness", "Book"], 0],
  ["Which is a conjunction?", "কোনটি conjunction?", ["Because", "Quickly", "Beautiful", "Under"], 0],
  ["'Alas! He is dead.' The word 'Alas' is a/an:", "'Alas! He is dead.'-এ 'Alas' শব্দটি:", ["Interjection", "Preposition", "Pronoun", "Adverb"], 0],
  ["A sentence with one main clause and one or more subordinate clauses is:", "একটি প্রধান খণ্ডবাক্য ও এক বা একাধিক অধীন খণ্ডবাক্য থাকলে সেটি:", ["Complex sentence", "Simple sentence", "Compound sentence", "Fragment"], 0],
  ["Which sentence is correctly punctuated?", "কোন বাক্যে যতিচিহ্ন সঠিক?", ["Where are you going?", "Where are you going.", "where are you going?", "Where, are you going?"], 0],

  // Vocabulary
  ["What is the synonym of 'happy'?", "'happy'-এর সমার্থক শব্দ কী?", ["Glad", "Sad", "Angry", "Tired"], 0],
  ["What is the synonym of 'begin'?", "'begin'-এর সমার্থক শব্দ কী?", ["Start", "Finish", "Stop", "Leave"], 0],
  ["What is the antonym of 'ancient'?", "'ancient'-এর বিপরীত শব্দ কী?", ["Modern", "Old", "Historic", "Aged"], 0],
  ["What is the antonym of 'generous'?", "'generous'-এর বিপরীত শব্দ কী?", ["Mean", "Kind", "Liberal", "Gentle"], 0],
  ["What is the antonym of 'humble'?", "'humble'-এর বিপরীত শব্দ কী?", ["Proud", "Modest", "Simple", "Polite"], 0],
  ["What does 'diligent' mean?", "'diligent' অর্থ কী?", ["Hard-working / পরিশ্রমী", "Lazy / অলস", "Rich / ধনী", "Clever / চালাক"], 0],
  ["What does 'obedient' mean?", "'obedient' অর্থ কী?", ["Willing to obey / বাধ্য", "Rude / অভদ্র", "Brave / সাহসী", "Weak / দুর্বল"], 0],
  ["What does 'patience' mean?", "'patience' অর্থ কী?", ["Sabr, staying calm / ধৈর্য", "Anger / রাগ", "Speed / গতি", "Pride / অহংকার"], 0],
  ["Which word is spelled correctly?", "কোন বানানটি সঠিক?", ["Necessary", "Neccessary", "Necessery", "Nesessary"], 0],
  ["Which word is spelled correctly?", "কোন বানানটি সঠিক? (২)", ["Knowledge", "Knowlege", "Nowledge", "Knoledge"], 0],
  ["What is the plural of 'child'?", "'child'-এর বহুবচন কী?", ["Children", "Childs", "Childrens", "Childes"], 0],
  ["What is the plural of 'knife'?", "'knife'-এর বহুবচন কী?", ["Knives", "Knifes", "Knive", "Knifs"], 0],
  ["One word for 'a person who teaches':", "'যিনি শিক্ষা দেন' এর এক কথায় ইংরেজি:", ["Teacher", "Student", "Reader", "Writer"], 0],
  ["One word for 'a place where books are kept for reading':", "'যেখানে পড়ার জন্য বই রাখা হয়' এর এক কথায়:", ["Library", "Bookshop", "Laboratory", "Museum"], 0],
  ["One word for 'one who knows many languages':", "'যিনি অনেক ভাষা জানেন' এর এক কথায়:", ["Polyglot", "Linguist only", "Translator", "Bilingual"], 0],

  // Idioms and usage
  ["'A piece of cake' means:", "'A piece of cake' অর্থ:", ["Something very easy / খুব সহজ কাজ", "A dessert / মিষ্টান্ন", "A small share / ছোট অংশ", "A birthday / জন্মদিন"], 0],
  ["'Break the ice' means:", "'Break the ice' অর্থ:", ["To start a friendly conversation / আলাপ শুরু করা", "To break something / কিছু ভাঙা", "To feel cold / ঠান্ডা লাগা", "To get angry / রাগ করা"], 0],
  ["'Once in a blue moon' means:", "'Once in a blue moon' অর্থ:", ["Very rarely / খুব কদাচিৎ", "Every night / প্রতি রাতে", "At full moon / পূর্ণিমায়", "Very often / প্রায়ই"], 0],
  ["'Hit the books' means:", "'Hit the books' অর্থ:", ["To study hard / মন দিয়ে পড়া", "To throw books / বই ছোড়া", "To sell books / বই বিক্রি", "To close books / বই বন্ধ করা"], 0],
  ["Choose the polite request:", "ভদ্র অনুরোধটি বেছে নিন:", ["Could you please open the window?", "Open the window.", "You open window now.", "Window open, please you."], 0],
];

// Lesson quizzes for the Ilm course videos, in Bangla only. Every right answer
// is copied word for word from the lesson notes. Each question:
// [question, [right answer, wrong, wrong, wrong]]; options are shuffled when
// the quiz is created.

// Lessons 1 and 2, from the lesson notes "নববির ৪০ হাদিসের গুরুত্ব".
const ILM_LESSON_1 = [
  ["নববীর চল্লিশ হাদিস গ্রন্থটি কে সংকলন করেছেন?", ["ইমাম আবু যাকারিয়া ইয়াহইয়া ইবনু শারাফ আন-নববী (রহ.)", "ইমাম আবু যাকারিয়া ইয়াহইয়া ইবনু শারাফ আল-হাম্বলি (রহ.)", "হাফেজ ইবনু রজব আল-হাম্বলি (রহ.)", "ইবনু দাকীকুল ঈদ (রহ.)"]],
  ["ইমাম নববী (রহ.) কত হিজরিতে ইন্তেকাল করেন?", ["৬৭৬ হিজরিতে", "৬৬৭ হিজরিতে", "৭৬৬ হিজরিতে", "৬৩১ হিজরিতে"]],
  ["গ্রন্থটির নামে চল্লিশ থাকলেও এতে প্রকৃতপক্ষে কতটি হাদিস রয়েছে?", ["৪২টি", "৪০টি", "৪১টি", "৪৩টি"]],
  ["গ্রন্থটিতে হাদিস ৪২টি হলেও একে চল্লিশ বলা হয় কেন?", ["আরবরা সংখ্যার ভগ্নাংশ বা সামান্য অতিরিক্ত অংশকে বাদ দিয়ে সংখ্যা প্রকাশ করে থাকে", "আরবরা সংখ্যার ভগ্নাংশকে পূর্ণ সংখ্যায় বাড়িয়ে প্রকাশ করে থাকে", "অতিরিক্ত দুটি হাদিস মূল গ্রন্থের অংশ নয়, পরে যুক্ত হয়েছে", "চল্লিশটি মূল হাদিস, আর দুটি ব্যাখ্যামূলক হাদিস হিসেবে গণ্য"]],
  ["গ্রন্থের নাম কী?", ["الأربعون في مباني الإسلام وقواعد الأحكام", "الأربعون في أصول الدين وقواعد الإيمان", "الأربعون في مباني الإيمان وأصول الأحكام", "الأربعون في فضائل الأعمال وقواعد الأخلاق"]],
  ["নিচের কোনটি গ্রন্থটি রচনায় ইমাম নববী (রহ.)-এর একটি উদ্দেশ্য ছিল?", ["রাসূলুল্লাহ ﷺ-এর হাদিস মানুষের কাছে পৌঁছে দেওয়া", "শুধু সহিহ বুখারির হাদিসগুলো একত্র করা", "পূর্ববর্তী আলেমদের চল্লিশ হাদিসের ভুল সংশোধন করা", "ফিকহের অধ্যায় অনুযায়ী হাদিস সাজানো"]],
  ["জাওয়ামিউল কালিম (جوامع الكلم) কী?", ["অল্প কথায় অনেক অর্থ প্রকাশ করাই হলো জাওয়ামিউল কালিম", "অনেক কথায় অল্প অর্থ প্রকাশ করাই হলো জাওয়ামিউল কালিম", "বিভিন্ন হাদিস একত্র করে সংকলন করাই হলো জাওয়ামিউল কালিম", "এক বিষয়ের সব হাদিস এক অধ্যায়ে আনাই হলো জাওয়ামিউল কালিম"]],
  ["«لا ضرر ولا ضرار» কোন মূলনীতি?", ["ক্ষতি দূরীকরণের মূলনীতি", "নিয়তের মূলনীতি", "সন্দেহযুক্ত বিষয় পরিহারের মূলনীতি", "নসিহতের মূলনীতি"]],
  ["«الدين النصيحة»-এর অর্থ কী?", ["দ্বীন হলো কল্যাণকামিতা ও আন্তরিক উপদেশ", "দ্বীন হলো আনুগত্য ও আন্তরিক ইবাদত", "দ্বীন হলো সৎকাজের আদেশ ও অসৎকাজে নিষেধ", "দ্বীন হলো উত্তম চরিত্র ও শিষ্টাচার"]],
  ["জামিউল উলূম ওয়াল হিকাম ব্যাখ্যাগ্রন্থটি কার?", ["হাফেজ ইবনু রজব আল-হাম্বলি (রহ.)", "ইবনু দাকীকুল ঈদ (রহ.)", "শায়খ সালিহ আলুশ শায়খ", "শায়খ মুহাম্মদ ইবনু সালিহ আল-উসাইমীন (রহ.)"]],
  ["«لِيُبَلِّغِ الشَّاهِدُ مِنْكُمُ الْغَائِبَ»-এর অর্থ কী?", ["তোমাদের মধ্যে যারা উপস্থিত রয়েছে, তারা যেন অনুপস্থিতদের কাছে (আমার বাণী) পৌঁছে দেয়", "তোমাদের মধ্যে যারা অনুপস্থিত রয়েছে, তারা যেন উপস্থিতদের কাছ থেকে (আমার বাণী) জেনে নেয়", "তোমাদের মধ্যে যারা উপস্থিত রয়েছে, তারা যেন (আমার বাণী) মুখস্থ করে রাখে", "তোমাদের মধ্যে যারা জ্ঞানী, তারা যেন অজ্ঞদের কাছে (আমার বাণী) পৌঁছে দেয়"]],
  ["«نَضَّرَ اللَّهُ امْرَأً سَمِعَ مَقَالَتِي فَوَعَاهَا فَأَدَّاهَا كَمَا سَمِعَهَا»-এর অর্থ কী?", ["আল্লাহ সেই ব্যক্তিকে সজীব ও উজ্জ্বল রাখুন, যে আমার কথা শুনেছে, তা সংরক্ষণ করেছে এবং যেভাবে শুনেছে সেভাবে অন্যের কাছে পৌঁছে দিয়েছে", "আল্লাহ সেই ব্যক্তিকে সজীব ও উজ্জ্বল রাখুন, যে আমার কথা শুনেছে এবং নিজের ভাষায় অন্যের কাছে বর্ণনা করেছে", "আল্লাহ সেই ব্যক্তিকে সজীব ও উজ্জ্বল রাখুন, যে আমার কথা শুনেছে এবং তা লিখে সংরক্ষণ করেছে", "আল্লাহ সেই ব্যক্তিকে সজীব ও উজ্জ্বল রাখুন, যে আমার কথা শুনেছে এবং সে অনুযায়ী আমল করেছে"]],
  ["জাওয়ামিউল কালিমের উদাহরণ হিসেবে পাঠে কোন হাদিসটি উল্লেখ করা হয়েছে?", ["«إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ»", "«الدين النصيحة»", "«لا ضرر ولا ضرار»", "«فمن اتقى الشبهات فقد استبرأ لدينه وعرضه»"]],
  ["«إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ»-এর অর্থ কী?", ["নিশ্চয়ই সকল কাজ নিয়তের ওপর নির্ভরশীল", "নিশ্চয়ই সকল কাজ ফলাফলের ওপর নির্ভরশীল", "নিশ্চয়ই সকল কাজ ইখলাসের ওপর নির্ভরশীল", "নিশ্চয়ই সকল কাজ শেষ অবস্থার ওপর নির্ভরশীল"]],
  ["জিবরাইল (আ.)-এর বিখ্যাত হাদিসে কোন বিষয়গুলো আলোচনা করা হয়েছে?", ["ইসলাম, ঈমান ও ইহসানের মৌলিক বিষয়গুলো", "ইসলাম, ঈমান ও তাকওয়ার মৌলিক বিষয়গুলো", "ঈমান, ইখলাস ও ইহসানের মৌলিক বিষয়গুলো", "ইসলাম, ইলম ও আমলের মৌলিক বিষয়গুলো"]],
  ["«فمن اتقى الشبهات فقد استبرأ لدينه وعرضه»-এর অর্থ কী?", ["যে ব্যক্তি সন্দেহযুক্ত বিষয় থেকে বেঁচে থাকে, সে নিজের দ্বীন ও সম্মানকে নিরাপদ রাখে", "যে ব্যক্তি সন্দেহযুক্ত বিষয় থেকে বেঁচে থাকে, সে নিজের দ্বীন ও সম্পদকে নিরাপদ রাখে", "যে ব্যক্তি সন্দেহযুক্ত বিষয় থেকে বেঁচে থাকে, সে নিজের ঈমান ও আমলকে নিরাপদ রাখে", "যে ব্যক্তি সন্দেহযুক্ত বিষয় থেকে বেঁচে থাকে, সে নিজের সম্মান ও বংশকে নিরাপদ রাখে"]],
  ["নিচের কোনটি এই গ্রন্থে আলোচিত বিষয়গুলোর অন্তর্ভুক্ত?", ["আত্মশুদ্ধি ও আল্লাহর পর্যবেক্ষণের অনুভূতি", "তাফসির ও কুরআনের শানে নুযুল", "সিরাত ও ইসলামের যুদ্ধের ইতিহাস", "উসুলুল ফিকহের পরিভাষা"]],
  ["এই গ্রন্থের হাদিসগুলো কেমন?", ["সংক্ষিপ্ত অথচ অর্থের দিক থেকে অত্যন্ত সমৃদ্ধ", "দীর্ঘ অথচ অর্থের দিক থেকে অত্যন্ত সহজ", "সংক্ষিপ্ত এবং শুধু ফিকহের মাসআলায় সীমাবদ্ধ", "বিস্তারিত এবং শুধু আলেমদের জন্য উপযোগী"]],
  ["গ্রন্থটি রচনায় ইমাম নববী (রহ.)-এর আরেকটি উদ্দেশ্য কী ছিল?", ["পূর্ববর্তী হাদিসবিশারদ আলেমদের অনুসরণ করা, যাঁরা চল্লিশ হাদিস সংকলন করেছেন", "পূর্ববর্তী আলেমদের চল্লিশ হাদিস থেকে দুর্বল হাদিসগুলো বাদ দেওয়া", "শাফেয়ি মাজহাবের দলিলগুলো একত্র করা", "রিয়াদুস সালিহীনের সংক্ষিপ্ত রূপ তৈরি করা"]],
  ["নববীর চল্লিশ হাদিস অধ্যয়নের মাধ্যমে একজন শিক্ষার্থী কী করতে পারবে?", ["ইলম ও আমলের মধ্যে সমন্বয় সাধন করতে পারবে", "সব ফিকহি মাসআলার চূড়ান্ত সমাধান দিতে পারবে", "সকল মাজহাবের মতভেদ সমাধান করতে পারবে", "হাদিসের সনদ যাচাই করা শিখবে"]],
];

const ILM_LESSON_2 = [
  ["হাফেজ ইমাম নববী (রহ.) কোন মাজহাবের আলেম?", ["শাফেয়ি মাজহাবের", "হানাফি মাজহাবের", "মালেকি মাজহাবের", "হাম্বলি মাজহাবের"]],
  ["হাফেজ ইমাম নববী (রহ.)-এর জীবনী কার আলোচনা থেকে নেওয়া হয়েছে?", ["শায়খ মুহাম্মদ ইবনু সালিহ আল-উসাইমীন (রহ.)", "হাফেজ ইবনু রজব আল-হাম্বলি (রহ.)", "ইবনু দাকীকুল ঈদ (রহ.)", "শায়খ সালিহ আলুশ শায়খ"]],
  ["ভাষাবিজ্ঞানের ক্ষেত্রে ইমাম নববী (রহ.) কোন গ্রন্থ রচনা করেছেন?", ["তাহযীবুল আসমা ওয়াল লুগাত", "রিয়াদুস সালিহীন", "আল-আযকার", "আল-মাজমূ"]],
  ["এমন কোনো মসজিদ খুঁজে পাওয়া কঠিন, যেখানে কোন গ্রন্থটি পাঠ করা হয় না?", ["রিয়াদুস সালিহীন", "আল-আযকার", "তাহযীবুল আসমা ওয়াল লুগাত", "নববীর চল্লিশ হাদিস"]],
  ["মানুষের কাছে কোনো গ্রন্থের গ্রহণযোগ্যতা কীসের অন্যতম প্রমাণ?", ["লেখকের ইখলাসের", "লেখকের ইলমের গভীরতার", "লেখকের মাজহাবের প্রসিদ্ধির", "গ্রন্থের সংক্ষিপ্ততার"]],
  ["মুজতাহিদ ভুল করলে এবং সঠিক হলে কী পান?", ["ভুল করলে তিনি একটি সওয়াব পান, আর সঠিক হলে দুটি সওয়াব পান", "ভুল করলে তিনি কোনো সওয়াব পান না, আর সঠিক হলে একটি সওয়াব পান", "ভুল করলে ও সঠিক হলে তিনি একটি করে সওয়াব পান", "ভুল করলে তাঁর গুনাহ হয়, আর সঠিক হলে দশটি সওয়াব পান"]],
  ["আল্লাহর নাম ও গুণাবলির কিছু বিষয়ে ইমাম নববী (রহ.) কী করতেন?", ["তাওয়ীল করতেন, তবে সেগুলো অস্বীকার করতেন না", "তাওয়ীল করতেন এবং সেগুলো অস্বীকারও করতেন", "তাওয়ীল না করে সেগুলো অস্বীকার করতেন", "তাওয়ীল বা অস্বীকার কোনোটিই করতেন না"]],
  ["তাওয়ীলকারীরা (استوى على العرش)-এর অর্থ কী বলেন?", ["তিনি আরশের উপর কর্তৃত্ব প্রতিষ্ঠা করেছেন (استولى على العرش)", "তিনি আরশের উপর উঠেছেন (علا على العرش)", "তিনি আরশের উপর স্থির হয়েছেন (استقر على العرش)", "তিনি আরশের উপর আসন গ্রহণ করেছেন (جلس على العرش)"]],
  ["ইমাম নববী (রহ.)-এর ব্যাপারে আল্লাহর কোন বাণী সত্য হবে বলে আশা করা হয়েছে?", ["إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ", "إِنَّ مَعَ الْعُسْرِ يُسْرًا", "وَقُل رَّبِّ زِدْنِي عِلْمًا", "إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ"]],
  ["উমদাতুল আহকাম গ্রন্থটি সম্পর্কে কী বলা হয়েছে?", ["হাদিসের নির্বাচিত সংকলন হলেও তা মূলত একটি বিষয়ের অন্তর্ভুক্ত ফিকহের অধ্যায়সমূহ", "বিভিন্ন ও বৈচিত্র্যময় বিষয় ও অধ্যায়ের হাদিস নিয়ে সংকলিত", "এটি ইমাম নববী (রহ.)-এর রচিত একটি ফিকহ গ্রন্থ", "এটি জামিউল উলূম ওয়াল হিকামের সংক্ষিপ্ত রূপ"]],
  ["ইমাম নববী (রহ.) সম্পর্কে কী বলা হয়েছে?", ["তিনি (রহ.) একজন মুজতাহিদ ছিলেন", "তিনি (রহ.) একজন মুকাল্লিদ ছিলেন, ইজতিহাদ করতেন না", "তিনি (রহ.) শুধু একজন মুহাদ্দিস ছিলেন, ফকিহ ছিলেন না", "তিনি (রহ.) শুধু একজন ভাষাবিদ ছিলেন"]],
  ["তাওয়ীলকারীরা কি মূল শব্দ ইস্তিওয়া অস্বীকার করেন?", ["তারা মূল শব্দ ইস্তিওয়া অস্বীকার করেন না", "তারা মূল শব্দ ইস্তিওয়া সম্পূর্ণ অস্বীকার করেন", "তারা ইস্তিওয়াকে অস্বীকার করে মিথ্যা প্রতিপন্ন করেন", "তারা এ বিষয়ে কখনো আলোচনা করেননি"]],
  ["কারও তাওয়ীল যদি আরবি ভাষায় গ্রহণযোগ্য ব্যাখ্যার সুযোগ রাখে, তবে তার বিধান কী?", ["সে কাফির হবে না", "সে কাফির হবে", "সে ফাসিক হবে, তবে কাফির হবে না বলা যাবে না", "তার তাওয়ীল কুফরের কারণ হবে"]],
  ["ইমাম নববী (রহ.)-এর ব্যাপারে আমরা কী সাক্ষ্য দিই?", ["তিনি একজন সৎ ও নেককার ব্যক্তি ছিলেন এবং তিনি একজন মুজতাহিদ ছিলেন", "তিনি একজন সৎ ও নেককার ব্যক্তি ছিলেন, তবে মুজতাহিদ ছিলেন না", "তিনি একজন মুজতাহিদ ছিলেন, যিনি কখনো ভুল করেননি", "তিনি একজন মুকাল্লিদ আলেম ছিলেন"]],
  ["ইমাম নববী (রহ.)-এর পক্ষ থেকে তাওয়ীলের ক্ষেত্রে যে ভুল হয়েছে, সে সম্পর্কে কী বলা হয়েছে?", ["এ ধরনের ভুল তাঁর অসংখ্য মর্যাদা, গুণাবলি ও উপকারিতার তুলনায় নগণ্য", "এ ধরনের ভুল তাঁর সব গুণাবলিকে ঢেকে দেয়", "এ ধরনের ভুল গ্রহণযোগ্য ইজতিহাদের বাইরে অন্য কারণে হয়েছে", "এ ধরনের ভুলের কারণে তিনি কোনো সওয়াব পাবেন না"]],
  ["ইমাম নববী (রহ.)-এর সর্বোত্তম গ্রন্থগুলোর অন্যতম কোনটি?", ["নববীর চল্লিশ হাদিস", "উমদাতুল আহকাম", "জামিউল উলূম ওয়াল হিকাম", "কিতাবুল ইলম"]],
  ["এই চল্লিশটি হাদিস সম্পর্কে একজন তালিবুল ইলমের কী করা উচিত?", ["মুখস্থ করা", "শুধু অর্থ জেনে রাখা", "শুধু ব্যাখ্যাগ্রন্থ পড়া", "শুধু আলেমদের কাছে শোনা"]],
  ["আল্লাহর নাম ও গুণাবলির তাওয়ীল সংক্রান্ত আলোচনাটি শায়খের কোন গ্রন্থ থেকে সংক্ষেপ করে নেওয়া হয়েছে?", ["মাজমূউ ফাতাওয়া ওয়া রাসায়িল", "কিতাবুল ইলম", "শরহু রিয়াদিস সালিহীন", "আল-কাওলুল মুফিদ"]],
  ["ইমাম নববী (রহ.) কোন শাস্ত্রে গ্রন্থ রচনা করেছেন?", ["হাদিস ও হাদিসের বিভিন্ন শাস্ত্রে", "শুধু ফিকহ ও উসুলুল ফিকহে", "শুধু তাফসির ও কুরআনের বিভিন্ন শাস্ত্রে", "শুধু আকিদা ও কালামশাস্ত্রে"]],
  ["শাফেয়ি আলেমদের মধ্যে ইমাম নববী (রহ.) কোন কাজের প্রতি অত্যন্ত আগ্রহী ছিলেন?", ["রচনাকর্মের প্রতি", "শিক্ষকতার প্রতি", "ফতোয়া প্রদানের প্রতি", "বিতর্কের প্রতি"]],
];

// Lesson 3: Hadith 1, «إنما الأعمال بالنيات», from the lesson notes "প্রথম হাদিস".
const ILM_LESSON_3 = [
  ["«إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» হাদিসটি কে বর্ণনা করেছেন?", ["আমিরুল মুমিনীন আবু হাফস উমর ইবনুল খাত্তাব (রা.)", "আমিরুল মুমিনীন আবু বকর সিদ্দীক (রা.)", "আমিরুল মুমিনীন উসমান ইবনু আফফান (রা.)", "আমিরুল মুমিনীন আলী ইবনু আবি তালিব (রা.)"]],
  ["উমর (রা.)-কে পরবর্তী খলিফা হিসেবে কে মনোনীত করেছিলেন?", ["আবু বকর সিদ্দীক (রা.)", "সাহাবিদের সাকিফায় অনুষ্ঠিত বাইআত", "রাসূলুল্লাহ ﷺ নিজে", "মুসলমানদের সাধারণ পরামর্শসভা"]],
  ["سَمِعْتُ (আমি শুনেছি) শব্দের মাধ্যমে কী বোঝা যায়?", ["রাসূলুল্লাহ ﷺ-এর বাণীটি উমর (রা.) সরাসরি তাঁর কাছ থেকে শুনেছেন, কোনো মধ্যস্থতাকারী ছাড়াই", "উমর (রা.) বাণীটি অন্য একজন সাহাবির মাধ্যমে শুনেছেন", "উমর (রা.)-এর সঙ্গে আরও অনেক সাহাবি একসঙ্গে বাণীটি শুনেছেন", "বাণীটি উমর (রা.)-এর নিজের বক্তব্য, রাসূলুল্লাহ ﷺ-এর নয়"]],
  ["সাহাবিদের মধ্যে কে এই হাদিসটি রাসূলুল্লাহ ﷺ থেকে বর্ণনা করেছেন?", ["কেবল উমর (রা.)-ই", "উমর (রা.) ও আবু হুরায়রা (রা.)", "উমর (রা.) ও আয়িশা (রা.)", "চার খলিফা"]],
  ["إِنَّمَا দ্বারা কী বোঝানো হয়?", ["হাসর বা সীমাবদ্ধতা", "তাকিদ বা জোর দেওয়া", "শর্ত বা প্রতিশ্রুতি", "তাশবিহ বা তুলনা"]],
  ["الأعمال কোন কোন আমলকে অন্তর্ভুক্ত করে?", ["অন্তরের আমল, মুখের আমল এবং অঙ্গপ্রত্যঙ্গের আমল সবকিছুকে", "শুধু অন্তরের আমল ও অঙ্গপ্রত্যঙ্গের আমলকে", "শুধু মুখের আমল ও অঙ্গপ্রত্যঙ্গের আমলকে", "শুধু ফরজ ইবাদতগুলোকে"]],
  ["নিচের কোনটি অন্তরের আমল (أعمال القلوب)?", ["ইখলাস", "দোয়া", "তাসবিহ", "সদকা"]],
  ["নিয়ত শব্দের অর্থ কী?", ["قصد তথা উদ্দেশ্য", "عزم তথা সংকল্প", "قول তথা কথা", "علم তথা জ্ঞান"]],
  ["নিয়তের স্থান কোথায়?", ["অন্তর (القلب)", "জিহ্বা (اللسان)", "অন্তর ও জিহ্বা দুটোই", "মস্তিষ্ক (العقل)"]],
  ["إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ এবং وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى এ দুটি বাক্যের অর্থ কি একই? সঠিক মত কোনটি?", ["দ্বিতীয় বাক্যটি প্রথম বাক্য থেকে আলাদা অর্থ বহন করে", "দ্বিতীয় বাক্যটি প্রথম বাক্যের تأكيد (তাকিদ)", "দ্বিতীয় বাক্যটি প্রথম বাক্যকে রহিত করেছে", "কোনো বাক্যই নিয়ত সম্পর্কে নয়"]],
  ["নিয়তের দুটি প্রধান উদ্দেশ্য কী?", ["অভ্যাসমূলক কাজ (عادات) ও ইবাদত (عبادات)-এর মধ্যে পার্থক্য নির্ধারণ করা এবং এক ইবাদত থেকে অন্য ইবাদতকে পৃথক করা", "নফল ও ফরজের মধ্যে পার্থক্য করা এবং আমলকে সংক্ষিপ্ত করা", "অভ্যাস বর্জন করা এবং শুধু ইবাদত করা", "ইবাদত প্রকাশ্যে করা এবং অন্যদের উৎসাহিত করা"]],
  ["যদি কোনো ব্যক্তির জানাবাত থাকে এবং সে শুধু ঠান্ডা হওয়ার উদ্দেশ্যে সমুদ্রে ডুব দেয়, তারপর সালাত আদায় করে, তাহলে কী হবে?", ["তার জানাবাতের গোসল আদায় হবে না, যদি সে গোসলের নিয়ত না করে থাকে", "তার জানাবাতের গোসল আদায় হবে, কারণ পুরো শরীরে পানি পৌঁছেছে", "তার গোসল আদায় হবে, কারণ গোসলের কাজটি সম্পন্ন হয়েছে", "তার গোসল আদায় হবে, তবে সালাত আবার পড়তে হবে"]],
  ["নিয়ত মুখে উচ্চারণ করা সম্পর্কে কী বলা হয়েছে?", ["নিয়ত মুখে উচ্চারণ করা বিদআত", "নিয়ত মুখে উচ্চারণ করা মুস্তাহাব", "নিয়ত গোপনে উচ্চারণ করা সুন্নাত, প্রকাশ্যে নয়", "নিয়ত প্রকাশ্যে উচ্চারণ করা উত্তম, যাতে অন্তর ও মুখ এক হয়"]],
  ["لَبَّيْكَ اللَّهُمَّ عُمْرَةً، لَبَّيْكَ حَجًّا এগুলো কি নিয়ত মুখে উচ্চারণ করার অন্তর্ভুক্ত?", ["না। এটি হজ ও উমরার শিআর তথা ধর্মীয় নিদর্শন প্রকাশ করার অংশ", "হ্যাঁ। এটি নিয়ত মুখে উচ্চারণ করার অন্তর্ভুক্ত", "হ্যাঁ। এটি তাকবিরে তাহরিমার মতো নিয়ত উচ্চারণ", "না। কারণ এটি সুন্নাহর কোনো প্রমাণিত যিকির নয়"]],
  ["শরিয়তের পরিভাষায় হিজরত কী?", ["কুফরের দেশ থেকে ইসলামের দেশে স্থানান্তরিত হওয়া", "দুনিয়া অর্জনের উদ্দেশ্যে এক দেশ থেকে অন্য দেশে যাওয়া", "পরিত্যাগ করা, ছেড়ে যাওয়া", "মক্কা থেকে মদিনায় স্থানান্তরিত হওয়া"]],
  ["রাসূলুল্লাহ ﷺ-এর ইন্তেকালের পর কোন হিজরত সম্ভব?", ["তাঁর সুন্নাহ ও শরিয়তের দিকে হিজরত", "রাসূলুল্লাহ ﷺ-এর ব্যক্তিসত্তার দিকে হিজরত", "তাঁর ব্যক্তিগত সান্নিধ্য লাভের উদ্দেশ্যে মদিনায় হিজরত", "কোনো ধরনের হিজরতই সম্ভব নয়"]],
  ["ইমাম বুখারি (রহ.) হাদিস গ্রহণের ক্ষেত্রে কী শর্ত রেখেছেন?", ["বর্ণনাকারী যার কাছ থেকে হাদিস বর্ণনা করেছেন, তাঁর সঙ্গে সাক্ষাৎ করেছেন, এটি প্রমাণিত হতে হবে", "বর্ণনাকারী ও যার কাছ থেকে বর্ণনা করছেন, তাদের সমসাময়িক হওয়াই যথেষ্ট", "বর্ণনাকারীকে অবশ্যই সাহাবি হতে হবে", "হাদিসটি একাধিক সনদে বর্ণিত হতে হবে"]],
  ["আলেমরা বলেছেন, ইসলামের মূল ভিত্তি দুটি হাদিসের উপর নির্ভরশীল। একটি إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ। অন্যটি কোনটি?", ["مَنْ عَمِلَ عَمَلًا لَيْسَ عَلَيْهِ أَمْرُنَا فَهُوَ رَدٌّ", "«الدين النصيحة»", "«لا ضرر ولا ضرار»", "«فمن اتقى الشبهات فقد استبرأ لدينه وعرضه»"]],
  ["আমল কবুল হওয়ার জন্য দুটি গুরুত্বপূর্ণ বিষয় কী?", ["ইখলাস: আমল আল্লাহর জন্য হতে হবে। ইত্তিবা: আমল রাসূলুল্লাহ ﷺ-এর সুন্নাহ অনুযায়ী হতে হবে।", "ইখলাস: আমল আল্লাহর জন্য হতে হবে। আমল বেশি বেশি করতে হবে।", "ইত্তিবা: আমল রাসূলুল্লাহ ﷺ-এর সুন্নাহ অনুযায়ী হতে হবে। নিয়ত মুখে উচ্চারণ করতে হবে।", "ভালো নিয়ত থাকতে হবে। আমল মানুষের সামনে করতে হবে।"]],
  ["দুনিয়া কিংবা নারীকে সরাসরি পুনরায় উল্লেখ না করে إِلَى مَا هَاجَرَ إِلَيْهِ বলা হয়েছে কেন?", ["এর মধ্যে ওই উদ্দেশ্যের তুচ্ছতা প্রকাশের দিক রয়েছে", "এর মধ্যে ওই উদ্দেশ্যের মর্যাদা প্রকাশের দিক রয়েছে", "এর মধ্যে শুধু বাক্য সংক্ষিপ্ত করার দিক রয়েছে", "এর মধ্যে ওই উদ্দেশ্য গোপন রাখার দিক রয়েছে"]],
];

// The format of every video (lesson) quiz: each student gets 10 MCQs picked at
// random from the bank, 1 minute per question (10 minutes), 1 point each, one
// try, no certificate. A new video quiz: write a bank of about 20 questions and
// add a template below with `lesson` and `...LESSON_FORMAT`.
const LESSON_FORMAT = { timeLimit: 10, questionsPerAttempt: 10 };

const TEMPLATES = {
  ilm: {
    key: "ilm",
    label: "Ilm course: Fiqh, Aqidah, Hadith, Tafsir (hard)",
    title: "Ilm Course Quiz",
    titleBn: "ইলম কোর্স কুইজ",
    description: "A hard quiz on Aqidah, Fiqh (Hanafi), Hadith and Tafsir. / আকীদা, ফিকহ (হানাফী), হাদীস ও তাফসীর বিষয়ে কঠিন কুইজ।",
    timeLimit: 30,
    questionsPerAttempt: 30,
    match: /\bilm\b|ইলম/i,
    questions: ILM,
  },
  arabic: {
    key: "arabic",
    label: "Arabic course: Sarf, Nahu, word meanings, rules (mixed)",
    title: "Arabic Course Quiz",
    titleBn: "আরবি কোর্স কুইজ",
    description: "Sarf, Nahu, Arabic word meanings and rules, easy to hard. / সরফ, নাহু, আরবি শব্দার্থ ও নিয়ম, সহজ থেকে কঠিন।",
    timeLimit: 30,
    questionsPerAttempt: 30,
    match: /sarf|sorf|saraf|nahu|nahw|arabic|সরফ|সারফ|নাহু|নাহব|আরবি/i,
    questions: ARABIC,
  },
  english: {
    key: "english",
    label: "English course: grammar, vocabulary, usage (mixed)",
    title: "English Course Quiz",
    titleBn: "ইংরেজি কোর্স কুইজ",
    description: "Grammar, vocabulary, idioms and usage, easy to hard. / গ্রামার, শব্দভাণ্ডার, ইডিয়ম ও ব্যবহার, সহজ থেকে কঠিন।",
    timeLimit: 30,
    questionsPerAttempt: 30,
    match: /english|ইংরেজি|ইংলিশ/i,
    questions: ENGLISH,
  },
  "ilm-lesson-1": {
    key: "ilm-lesson-1",
    label: "Ilm course, lesson 1 video: importance of Al-Arba'in an-Nawawi",
    title: "Lesson 1 Quiz: Importance of Al-Arba'in an-Nawawi",
    titleBn: "পাঠ ১ কুইজ: নববীর চল্লিশ হাদিস গ্রন্থের গুরুত্ব",
    description: "10 random questions on the first lesson. / প্রথম পাঠের উপর এলোমেলোভাবে বাছাই করা ১০টি প্রশ্ন।",
    lesson: 1,
    ...LESSON_FORMAT,
    match: /\bilm\b|ইলম/i,
    questions: ILM_LESSON_1,
  },
  "ilm-lesson-2": {
    key: "ilm-lesson-2",
    label: "Ilm course, lesson 2 video: life of Imam an-Nawawi",
    title: "Lesson 2 Quiz: Life of Imam an-Nawawi",
    titleBn: "পাঠ ২ কুইজ: হাফেজ ইমাম নববী (রহ.)-এর জীবনী",
    description: "10 random questions on the second lesson. / দ্বিতীয় পাঠের উপর এলোমেলোভাবে বাছাই করা ১০টি প্রশ্ন।",
    lesson: 2,
    ...LESSON_FORMAT,
    match: /\bilm\b|ইলম/i,
    questions: ILM_LESSON_2,
  },
  "ilm-lesson-3": {
    key: "ilm-lesson-3",
    label: "Ilm course, lesson 3 video: Hadith 1, actions are by intentions",
    title: "Lesson 3 Quiz: Hadith 1, Actions Are by Intentions",
    titleBn: "পাঠ ৩ কুইজ: নিয়তের গুরুত্ব",
    description: "10 random questions on the third lesson. / তৃতীয় পাঠের উপর এলোমেলোভাবে বাছাই করা ১০টি প্রশ্ন।",
    lesson: 3,
    ...LESSON_FORMAT,
    match: /\bilm\b|ইলম/i,
    questions: ILM_LESSON_3,
  },
};

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Quiz fields for a template, with each question's options shuffled.
// "English / বাংলা" -> "বাংলা"; Arabic with an English reading in brackets keeps only the Arabic.
const bnOnly = (s) => (s.includes(" / ") ? s.split(" / ").pop() : s).replace(/\s*\([^()]*[A-Za-z][^()]*\)\s*$/, "");

const buildFromTemplate = (key) => {
  const t = TEMPLATES[key];
  if (!t) return null;
  return {
    // A lesson quiz's title and description are Bangla only.
    title: t.lesson ? t.titleBn : t.title,
    titleBn: t.lesson ? "" : t.titleBn,
    description: t.lesson ? bnOnly(t.description) : t.description,
    timeLimit: t.timeLimit,
    questionsPerAttempt: t.questionsPerAttempt,
    lesson: t.lesson || null,
    // A lesson quiz gives no certificate. Every quiz can be taken only once.
    passMark: t.lesson ? 0 : 25,
    allowRetake: false,
    isPublished: false,
    // A lesson quiz is Bangla only: [question, options], the right answer first.
    questions: t.lesson ? t.questions.map(([text, options]) => {
      const order = shuffle(options.map((_, i) => i));
      return { text, textBn: "", options: order.map((i) => options[i]), correct: order.indexOf(0), marks: 1 };
    }) : t.questions.map(([text, textBn, options, correct]) => {
      const order = shuffle(options.map((_, i) => i));
      return { text, textBn, options: order.map((i) => options[i]), correct: order.indexOf(correct), marks: 1 };
    }),
  };
};

// Only the lesson (video) quizzes are offered; the old course-wide quizzes
// (Ilm, Arabic, English) stay in this file but are not listed.
const templateList = () => Object.values(TEMPLATES).filter((t) => t.lesson).map((t) => ({ key: t.key, label: t.label, title: t.title, questionCount: t.questions.length, match: t.match.source, lesson: t.lesson || null, timeLimit: t.timeLimit }));

module.exports = { TEMPLATES, buildFromTemplate, templateList, ILM, ARABIC, ENGLISH, ILM_LESSON_1, ILM_LESSON_2, ILM_LESSON_3, LESSON_FORMAT };
