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

// Lesson quizzes for the Ilm course videos, from the lesson notes
// "নববির ৪০ হাদিসের গুরুত্ব". Each is linked to one video and shown under it.
const ILM_LESSON_1 = [
  ["Who compiled Al-Arba'in an-Nawawi?", "আরবাঈন আন-নববী গ্রন্থটি কে সংকলন করেছেন?", ["Imam Abu Zakariya Yahya ibn Sharaf an-Nawawi / ইমাম আবু যাকারিয়া ইয়াহইয়া ইবনু শারাফ আন-নববী (রহ.)", "Hafiz Ibn Rajab al-Hanbali / হাফিজ ইবনু রজব আল-হাম্বলী (রহ.)", "Imam Ibn Daqiq al-Eid / ইমাম ইবনু দাকীকুল ঈদ (রহ.)", "Shaykh Muhammad ibn Salih al-Uthaymin / শায়খ মুহাম্মাদ ইবনু সালিহ আল-উসাইমীন (রহ.)"], 0],
  ["In which Hijri year did Imam an-Nawawi pass away?", "ইমাম নববী (রহ.) কত হিজরিতে ইন্তেকাল করেন?", ["676 AH / ৬৭৬ হিজরি", "606 AH / ৬০৬ হিজরি", "795 AH / ৭৯৫ হিজরি", "702 AH / ৭০২ হিজরি"], 0],
  ["How many hadiths are in the book?", "গ্রন্থটিতে মোট কতটি হাদিস রয়েছে?", ["42 / ৪২টি", "40 / ৪০টি", "50 / ৫০টি", "38 / ৩৮টি"], 0],
  ["The book has 42 hadiths, so why is it called 'forty'?", "গ্রন্থে ৪২টি হাদিস থাকলেও একে 'চল্লিশ' বলা হয় কেন?", ["Arabs leave out a small extra part when stating a number / আরবরা সংখ্যার ভগ্নাংশ বা সামান্য অতিরিক্ত অংশ বাদ দিয়ে সংখ্যা বলে থাকে", "Another scholar added two hadiths later / দুটি হাদিস পরে অন্য একজন আলেম যোগ করেছেন", "Two hadiths are weak, so they are not counted / দুটি হাদিস দুর্বল হওয়ায় গণনা করা হয় না", "The last two hadiths count as an introduction / শেষ দুটি হাদিস ভূমিকা হিসেবে গণ্য হয়"], 0],
  ["What is the full Arabic name of the book?", "গ্রন্থটির পূর্ণ আরবি নাম কী?", ["الأربعون في مباني الإسلام وقواعد الأحكام (Al-Arba'un fi Mabani al-Islam wa Qawa'id al-Ahkam)", "رياض الصالحين (Riyad as-Salihin)", "عمدة الأحكام ('Umdat al-Ahkam)", "جامع العلوم والحكم (Jami' al-Ulum wal-Hikam)"], 0],
  ["Which of these was one of Imam an-Nawawi's aims in writing the book?", "নিচের কোনটি গ্রন্থটি রচনায় ইমাম নববী (রহ.)-এর একটি উদ্দেশ্য ছিল?", ["To pass on the hadiths of the Messenger ﷺ to people / রাসূলুল্লাহ ﷺ-এর হাদিস মানুষের কাছে পৌঁছে দেওয়া", "To collect the fiqh rulings of only one madhhab / শুধু একটি মাজহাবের ফিকহি মাসআলা সংকলন করা", "To teach Arabic grammar / আরবি ব্যাকরণ শেখানো", "To record the history of Islam / ইসলামের ইতিহাস লিখে রাখা"], 0],
  ["What does 'Jawami' al-Kalim' (جوامع الكلم) mean?", "জাওয়ামিউল কালিম (جوامع الكلم) বলতে কী বোঝায়?", ["Few words carrying a wide and deep meaning / অল্প কথায় অনেক ব্যাপক ও গভীর অর্থ প্রকাশ করা", "A long, detailed speech / দীর্ঘ ও বিস্তারিত বক্তৃতা", "Speaking in poetic rhyme / কবিতার ছন্দে কথা বলা", "A collection of Quran verses / কুরআনের আয়াতের সংকলন"], 0],
  ["The hadith «لا ضرر ولا ضرار» is the basis of which principle?", "«لا ضرر ولا ضرار» হাদিসটি কোন মূলনীতির ভিত্তি?", ["Removing harm / ক্ষতি দূরীকরণের মূলনীতি", "Intention / নিয়তের মূলনীতি", "Avoiding doubtful matters / সন্দেহযুক্ত বিষয় পরিহারের মূলনীতি", "Sincere advice (nasihah) / নসিহতের মূলনীতি"], 0],
  ["What does «الدين النصيحة» mean?", "«الدين النصيحة» এর অর্থ কী?", ["The religion is sincerity and sincere advice / দ্বীন হলো কল্যাণকামিতা ও আন্তরিক উপদেশ", "The religion is only worship / দ্বীন হলো শুধু ইবাদত", "The religion is gaining knowledge / দ্বীন হলো জ্ঞান অর্জন", "The religion is easy / দ্বীন হলো সহজ"], 0],
  ["Who wrote 'Jami' al-Ulum wal-Hikam', a famous commentary on this book?", "এই গ্রন্থের প্রসিদ্ধ ব্যাখ্যাগ্রন্থ 'জামিউল উলূম ওয়াল হিকাম' কে লিখেছেন?", ["Hafiz Ibn Rajab al-Hanbali / হাফিজ ইবনু রজব আল-হাম্বলী (রহ.)", "Imam Ibn Daqiq al-Eid / ইমাম ইবনু দাকীকুল ঈদ (রহ.)", "Shaykh Salih Al ash-Shaykh / শায়খ সালিহ আল-শাইখ", "Imam an-Nawawi himself / ইমাম নববী (রহ.) নিজে"], 0],
  ["What does «لِيُبَلِّغِ الشَّاهِدُ مِنْكُمُ الْغَائِبَ» mean?", "«لِيُبَلِّغِ الشَّاهِدُ مِنْكُمُ الْغَائِبَ» এর অর্থ কী?", ["Those of you present should convey it to those absent / তোমাদের মধ্যে যারা উপস্থিত, তারা যেন অনুপস্থিতদের কাছে পৌঁছে দেয়", "Those present should keep it to themselves / উপস্থিতরা যেন নিজেদের মধ্যেই রাখে", "Those absent should come and listen / অনুপস্থিতরা যেন এসে শোনে", "Only scholars should convey it / শুধু আলেমরাই যেন পৌঁছে দেন"], 0],
  ["In «نَضَّرَ اللَّهُ امْرَأً ...», for whom does the Prophet ﷺ pray?", "«نَضَّرَ اللَّهُ امْرَأً ...» হাদিসে রাসূলুল্লাহ ﷺ কার জন্য দোয়া করেছেন?", ["One who hears his words, preserves them and passes them on as he heard them / যে তাঁর কথা শুনে সংরক্ষণ করে এবং যেভাবে শুনেছে সেভাবে অন্যের কাছে পৌঁছে দেয়", "One who writes many books / যে অনেক গ্রন্থ লেখে", "One who travels for trade / যে ব্যবসার জন্য সফর করে", "One who fasts often / যে বেশি বেশি রোজা রাখে"], 0],
  ["Which hadith does the lesson give as an example of Jawami' al-Kalim?", "জাওয়ামিউল কালিমের উদাহরণ হিসেবে পাঠে কোন হাদিসটি উল্লেখ করা হয়েছে?", ["«إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» (Actions are by intentions / সকল কাজ নিয়তের ওপর নির্ভরশীল)", "«الطُّهُورُ شَطْرُ الْإِيمَانِ» (Purity is half of faith / পবিত্রতা ঈমানের অর্ধেক)", "«الْحَيَاءُ مِنَ الْإِيمَانِ» (Modesty is part of faith / লজ্জা ঈমানের অংশ)", "«الْمُسْلِمُ أَخُو الْمُسْلِمِ» (A Muslim is a Muslim's brother / মুসলিম মুসলিমের ভাই)"], 0],
  ["What does «إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» mean?", "«إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» এর অর্থ কী?", ["Surely all actions depend on intentions / নিশ্চয়ই সকল কাজ নিয়তের ওপর নির্ভরশীল", "Actions are judged by their results / কাজের বিচার হয় ফলাফল দিয়ে", "Intention is not needed for worship / ইবাদতে নিয়তের প্রয়োজন নেই", "Only big deeds count / শুধু বড় কাজই গণ্য হয়"], 0],
  ["The famous hadith of Jibril (AS) covers the basics of what?", "জিবরাইল (আ.)-এর বিখ্যাত হাদিসে কোন মৌলিক বিষয়গুলো আলোচিত হয়েছে?", ["Islam, Iman and Ihsan / ইসলাম, ঈমান ও ইহসান", "Salah, zakat and trade / সালাত, যাকাত ও ব্যবসা", "History of the prophets / নবীদের ইতিহাস", "Rules of Arabic grammar / আরবি ব্যাকরণের নিয়ম"], 0],
  ["According to «فمن اتقى الشبهات فقد استبرأ لدينه وعرضه», what does one who avoids doubtful matters protect?", "«فمن اتقى الشبهات فقد استبرأ لدينه وعرضه» অনুযায়ী সন্দেহযুক্ত বিষয় থেকে বেঁচে থাকা ব্যক্তি কী নিরাপদ রাখে?", ["His religion and his honor / নিজের দ্বীন ও সম্মান", "His wealth and his house / নিজের সম্পদ ও ঘর", "His health only / শুধু নিজের স্বাস্থ্য", "His family's lineage / পরিবারের বংশ"], 0],
  ["Which of these is NOT one of the topics the book covers?", "নিচের কোনটি গ্রন্থে আলোচিত বিষয়গুলোর মধ্যে নেই?", ["Rules of Arabic grammar / আরবি ব্যাকরণের নিয়ম", "Aqidah and tawhid / আকিদা ও তাওহিদ", "Halal and haram / হালাল ও হারাম", "Mutual rights of Muslims / মুসলমানদের পারস্পরিক অধিকার"], 0],
  ["Why is the book especially useful for new students?", "গ্রন্থটি নতুন শিক্ষার্থীদের জন্য বিশেষভাবে উপযোগী কেন?", ["Its hadiths are short yet rich in meaning, so easy to memorize and understand / এর হাদিসগুলো সংক্ষিপ্ত অথচ অর্থে সমৃদ্ধ, তাই মুখস্থ ও অনুধাবন সহজ", "It has no Arabic text / এতে কোনো আরবি পাঠ নেই", "It is only about stories / এতে শুধু গল্প আছে", "It was written for children only / এটি শুধু শিশুদের জন্য লেখা"], 0],
  ["What was another of Imam an-Nawawi's aims in writing the book?", "গ্রন্থটি রচনায় ইমাম নববী (রহ.)-এর আরেকটি উদ্দেশ্য কী ছিল?", ["To follow the earlier hadith scholars who compiled forty hadiths / পূর্ববর্তী হাদিসবিশারদ আলেমদের অনুসরণ করা, যাঁরা চল্লিশ হাদিস সংকলন করেছেন", "To start a new madhhab / একটি নতুন মাজহাব শুরু করা", "To answer a ruler's question / একজন শাসকের প্রশ্নের উত্তর দেওয়া", "To write a book of poetry / একটি কাব্যগ্রন্থ লেখা"], 0],
  ["Which of these is a benefit a student gains from studying the book?", "এই গ্রন্থ অধ্যয়নের মাধ্যমে একজন শিক্ষার্থী নিচের কোন উপকারটি লাভ করে?", ["Bringing knowledge and action together / ইলম ও আমলের মধ্যে সমন্বয় সাধন", "Learning to write poetry / কবিতা লেখা শেখা", "Mastering mathematics / গণিতে দক্ষতা অর্জন", "Learning world history / বিশ্বের ইতিহাস জানা"], 0],
];

const ILM_LESSON_2 = [
  ["Imam an-Nawawi was a scholar of which madhhab?", "ইমাম নববী (রহ.) কোন মাজহাবের আলেম ছিলেন?", ["Shafi'i / শাফেয়ি", "Hanafi / হানাফি", "Maliki / মালেকি", "Hanbali / হাম্বলি"], 0],
  ["Whose words is the lesson's biography of Imam an-Nawawi taken from?", "এই পাঠে ইমাম নববী (রহ.)-এর জীবনী কার বক্তব্য থেকে নেওয়া হয়েছে?", ["Shaykh Muhammad ibn Salih al-Uthaymin / শায়খ মুহাম্মাদ ইবনু সালিহ আল-উসাইমীন (রহ.)", "Hafiz Ibn Rajab al-Hanbali / হাফিজ ইবনু রজব আল-হাম্বলী (রহ.)", "Imam Ibn Daqiq al-Eid / ইমাম ইবনু দাকীকুল ঈদ (রহ.)", "Imam Abu Ja'far at-Tahawi / ইমাম আবু জাফর আত-তাহাবী (রহ.)"], 0],
  ["Which of his books is on language?", "ভাষাবিজ্ঞানের ক্ষেত্রে ইমাম নববী (রহ.) কোন গ্রন্থ রচনা করেছেন?", ["Tahdhib al-Asma' wal-Lughat / তাহযীবুল আসমা ওয়াল লুগাত", "Riyad as-Salihin / রিয়াদুস সালিহীন", "'Umdat al-Ahkam / উমদাতুল আহকাম", "Jami' al-Ulum wal-Hikam / জামিউল উলূম ওয়াল হিকাম"], 0],
  ["Which of his books is read in almost every mosque?", "ইমাম নববী (রহ.)-এর কোন গ্রন্থটি পাঠ করা হয় না এমন মসজিদ খুঁজে পাওয়া কঠিন?", ["Riyad as-Salihin / রিয়াদুস সালিহীন", "Tahdhib al-Asma' wal-Lughat / তাহযীবুল আসমা ওয়াল লুগাত", "'Umdat al-Ahkam / উমদাতুল আহকাম", "Al-Aqidah at-Tahawiyyah / আল-আকীদা আত-তাহাবিয়্যা"], 0],
  ["According to the Shaykh, the wide acceptance of his books is a sign of what?", "শায়খের মতে, তাঁর গ্রন্থগুলোর ব্যাপক গ্রহণযোগ্যতা কীসের প্রমাণ?", ["His pure intention and sincerity (ikhlas) / তাঁর নিয়তের বিশুদ্ধতা ও ইখলাস", "His great wealth / তাঁর অনেক সম্পদ থাকা", "Support from rulers / শাসকদের পৃষ্ঠপোষকতা", "The books being very short / গ্রন্থগুলো খুব ছোট হওয়া"], 0],
  ["What reward does a mujtahid get for a right and for a wrong judgment?", "মুজতাহিদ সঠিক ও ভুল সিদ্ধান্তে কী সওয়াব পান?", ["Two rewards if right, one reward if wrong / সঠিক হলে দুটি সওয়াব, ভুল হলে একটি সওয়াব", "One reward if right, none if wrong / সঠিক হলে একটি সওয়াব, ভুল হলে কোনো সওয়াব নেই", "One reward either way / উভয় ক্ষেত্রে একটি করে সওয়াব", "Ten rewards if right, a sin if wrong / সঠিক হলে দশটি সওয়াব, ভুল হলে গুনাহ"], 0],
  ["What did Imam an-Nawawi do in some matters of Allah's names and attributes?", "আল্লাহর নাম ও গুণাবলির কিছু বিষয়ে ইমাম নববী (রহ.) কী করতেন?", ["He made ta'wil (interpretation) but did not deny them / তাওয়ীল (ব্যাখ্যা) করতেন, তবে সেগুলো অস্বীকার করতেন না", "He denied them outright / সেগুলো সরাসরি অস্বীকার করতেন", "He wrote nothing on it / এ বিষয়ে কিছুই লেখেননি", "He only quoted others' views / শুধু অন্যের মত উদ্ধৃত করতেন"], 0],
  ["How do those who make ta'wil explain (استوى على العرش)?", "তাওয়ীলকারীরা (استوى على العرش) এর অর্থ কী বলেন?", ["He established control over the Throne (استولى) / আরশের উপর কর্তৃত্ব প্রতিষ্ঠা করেছেন (استولى)", "He created the Throne / আরশ সৃষ্টি করেছেন", "He came down from the Throne / আরশ থেকে নেমে এসেছেন", "He is beneath the Throne / আরশের নিচে আছেন"], 0],
  ["Which verse does the Shaykh mention, hoping it applies to Imam an-Nawawi's mistakes?", "ইমাম নববী (রহ.)-এর ভুলগুলোর ব্যাপারে শায়খ কোন আয়াতটি উল্লেখ করে আশা প্রকাশ করেছেন?", ["إِنَّ الْحَسَنَاتِ يُذْهِبْنَ السَّيِّئَاتِ (Good deeds remove bad deeds / নিশ্চয়ই সৎকর্মসমূহ অসৎকর্মগুলোকে দূর করে দেয়, সূরা হূদ ১১:১১৪)", "إِنَّ مَعَ الْعُسْرِ يُسْرًا (With hardship comes ease / নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে)", "وَقُل رَّبِّ زِدْنِي عِلْمًا (My Lord, increase me in knowledge / হে আমার রব, আমার জ্ঞান বাড়িয়ে দিন)", "إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ (Only the knowledgeable truly fear Allah / আল্লাহর বান্দাদের মধ্যে আলেমরাই তাঁকে ভয় করে)"], 0],
  ["How is Al-Arba'in an-Nawawiyyah different from 'Umdat al-Ahkam?", "উমদাতুল আহকাম থেকে আল-আরবাঈন আন-নববিয়্যাহ কীভাবে আলাদা?", ["'Umdat al-Ahkam is mainly fiqh chapters; the Arba'in covers many topics and chapters / উমদাতুল আহকাম মূলত ফিকহের অধ্যায়ের হাদিস, আর আরবাঈন বিভিন্ন বিষয় ও অধ্যায়ের হাদিস নিয়ে সংকলিত", "The Arba'in has only fiqh hadiths / আরবাঈনে শুধু ফিকহের হাদিস আছে", "The two books are exactly the same / দুটি গ্রন্থ হুবহু একই", "'Umdat al-Ahkam has no hadiths / উমদাতুল আহকামে কোনো হাদিস নেই"], 0],
  ["How does the Shaykh describe Imam an-Nawawi as a scholar?", "শায়খ ইমাম নববী (রহ.)-কে আলেম হিসেবে কীভাবে বর্ণনা করেছেন?", ["A mujtahid, who is sometimes right and sometimes wrong / একজন মুজতাহিদ, যিনি কখনো সঠিক করেন, কখনো ভুল", "A narrator with no knowledge of fiqh / ফিকহের জ্ঞানহীন একজন বর্ণনাকারী", "A poet / একজন কবি", "A ruler / একজন শাসক"], 0],
  ["Did those who made ta'wil deny the word 'istiwa' itself?", "তাওয়ীলকারীরা কি মূল শব্দ 'ইস্তিওয়া' অস্বীকার করেন?", ["No, they did not deny the word itself / না, তারা মূল শব্দটি অস্বীকার করেন না", "Yes, they denied it completely / হ্যাঁ, তারা সম্পূর্ণ অস্বীকার করেন", "They removed it from the Quran / তারা এটি কুরআন থেকে বাদ দেন", "They never discussed it / তারা কখনো এ নিয়ে আলোচনা করেননি"], 0],
  ["If someone's ta'wil has an acceptable basis in the Arabic language, what is the ruling?", "কারও তাওয়ীলের যদি আরবি ভাষায় গ্রহণযোগ্য ভিত্তি থাকে, তাহলে তার বিধান কী?", ["He does not become a kafir / সে কাফির হবে না", "He becomes a kafir / সে কাফির হবে", "He must leave Islam's scholars / তাকে আলেমদের থেকে দূরে থাকতে হবে", "His prayer is not valid / তার নামাজ শুদ্ধ নয়"], 0],
  ["What does the Shaykh testify about Imam an-Nawawi?", "শায়খ ইমাম নববী (রহ.) সম্পর্কে কী সাক্ষ্য দিয়েছেন?", ["He was a good, righteous man and a mujtahid / তিনি একজন সৎ ও নেককার ব্যক্তি এবং একজন মুজতাহিদ ছিলেন", "He was a weak narrator / তিনি একজন দুর্বল বর্ণনাকারী ছিলেন", "He never made a mistake / তিনি কখনো ভুল করেননি", "He wrote only one book / তিনি মাত্র একটি গ্রন্থ লিখেছেন"], 0],
  ["How does the Shaykh weigh Imam an-Nawawi's mistakes?", "শায়খ ইমাম নববী (রহ.)-এর ভুলগুলোকে কীভাবে মূল্যায়ন করেছেন?", ["They are small next to his countless virtues and services / তাঁর অসংখ্য মর্যাদা, গুণাবলি ও উপকারিতার তুলনায় এগুলো নগণ্য", "They cancel all his work / এগুলো তাঁর সব কাজ নষ্ট করে দেয়", "His books should not be read / তাঁর গ্রন্থ পড়া উচিত নয়", "They were deliberate / এগুলো ইচ্ছাকৃত ছিল"], 0],
  ["According to the Shaykh, which is among Imam an-Nawawi's best books?", "শায়খের মতে, ইমাম নববী (রহ.)-এর সর্বোত্তম গ্রন্থগুলোর অন্যতম কোনটি?", ["Al-Arba'in an-Nawawiyyah / আল-আরবাঈন আন-নববিয়্যাহ", "'Umdat al-Ahkam / উমদাতুল আহকাম", "Jami' al-Ulum wal-Hikam / জামিউল উলূম ওয়াল হিকাম", "Al-Aqidah at-Tahawiyyah / আল-আকীদা আত-তাহাবিয়্যা"], 0],
  ["What should a student of knowledge do with these forty hadiths?", "একজন তালিবুল ইলমের এই চল্লিশটি হাদিসের ব্যাপারে কী করা উচিত?", ["Memorize them / মুখস্থ করা", "Read them only once / মাত্র একবার পড়া", "Leave them for scholars / আলেমদের জন্য রেখে দেওয়া", "Read only their translation / শুধু অনুবাদ পড়া"], 0],
  ["From which work of the Shaykh is the first part of the biography summarized?", "জীবনীর প্রথম অংশটি শায়খের কোন গ্রন্থ থেকে সংক্ষেপ করা হয়েছে?", ["Majmu' Fatawa wa Rasa'il / মাজমূউ ফাতাওয়া ওয়া রাসায়িল", "Riyad as-Salihin / রিয়াদুস সালিহীন", "Sahih al-Bukhari / সহীহ বুখারী", "Tahdhib al-Asma' wal-Lughat / তাহযীবুল আসমা ওয়াল লুগাত"], 0],
  ["In which fields did Imam an-Nawawi write books?", "ইমাম নববী (রহ.) কোন কোন শাস্ত্রে গ্রন্থ রচনা করেছেন?", ["Hadith, the sciences of hadith, and language / হাদিস, হাদিসের বিভিন্ন শাস্ত্র ও ভাষাবিজ্ঞান", "Medicine only / শুধু চিকিৎসাশাস্ত্র", "Astronomy only / শুধু জ্যোতির্বিদ্যা", "He wrote no books / তিনি কোনো গ্রন্থ লেখেননি"], 0],
  ["Among Shafi'i scholars, Imam an-Nawawi was one of the most devoted to what?", "শাফেয়ি আলেমদের মধ্যে ইমাম নববী (রহ.) কোন কাজের প্রতি অত্যন্ত আগ্রহী ছিলেন?", ["Writing books / রচনাকর্ম (গ্রন্থ রচনা)", "Trade / ব্যবসা", "Politics / রাজনীতি", "Travel for sightseeing / ভ্রমণ"], 0],
];

// Lesson 3: Hadith 1, «إنما الأعمال بالنيات», from the lesson notes "প্রথম হাদিস".
const ILM_LESSON_3 = [
  ["Who narrated the hadith «إنما الأعمال بالنيات» from the Prophet ﷺ?", "«إنما الأعمال بالنيات» হাদিসটি রাসূলুল্লাহ ﷺ থেকে কে বর্ণনা করেছেন?", ["Amir al-Mu'minin Abu Hafs Umar ibn al-Khattab (RA) / আমিরুল মুমিনীন আবু হাফস উমর ইবনুল খাত্তাব (রা.)", "Abu Hurairah (RA) / আবু হুরায়রা (রা.)", "Aisha (RA) / আয়েশা (রা.)", "Abdullah ibn Abbas (RA) / আবদুল্লাহ ইবনু আব্বাস (রা.)"], 0],
  ["Who appointed Umar (RA) as the next caliph?", "উমর (রা.)-কে পরবর্তী খলিফা হিসেবে কে মনোনীত করেছিলেন?", ["Abu Bakr as-Siddiq (RA) / আবু বকর সিদ্দীক (রা.)", "Uthman (RA) / উসমান (রা.)", "Ali (RA) / আলী (রা.)", "The people of Makkah / মক্কার লোকেরা"], 0],
  ["What does Umar's word «سَمِعْتُ» (I heard) show?", "উমর (রা.)-এর «سَمِعْتُ» (আমি শুনেছি) কথাটি কী প্রমাণ করে?", ["He heard it directly from the Prophet ﷺ, with no one in between / তিনি কোনো মধ্যস্থতাকারী ছাড়া সরাসরি রাসূলুল্লাহ ﷺ থেকে শুনেছেন", "He read it in a book / তিনি এটি একটি বইয়ে পড়েছেন", "He heard it from another companion / তিনি অন্য একজন সাহাবি থেকে শুনেছেন", "He heard it in a dream / তিনি স্বপ্নে শুনেছেন"], 0],
  ["Among the companions, who narrated this hadith from the Prophet ﷺ?", "সাহাবিদের মধ্যে কে এই হাদিসটি রাসূলুল্লাহ ﷺ থেকে বর্ণনা করেছেন?", ["Only Umar (RA) / কেবল উমর (রা.)", "Many companions / অনেক সাহাবি", "Only the four caliphs / শুধু চার খলিফা", "Only the Prophet's wives / শুধু রাসূলুল্লাহ ﷺ-এর স্ত্রীগণ"], 0],
  ["What does the word «إِنَّمَا» do in «إنما الأعمال بالنيات»?", "«إنما الأعمال بالنيات» বাক্যে «إِنَّمَا» শব্দটি কী বোঝায়?", ["Restriction (hasr) / হাসর বা সীমাবদ্ধতা", "A question / প্রশ্ন", "A command / আদেশ", "Doubt / সন্দেহ"], 0],
  ["What does «الأعمال» (deeds) include in this hadith?", "এই হাদিসে «الأعمال» (আমল) বলতে কী বোঝায়?", ["Deeds of the heart, the tongue and the limbs / অন্তরের আমল, মুখের আমল ও অঙ্গপ্রত্যঙ্গের আমল সবই", "Only salah / শুধু সালাত", "Only deeds of the limbs / শুধু অঙ্গপ্রত্যঙ্গের আমল", "Only worldly work / শুধু দুনিয়াবি কাজ"], 0],
  ["Which of these is a deed of the heart (أعمال القلوب)?", "নিচের কোনটি অন্তরের আমল (أعمال القلوب)?", ["Ikhlas (sincerity) / ইখলাস", "Salah / সালাত", "Charity (sadaqah) / সদকা", "Reciting the Quran / কুরআন তিলাওয়াত"], 0],
  ["What is the literal meaning of niyyah (النية)?", "নিয়ত (النية)-এর আভিধানিক অর্থ কী?", ["Aim or intention (القصد) / উদ্দেশ্য (قصد)", "Speech / কথা", "Action / কাজ", "Knowledge / জ্ঞান"], 0],
  ["Where is the place of the niyyah?", "নিয়তের স্থান কোথায়?", ["The heart / অন্তর", "The tongue / মুখ (জিহ্বা)", "The hands / হাত", "The mind only when speaking / শুধু কথা বলার সময় মস্তিষ্ক"], 0],
  ["Do «إنما الأعمال بالنيات» and «وإنما لكل امرئ ما نوى» mean the same? What is the correct view?", "«إنما الأعمال بالنيات» এবং «وإنما لكل امرئ ما نوى» বাক্য দুটির অর্থ কি এক? সঠিক মত কোনটি?", ["Different: the first is about the deed, the second about whom it is done for / আলাদা: প্রথমটি আমল সম্পর্কে, দ্বিতীয়টি কার উদ্দেশ্যে আমল করা হয়েছে সে সম্পর্কে", "Exactly the same; the second only repeats the first / হুবহু এক; দ্বিতীয়টি শুধু প্রথমটির পুনরাবৃত্তি", "The second cancels the first / দ্বিতীয়টি প্রথমটিকে রহিত করেছে", "Neither is about intention / কোনোটিই নিয়ত সম্পর্কে নয়"], 0],
  ["What are the two main purposes of the niyyah?", "নিয়তের দুটি প্রধান উদ্দেশ্য কী?", ["To separate habit from worship, and one worship from another / অভ্যাস ও ইবাদতের মধ্যে পার্থক্য করা, এবং এক ইবাদত থেকে অন্য ইবাদত পৃথক করা", "To make worship longer and louder / ইবাদত দীর্ঘ ও উচ্চস্বরে করা", "To show people our worship / মানুষকে আমাদের ইবাদত দেখানো", "To replace the actions of worship / ইবাদতের কাজের বদলে শুধু নিয়ত করা"], 0],
  ["A person in janabah dives into the sea only to cool down, then prays. Is his ghusl of janabah done?", "জানাবাত অবস্থায় কেউ শুধু ঠান্ডা হওয়ার জন্য সমুদ্রে ডুব দিল, তারপর সালাত আদায় করল। তার জানাবাতের গোসল কি আদায় হলো?", ["No, because he did not intend the ghusl / না, কারণ সে গোসলের নিয়ত করেনি", "Yes, water touched his whole body / হ্যাঁ, পুরো শরীরে পানি পৌঁছেছে", "Yes, if the sea was cold / হ্যাঁ, যদি সমুদ্র ঠান্ডা হয়", "Yes, but only for Fajr / হ্যাঁ, তবে শুধু ফজরের জন্য"], 0],
  ["What does the lesson say about saying the niyyah out loud?", "নিয়ত মুখে উচ্চারণ করা সম্পর্কে পাঠে কী বলা হয়েছে?", ["There is no proof of it from the Prophet ﷺ or his companions, so it is a bid'ah / রাসূলুল্লাহ ﷺ বা সাহাবিদের থেকে এর কোনো প্রমাণ নেই, তাই এটি বিদআত", "It is fard for every prayer / প্রত্যেক নামাজে এটি ফরজ", "It is the place of the niyyah / এটিই নিয়তের স্থান", "Prayer is invalid without it / এটি ছাড়া নামাজ বাতিল"], 0],
  ["Is the talbiyah of Hajj and Umrah («لبيك اللهم عمرة») saying the niyyah aloud?", "হজ ও উমরার তালবিয়া («لبيك اللهم عمرة») কি নিয়ত মুখে উচ্চারণের অন্তর্ভুক্ত?", ["No, it is a rite (shi'ar) of Hajj and Umrah / না, এটি হজ ও উমরার শিআর (ধর্মীয় নিদর্শন)", "Yes, it is uttering the niyyah / হ্যাঁ, এটি নিয়ত উচ্চারণ", "It is a bid'ah / এটি বিদআত", "It is only for Umrah, not Hajj / এটি শুধু উমরার জন্য, হজের জন্য নয়"], 0],
  ["What is hijrah in the Shariah?", "শরিয়তের পরিভাষায় হিজরত কী?", ["Moving from a land of kufr to a land of Islam / কুফরের দেশ থেকে ইসলামের দেশে স্থানান্তরিত হওয়া", "Travelling for trade / ব্যবসার জন্য সফর", "Visiting relatives / আত্মীয়দের সাথে দেখা করা", "Going on a holiday / ছুটিতে বেড়াতে যাওয়া"], 0],
  ["After the Prophet ﷺ passed away, which hijrah is still possible?", "রাসূলুল্লাহ ﷺ-এর ইন্তেকালের পর কোন হিজরত এখনও সম্ভব?", ["Hijrah to his Sunnah and Shariah / তাঁর সুন্নাহ ও শরিয়তের দিকে হিজরত", "Hijrah to his person, to be in his company / তাঁর সান্নিধ্য লাভের জন্য তাঁর ব্যক্তিসত্তার দিকে হিজরত", "No hijrah of any kind / কোনো ধরনের হিজরতই সম্ভব নয়", "Only hijrah for trade / শুধু ব্যবসার জন্য হিজরত"], 0],
  ["Why is Sahih al-Bukhari considered more authentic than Sahih Muslim?", "সহিহ বুখারিকে সহিহ মুসলিমের চেয়ে বেশি বিশুদ্ধ মনে করা হয় কেন?", ["Bukhari required proof that each narrator met the one he narrated from / বুখারি শর্ত রেখেছেন যে বর্ণনাকারী যার থেকে বর্ণনা করছেন তাঁর সাথে সাক্ষাৎ প্রমাণিত হতে হবে", "Bukhari's book is longer / বুখারির গ্রন্থ বেশি বড়", "Bukhari lived later than Muslim / বুখারি মুসলিমের পরে জীবিত ছিলেন", "Muslim did not use chains of narration / মুসলিম সনদ ব্যবহার করেননি"], 0],
  ["The scholars said Islam turns on two hadiths. One is «إنما الأعمال بالنيات». What is the other?", "আলেমরা বলেছেন, ইসলামের মূল ভিত্তি দুটি হাদিসের উপর। একটি «إنما الأعمال بالنيات»। অন্যটি কোনটি?", ["«مَنْ عَمِلَ عَمَلًا لَيْسَ عَلَيْهِ أَمْرُنَا فَهُوَ رَدٌّ» (A deed not according to our way is rejected / যে আমলের উপর আমাদের নির্দেশ নেই তা প্রত্যাখ্যাত)", "«الدين النصيحة» (The religion is sincere advice / দ্বীন হলো কল্যাণকামিতা)", "«لا ضرر ولا ضرار» (No harm and no harming / ক্ষতি করা ও ক্ষতিগ্রস্ত হওয়া যাবে না)", "«الطهور شطر الإيمان» (Purity is half of faith / পবিত্রতা ঈমানের অর্ধেক)"], 0],
  ["Which two things are needed for a deed to be accepted?", "আমল কবুল হওয়ার জন্য কোন দুটি বিষয় জরুরি?", ["Ikhlas (for Allah alone) and following the Sunnah of the Prophet ﷺ / ইখলাস (শুধু আল্লাহর জন্য) এবং রাসূলুল্লাহ ﷺ-এর সুন্নাহর অনুসরণ", "Doing it in front of people and doing it often / মানুষের সামনে করা এবং বেশি বেশি করা", "A good intention only / শুধু ভালো নিয়ত", "Following any scholar's opinion / যেকোনো আলেমের মত অনুসরণ"], 0],
  ["Why did the Prophet ﷺ say «إِلَى مَا هَاجَرَ إِلَيْهِ» instead of naming the world or the woman again?", "রাসূলুল্লাহ ﷺ দুনিয়া বা নারীর কথা আবার না বলে «إِلَى مَا هَاجَرَ إِلَيْهِ» বললেন কেন?", ["To show that such an aim is too low to be named again / এমন উদ্দেশ্য এতই তুচ্ছ যে তা আবার নাম ধরে উল্লেখ করার মতো নয়, তা বোঝাতে", "Because he forgot the words / কারণ তিনি শব্দগুলো ভুলে গিয়েছিলেন", "To praise that aim / ওই উদ্দেশ্যের প্রশংসা করতে", "Because it was a secret / কারণ এটি গোপন বিষয় ছিল"], 0],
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
    titleBn: "পাঠ ১ কুইজ: আরবাঈন আন-নববী গ্রন্থের গুরুত্ব",
    description: "10 random questions on the first lesson. / প্রথম পাঠের উপর ১০টি র‍্যান্ডম প্রশ্ন।",
    lesson: 1,
    ...LESSON_FORMAT,
    match: /\bilm\b|ইলম/i,
    questions: ILM_LESSON_1,
  },
  "ilm-lesson-2": {
    key: "ilm-lesson-2",
    label: "Ilm course, lesson 2 video: life of Imam an-Nawawi",
    title: "Lesson 2 Quiz: Life of Imam an-Nawawi",
    titleBn: "পাঠ ২ কুইজ: ইমাম নববী (রহ.)-এর জীবনী",
    description: "10 random questions on the second lesson. / দ্বিতীয় পাঠের উপর ১০টি র‍্যান্ডম প্রশ্ন।",
    lesson: 2,
    ...LESSON_FORMAT,
    match: /\bilm\b|ইলম/i,
    questions: ILM_LESSON_2,
  },
  "ilm-lesson-3": {
    key: "ilm-lesson-3",
    label: "Ilm course, lesson 3 video: Hadith 1, actions are by intentions",
    title: "Lesson 3 Quiz: Hadith 1, Actions Are by Intentions",
    titleBn: "পাঠ ৩ কুইজ: প্রথম হাদিস, নিয়তের গুরুত্ব",
    description: "10 random questions on the third lesson. / তৃতীয় পাঠের উপর ১০টি র‍্যান্ডম প্রশ্ন।",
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
const buildFromTemplate = (key) => {
  const t = TEMPLATES[key];
  if (!t) return null;
  return {
    title: t.title,
    titleBn: t.titleBn,
    description: t.description,
    timeLimit: t.timeLimit,
    questionsPerAttempt: t.questionsPerAttempt,
    lesson: t.lesson || null,
    // A lesson quiz gives no certificate. Every quiz can be taken only once.
    passMark: t.lesson ? 0 : 25,
    allowRetake: false,
    isPublished: false,
    questions: t.questions.map(([text, textBn, options, correct]) => {
      const order = shuffle(options.map((_, i) => i));
      return { text, textBn, options: order.map((i) => options[i]), correct: order.indexOf(correct), marks: 1 };
    }),
  };
};

// Only the lesson (video) quizzes are offered; the old course-wide quizzes
// (Ilm, Arabic, English) stay in this file but are not listed.
const templateList = () => Object.values(TEMPLATES).filter((t) => t.lesson).map((t) => ({ key: t.key, label: t.label, title: t.title, questionCount: t.questions.length, match: t.match.source, lesson: t.lesson || null, timeLimit: t.timeLimit }));

module.exports = { TEMPLATES, buildFromTemplate, templateList, ILM, ARABIC, ENGLISH, ILM_LESSON_1, ILM_LESSON_2, ILM_LESSON_3, LESSON_FORMAT };
