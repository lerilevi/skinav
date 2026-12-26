# SkiNav — PROGRESS / İLERLEME

**Shared source of truth** for the founder (Leri), Claude (chat), and Claude Code.
**Ortak referans belgesi** — kurucu (Leri), Claude (sohbet) ve Claude Code için.

> **How this file works / Bu dosya nasıl çalışır:**
> - Claude Code updates this file as it completes work — check off `[x]` done items, mark 🔨 in-progress. / Claude Code işi tamamladıkça bu dosyayı günceller — biten maddeleri `[x]` işaretler, devam edenleri 🔨 yapar.
> - Lives in the repo so all three parties read the same current status. / Repo'da durur, üç taraf da aynı güncel durumu görür.
> - Bilingual: each section has EN then TR. / İki dilli: her bölüm önce EN sonra TR.

**Status legend / Durum göstergesi:** `[ ]` to-do/yapılacak · `[~]` in progress/devam ediyor · `[x]` done/bitti

---

## 📍 CURRENT STATUS / MEVCUT DURUM

**EN:** Prototype (React chat artifact) complete. Native React Native build scaffolded in Claude Code and **running successfully on a real phone via Expo Go** (July 2026). On-device storage chosen **and built** — real email signup/login and data that persists across app restarts. GitHub setup and the first round of fixes are done. Development moved from Windows to a Mac (December 2026). Map and Routes tabs are still placeholders. Next: choose the test resort, then follow the build order under KEY DECISIONS.

**TR:** Prototip (React sohbet artifact'i) tamamlandı. Native React Native yapımı Claude Code'da kuruldu ve **Expo Go ile gerçek telefonda başarıyla çalışıyor** (Temmuz 2026). Cihazda saklama seçildi **ve yapıldı** — gerçek e-posta kayıt/giriş ve uygulama yeniden başlatıldığında kalıcı veri. GitHub kurulumu ve ilk düzeltmeler bitti. Geliştirme Windows'tan Mac'e taşındı (Aralık 2026). Harita ve Rotalar sekmeleri hâlâ yer tutucu. Sırada: test resort'unu seçmek, sonra ÖNEMLİ KARARLAR altındaki yapım sırasını izlemek.

---

## 🧭 KEY DECISIONS / ÖNEMLİ KARARLAR

Full reasoning is in the `SKINAV_NOTES` files. / Tüm gerekçeler `SKINAV_NOTES` dosyalarında.

- **EN:** **Build order before the field test:** (1) resort + OSM data → (2) MapLibre map → (3) **routing engine** → (4) GPS → (5) Supabase backend + community features → (6) Sentry → (7) field test. **TR:** **Saha testinden önce yapım sırası:** (1) resort + OSM verisi → (2) MapLibre harita → (3) **rotalama motoru** → (4) GPS → (5) Supabase backend + topluluk özellikleri → (6) Sentry → (7) saha testi.
- **EN:** **The backend is built before the field test** (July 2026; changes the earlier "cloud later" timing). Shared reports, live alerts, friends on the map and shared ratings cannot work without a server. Map, routes, own profile and own stats stay on-device. **TR:** **Backend saha testinden önce kurulacak** (Temmuz 2026; önceki "sonra bulutta" zamanlamasını değiştirir). Paylaşılan raporlar, canlı uyarılar, haritada arkadaşlar ve paylaşılan puanlar sunucu olmadan çalışamaz. Harita, rotalar, kendi profilin ve istatistiklerin cihazda kalır.
- **EN:** **Routing engine first, backend second.** If only one is finished before the trip, it must be routing. Do not rush it; it needs resort data and the strongest model available. **TR:** **Önce rotalama motoru, sonra backend.** Geziden önce yalnızca biri bitecekse, o rotalama olmalı. Aceleye getirme; resort verisi ve mevcut en güçlü model gerekir.
- **EN:** **Resort candidates:** Espace Killy (Tignes + Val d'Isère) and Les 3 Vallées. Start with **one**: whichever the next trip visits, after checking its OSM coverage. **TR:** **Resort adayları:** Espace Killy (Tignes + Val d'Isère) ve Les 3 Vallées. **Biriyle** başla: OSM kapsamı kontrol edildikten sonra, bir sonraki gezinin gittiği.
- **EN:** **From the map stage on, SkiNav needs its own development build** (Xcode on the Mac): MapLibre does not run inside Expo Go. Sharing with friends' iPhones needs the paid Apple Developer Program. **TR:** **Harita aşamasından itibaren SkiNav kendi geliştirme build'ine ihtiyaç duyar** (Mac'te Xcode): MapLibre, Expo Go içinde çalışmaz. Arkadaşların iPhone'larıyla paylaşmak ücretli Apple Developer Program gerektirir.
- **EN:** **Resort data is pulled automatically** (OSM), never entered by hand. **TR:** **Resort verisi otomatik çekilir** (OSM), asla elle girilmez.
- **EN:** **First users: founder + friends (B2C start).** All skill levels. Monetization is deferred until the first real test. **TR:** **İlk kullanıcılar: kurucu + arkadaşlar (B2C başlangıç).** Her seviye. Para kazanma ilk gerçek teste kadar ertelendi.

---

## ✅ DONE / BİTENLER

- [x] **EN:** Interactive React prototype — 25 components, all screens (Welcome, Email Signup, Profile, Resort Select, Map, Routes discovery, Route Options, Navigation, Report, Emergency, Alerts, Account, Friends) + modals (change password, delete account, level warning, start-point picker, run preview, start-run confirm). **TR:** Etkileşimli React prototibi — 25 bileşen, tüm ekranlar + pencereler.
- [x] **EN:** Map enhancements — weather widget, layers toggle, alerts bell, tappable POIs with Directions/Go, My Location button. **TR:** Harita geliştirmeleri — hava widget'ı, katman anahtarı, uyarı zili, dokunulabilir POI'ler (Yol Tarifi/Git), Konumum düğmesi.
- [x] **EN:** Level warnings + start-point picker + Popular Runs (creator badges, ratings, map preview). **TR:** Seviye uyarıları + başlangıç noktası seçici + Popüler Pistler (oluşturan rozetleri, puanlar, harita önizleme).
- [x] **EN:** Framework decided — React Native. **TR:** Çatı kararı — React Native.
- [x] **EN:** Data storage decided — on-device now, cloud later. **TR:** Veri saklama kararı — şimdi cihazda, sonra bulutta.
- [x] **EN:** Logging decided — Sentry crash logging now, usage analytics later. **TR:** Loglama kararı — şimdi Sentry çökme loglaması, sonra kullanım analitiği.
- [x] **EN:** Native project scaffolded (Expo + TypeScript + React Navigation) and resort-independent screens ported. **TR:** Native proje kuruldu (Expo + TypeScript + React Navigation) ve resort'tan bağımsız ekranlar taşındı.
- [x] **EN:** App verified running on a physical phone via Expo Go. **TR:** Uygulama Expo Go ile fiziksel telefonda çalışır durumda doğrulandı.
- [x] **EN:** Real on-device auth + persistence — email signup/login with salted-hash passwords; profile, level, preferences, chosen resort and stats persist across restarts; session auto-restores (reopens logged in); new accounts start at zero stats; logout + delete-account wired. Apple/Google still stubs. Data layer isolated in `src/services/` for a clean future Supabase swap. **TR:** Gerçek cihaz-içi kimlik doğrulama + kalıcılık — tuz-hash'li şifrelerle e-posta kayıt/giriş; profil, seviye, tercihler, seçilen resort ve istatistikler yeniden başlatmada kalıcı; oturum otomatik geri yüklenir (girişli açılır); yeni hesaplar sıfır istatistikle başlar; çıkış + hesap silme bağlandı. Apple/Google hâlâ geçici. Veri katmanı gelecekteki temiz Supabase geçişi için `src/services/` içinde izole.

---

## 🔨 NOW / ŞİMDİ (active near-term work)

- [~] **EN:** Small fixes (in progress — see FIXES section below). **TR:** Küçük düzeltmeler (devam ediyor — aşağıdaki DÜZELTMELER bölümüne bakın).
- [x] **EN:** Connect project to GitHub — public repo at https://github.com/lerilevi/skinav (secrets kept out via `.gitignore` + `.env.example`). **TR:** Projeyi GitHub'a bağla — genel repo: https://github.com/lerilevi/skinav (gizli bilgiler `.gitignore` + `.env.example` ile dışarıda tutuldu).
- [~] **EN:** Upgrade Expo SDK 54 → 58 (React Native 0.88, React 19.3, TypeScript 6), because the App Store's Expo Go now opens only SDK 58 projects. Done on branch `upgrade/expo-sdk-58`: typecheck, expo-doctor (20/20), iOS + Android bundles and a browser click-through pass. Left: test on a real iPhone, then merge into `main`. **TR:** Expo SDK 54 → 58 yükseltmesi (React Native 0.88, React 19.3, TypeScript 6), çünkü App Store'daki Expo Go artık yalnızca SDK 58 projelerini açıyor. `upgrade/expo-sdk-58` dalında yapıldı: typecheck, expo-doctor (20/20), iOS + Android paketleri ve tarayıcıda tıklama testi geçti. Kalan: gerçek iPhone'da test, sonra `main` ile birleştirme.
- [ ] **EN:** Add Sentry crash/error logging (step 6 of the build order, before field test). Instruction: "Add Sentry for crash and error logging, set it up to work with Expo." **TR:** Sentry çökme/hata loglaması ekle (yapım sırasında 6. adım, saha testinden önce). Talimat: "Çökme ve hata loglaması için Sentry ekle, Expo ile çalışacak şekilde kur."

### FIXES / DÜZELTMELER
- [x] **EN:** Resort name flows through to Map / Routes / Alerts headers (was hardcoded "Zermatt"). **TR:** Resort adı Harita / Rotalar / Uyarılar başlıklarına işliyor (sabit "Zermatt" idi).
- [x] **EN:** Change Password now really works — verifies the current password against the stored hash and saves a new salted hash; wrong current password shows a real error. **TR:** Şifre Değiştir artık gerçekten çalışıyor — mevcut şifreyi saklanan hash ile doğrular ve yeni tuzlu hash kaydeder; yanlış mevcut şifre gerçek hata gösterir.
- [x] **EN:** Emergency buttons functional — Ski Patrol (1414) and Emergency (112) open the dialer via tel: links; "Share Location" opens the OS share sheet. **TR:** Acil durum düğmeleri çalışıyor — Kayak Devriyesi (1414) ve Acil (112) tel: bağlantılarıyla tuşlayıcıyı açar; "Konumu Paylaş" işletim sistemi paylaşım sayfasını açar.
- [x] **EN:** Alerts auto-mark-read — viewing the Alerts screen and leaving marks all read (via `alertsRead`), so the notification badge resets to 0. **TR:** Uyarılar otomatik okundu — Uyarılar ekranını görüp çıkmak hepsini okundu işaretler (`alertsRead` ile), böylece bildirim rozeti 0'a döner.
- [x] **EN:** Change resort from Profile — reuses the ResortScreen picker in "change" mode; the choice is stored app-wide in AppContext (same state the map's top-left label / tap-to-change will read). **TR:** Profil'den resort değiştir — ResortScreen seçiciyi "değiştir" modunda yeniden kullanır; seçim AppContext'te uygulama genelinde saklanır (haritanın sol-üst etiketi / dokunarak değiştir aynı state'i okuyacak).
- [ ] _(add each further fix here / sonraki düzeltmeleri buraya ekle)_

---

## ⏳ NEXT (RESORT-DEPENDENT) / SIRADAKİ (RESORT'A BAĞLI)

Hold until the next ski trip picks the resort (and its OSM coverage is checked). / Bir sonraki kayak gezisi resort'u belirleyene (ve OSM kapsamı kontrol edilene) kadar beklet.

- [ ] **EN:** Choose test resort: Espace Killy or Les 3 Vallées (decided by next actual trip; check OSM coverage in Overpass Turbo first). **TR:** Test resort'unu seç: Espace Killy veya Les 3 Vallées (bir sonraki gezi belirler; önce Overpass Turbo'da OSM kapsamını kontrol et).
- [ ] **EN:** Pull resort pistes + lifts (OSM / OpenSnowMap via Overpass Turbo). **TR:** Resort pistlerini + lift'lerini çek (Overpass Turbo ile OSM / OpenSnowMap).
- [ ] **EN:** Render in a real map engine (MapLibre GL). **TR:** Gerçek harita motorunda render et (MapLibre GL).
- [ ] **EN:** Build the routing engine — graph + hub gap-filling (THE MOAT; hardest part; use the most powerful model available). **TR:** Rotalama motorunu kur — grafik + hub boşluk-doldurma (ASIL AVANTAJ; en zor kısım; mevcut en güçlü modeli kullan).
- [ ] **EN:** Wire real GPS to the map (tracking accuracy at speed). **TR:** Gerçek GPS'i haritaya bağla (hızda takip doğruluğu).
- [ ] **EN:** Offline map download + live alerts online ("map offline, info online"). **TR:** Çevrimdışı harita indirme + canlı uyarılar online ("harita offline, bilgi online").
- [ ] **EN:** Cloud backend (Supabase preferred), after the routing engine — real auth + database, multi-device, data follows the account across phones. **TR:** Bulut arka uç (tercihen Supabase), rotalama motorundan sonra — gerçek kimlik doğrulama + veritabanı, çok cihaz, veri hesapla telefonlar arası taşınır.
- [ ] **EN:** Community features on that backend — reports shared between users, live alerts, friends on the map, shared run ratings. **TR:** Bu backend üzerinde topluluk özellikleri — kullanıcılar arası raporlar, canlı uyarılar, haritada arkadaşlar, paylaşılan pist puanları.
- [ ] **EN:** Field test — founder + friends on-mountain. **TR:** Saha testi — kurucu + arkadaşlar dağda.

---

## 🔮 LATER (CLOUD / SCALE STAGE) / SONRA (BULUT / ÖLÇEK AŞAMASI)

- [ ] **EN:** Usage analytics (PostHog / Firebase Analytics). **TR:** Kullanım analitiği (PostHog / Firebase Analytics).
- [ ] **EN:** Real OAuth (Apple needs paid dev account + real build, not Expo Go). **TR:** Gerçek OAuth (Apple ücretli geliştirici hesabı + gerçek build ister, Expo Go değil).
- [ ] **EN:** Check the name — an iOS app called "Ski Nav" built on OSM data already exists; check trademark/positioning before committing to it. **TR:** İsmi kontrol et — OSM verisi üzerine kurulu "Ski Nav" adında bir iOS uygulaması zaten var; isme karar vermeden önce marka/konumlandırmayı kontrol et.
- [ ] **EN:** Monetization model — B2C subscription vs B2B sell-to-resorts (open, undecided). **TR:** Para kazanma modeli — B2C abonelik vs B2B resort'a satış (açık, kararsız).

---

## 🧩 KNOWN LIMITATIONS (from prototype) / BİLİNEN KISITLAMALAR (prototipten)

These describe the *prototype*; some are already resolved in the native build — Claude Code should check off any that no longer apply. / Bunlar *prototibi* anlatır; bazıları native yapımda çözülmüş olabilir — Claude Code artık geçerli olmayanları işaretlemeli.

- [ ] **EN:** Navigation screen shows hardcoded steps regardless of chosen route/run — pass real steps as props. **TR:** Navigasyon ekranı seçilen rotadan bağımsız sabit adımlar gösteriyor — gerçek adımları prop olarak geçir.
- [ ] **EN:** "At starting point" detection uses string-match, not GPS proximity. **TR:** "Başlangıç noktasında" tespiti GPS yakınlığı değil metin eşleşmesi kullanıyor.
- [ ] **EN:** Map is static SVG art, not a real map (replaced by MapLibre in native routing stage). **TR:** Harita statik SVG çizimi, gerçek harita değil (native rotalama aşamasında MapLibre ile değişir).
- [ ] **EN:** Stub buttons: Clear history, alert-card actions, friend invite, QR code, photo upload, locate-friend-on-map. **TR:** Geçici düğmeler: Geçmişi temizle, uyarı-kartı eylemleri, arkadaş daveti, QR kod, fotoğraf yükleme, arkadaşı-haritada-bul.
- [ ] **EN:** ⚠️ **Must fix before the field test:** the Emergency screen shows and shares a hardcoded Zermatt location while claiming "GPS Lock Active · Sharing with resort", and the Ski Patrol number (1414) is Swiss, while both resort candidates are in France. **TR:** ⚠️ **Saha testinden önce düzeltilmeli:** Acil Durum ekranı sabit bir Zermatt konumu gösterip paylaşıyor ve "GPS Lock Active · Sharing with resort" diyor; Kayak Devriyesi numarası (1414) İsviçre'ye ait, oysa iki resort adayı da Fransa'da.
- [ ] **EN:** The Report screen says other skiers and staff "have been notified", but reports are not saved or sent anywhere, and its header is still hardcoded to Zermatt. **TR:** Bildir ekranı diğer kayakçıların ve personelin "bilgilendirildiğini" söylüyor, ama raporlar hiçbir yere kaydedilmiyor veya gönderilmiyor; başlığı da hâlâ sabit Zermatt.
- [ ] **EN:** Weather + alert data hardcoded — needs real APIs. **TR:** Hava + uyarı verisi sabit — gerçek API'ler gerekir.

---

## 💡 NICE-TO-HAVES / OLMASI GÜZEL OLURLAR

- [ ] Friends shown on the main map / Arkadaşlar ana haritada gösterilsin
- [ ] Filter pistes by difficulty on map / Haritada pistleri zorluğa göre filtrele
- [ ] Navigate to a friend's location / Bir arkadaşın konumuna navigasyon
- [ ] Save favorite Popular Runs / Favori Popüler Pistleri kaydet
- [ ] Granular notification preferences / Ayrıntılı bildirim tercihleri
- [ ] Language / locale preference / Dil / yerel ayar tercihi
- [ ] Email verification after signup / Kayıt sonrası e-posta doğrulama
- [ ] QR code for add-friend / Arkadaş ekleme için QR kod

---

## 🗂️ REFERENCE / REFERANS

- **Project rules for Claude Code / Claude Code proje kuralları:** `CLAUDE.md`
- **Prototype file / Prototip dosyası:** `skinav.jsx` (the React chat prototype — visual + logic spec)
- **Decision logs / Karar günlükleri:** `SKINAV_NOTES_EN.md`, `SKINAV_NOTES_TR.md` (full reasoning behind each decision)
- **Map data / Harita verisi:** OpenStreetMap / OpenSnowMap, extracted via Overpass Turbo (overpass-turbo.eu); elevation via NASA SRTM
- **Differentiator / Farklılaştırıcı:** navigation-focused ("Google Maps for the mountain"), NOT fitness tracking (vs Slopes/Strava). The routing/gap-filling engine is the moat. / Navigasyon odaklı ("dağ için Google Haritalar"), fitness takibi DEĞİL. Rotalama/boşluk-doldurma motoru asıl avantaj.

---

*Last updated / Son güncelleme: 2026-12-26 — Expo SDK 58 upgrade on a branch, waiting for a phone test. / Expo SDK 58 yükseltmesi ayrı dalda, telefon testi bekliyor. Earlier / Öncesinde (2026-12-25): moved to a Mac, added `CLAUDE.md`, added the KEY DECISIONS section, moved the backend ahead of the field test. / Mac'e taşındı, `CLAUDE.md` eklendi, ÖNEMLİ KARARLAR bölümü eklendi, backend saha testinin önüne alındı. Earlier / Öncesinde (2026-07-06): fixes: real Change Password, working Emergency call/share buttons, Alerts auto-mark-read, change-resort-from-Profile. Earlier: pushed to GitHub (https://github.com/lerilevi/skinav) with a secrets-safe .gitignore + .env.example; reconciled status marks against the actual code. / düzeltmeler: gerçek Şifre Değiştir, çalışan Acil durum düğmeleri, Uyarılar otomatik okundu, Profil'den resort değiştir. Öncesinde: GitHub'a gönderildi, durum işaretleri gerçek kodla eşitlendi.*
