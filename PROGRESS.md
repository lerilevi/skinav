# SnoWeGo — PROGRESS / İLERLEME

**Shared source of truth** for the founder (Leri), Claude (chat), and Claude Code.
**Ortak referans belgesi** — kurucu (Leri), Claude (sohbet) ve Claude Code için.

> **How this file works / Bu dosya nasıl çalışır:**
> - Claude Code updates this file as it completes work — check off `[x]` done items, mark 🔨 in-progress. / Claude Code işi tamamladıkça bu dosyayı günceller — biten maddeleri `[x]` işaretler, devam edenleri 🔨 yapar.
> - Lives in the repo so all three parties read the same current status. / Repo'da durur, üç taraf da aynı güncel durumu görür.
> - Bilingual: each section has EN then TR. / İki dilli: her bölüm önce EN sonra TR.

**Status legend / Durum göstergesi:** `[ ]` to-do/yapılacak · `[~]` in progress/devam ediyor · `[x]` done/bitti

---

## 📍 CURRENT STATUS / MEVCUT DURUM

**EN:** Prototype (React chat artifact) complete. Native React Native build scaffolded in Claude Code and **running successfully on a real phone via Expo Go** (July 2026). On-device storage chosen **and built** — real email signup/login and data that persists across app restarts. GitHub setup and the first round of fixes are done. Development moved from Windows to a Mac (December 2026). The **Les 3 Vallées** map works on a real iPhone (January 2027); and the first TestFlight version runs on the founder's iPhone. Routes, turn-by-turn navigation and live GPS are built and tested with a pretend GPS, not yet on a real mountain. Next: build 2 and Apple's beta review (see FIELD TEST PLAN).

**TR:** Prototip (React sohbet artifact'i) tamamlandı. Native React Native yapımı Claude Code'da kuruldu ve **Expo Go ile gerçek telefonda başarıyla çalışıyor** (Temmuz 2026). Cihazda saklama seçildi **ve yapıldı** — gerçek e-posta kayıt/giriş ve uygulama yeniden başlatıldığında kalıcı veri. GitHub kurulumu ve ilk düzeltmeler bitti. Geliştirme Windows'tan Mac'e taşındı (Aralık 2026). **Les 3 Vallées** haritası gerçek iPhone'da çalışıyor (Ocak 2027); ve ilk TestFlight sürümü kurucunun iPhone'unda çalışıyor. Rotalar, adım adım navigasyon ve canlı GPS yapıldı ve taklit GPS ile test edildi, henüz gerçek dağda değil. Sırada: build 2 ve Apple beta incelemesi (SAHA TESTİ PLANI'na bakın).

---

## 🧭 KEY DECISIONS / ÖNEMLİ KARARLAR

Full reasoning is in the `SKINAV_NOTES` files. / Tüm gerekçeler `SKINAV_NOTES` dosyalarında.

- **EN:** **Build order before the field test:** (1) resort + OSM data → (2) MapLibre map → (3) **routing engine** → (4) GPS → (5) Supabase backend + community features → (6) Sentry → (7) field test. **TR:** **Saha testinden önce yapım sırası:** (1) resort + OSM verisi → (2) MapLibre harita → (3) **rotalama motoru** → (4) GPS → (5) Supabase backend + topluluk özellikleri → (6) Sentry → (7) saha testi.
- **EN:** **The backend is built before the field test** (July 2026; changes the earlier "cloud later" timing). Shared reports, live alerts, friends on the map and shared ratings cannot work without a server. Map, routes, own profile and own stats stay on-device. **TR:** **Backend saha testinden önce kurulacak** (Temmuz 2026; önceki "sonra bulutta" zamanlamasını değiştirir). Paylaşılan raporlar, canlı uyarılar, haritada arkadaşlar ve paylaşılan puanlar sunucu olmadan çalışamaz. Harita, rotalar, kendi profilin ve istatistiklerin cihazda kalır.
- **EN:** **Routing engine first, backend second.** If only one is finished before the trip, it must be routing. Do not rush it; it needs resort data and the strongest model available. **TR:** **Önce rotalama motoru, sonra backend.** Geziden önce yalnızca biri bitecekse, o rotalama olmalı. Aceleye getirme; resort verisi ve mevcut en güçlü model gerekir.
- **EN:** **Test resort: Les 3 Vallées** (decided 2026-12-26). Espace Killy can follow later. **TR:** **Test resort'u: Les 3 Vallées** (2026-12-26'da karar verildi). Espace Killy sonra eklenebilir.
- **EN:** **From the map stage on, the app needs its own development build** (Xcode on the Mac): MapLibre does not run inside Expo Go. Sharing with friends' iPhones needs the paid Apple Developer Program. **TR:** **Harita aşamasından itibaren uygulama kendi geliştirme build'ine ihtiyaç duyar** (Mac'te Xcode): MapLibre, Expo Go içinde çalışmaz. Arkadaşların iPhone'larıyla paylaşmak ücretli Apple Developer Program gerektirir.
- **EN:** **Resort data is pulled automatically** (OSM), never entered by hand. **TR:** **Resort verisi otomatik çekilir** (OSM), asla elle girilmez.
- **EN:** **Map data source: OpenSkiData** (decided 2026-12-26), the download behind OpenSkiMap.org: OpenStreetMap cleaned up for skiing. Compared with raw OSM it covers the same runs and lifts and adds elevation on every point and a consistent difficulty. Free for commercial use under ODbL; the credit line stored in the data must be visible on the map; at most one automated download per day; their hosted map tiles may not be used. Rejected: Savoie government data (2017–2022, outdated); the resort's own interactive map (no public data feed or reuse licence found). **TR:** **Harita veri kaynağı: OpenSkiData** (2026-12-26'da karar verildi), OpenSkiMap.org'un arkasındaki indirme: kayak için temizlenmiş OpenStreetMap. Ham OSM ile aynı pistleri ve liftleri kapsar, her noktaya yükseklik ve tutarlı zorluk bilgisi ekler. ODbL ile ticari kullanım dahil ücretsiz; verideki kaynak satırı haritada görünmeli; günde en fazla bir otomatik indirme; onların barındırdığı harita karoları kullanılamaz. Elenenler: Savoie devlet verisi (2017–2022, eski); resort'un kendi etkileşimli haritası (açık veri akışı veya kullanım lisansı bulunamadı).
- **EN:** **First users: founder + friends (B2C start).** All skill levels. Monetization is deferred until the first real test. **TR:** **İlk kullanıcılar: kurucu + arkadaşlar (B2C başlangıç).** Her seviye. Para kazanma ilk gerçek teste kadar ertelendi.

---

## 🎯 FIELD TEST PLAN / SAHA TESTİ PLANI

**EN:** At least 2 friends test in Les 3 Vallées in January 2027, without the founder. The app must be ready by **15 January** and installed before they travel. Because nobody can fix a problem on the mountain, reliability comes before extra features.
**TR:** En az 2 arkadaş Ocak 2027'de Les 3 Vallées'de kurucu olmadan test edecek. Uygulama **15 Ocak**'a kadar hazır olmalı ve yola çıkmadan önce yüklenmeli. Dağda kimse sorun düzeltemeyeceği için güvenilirlik ek özelliklerden önce gelir.

| Target / Hedef | EN | TR |
|---|---|---|
| 28 Dec / Ara | Emergency + Report screens fixed, resort chosen (done 26 Dec) | Acil Durum + Bildir ekranları düzeltildi, resort seçildi (26 Aralık'ta bitti) |
| 1 Jan / Oca | Real resort map on a real iPhone (done 1 Jan) | Gerçek iPhone'da gerçek resort haritası (1 Ocak'ta bitti) |
| 4 Jan / Oca | First TestFlight upload (1.0.0 build 1 uploaded 2 Jan, founder only). Friends still need Apple's beta review | İlk TestFlight yüklemesi (1.0.0 build 1, 2 Ocak'ta yüklendi, yalnızca kurucu). Arkadaşlar için hâlâ Apple beta incelemesi gerekiyor |
| 7 Jan / Oca | Routing + live GPS (built 2 Jan; still to try outdoors on a real iPhone) | Rotalama + canlı GPS (2 Ocak'ta yapıldı; gerçek iPhone'da dışarıda denenecek) |
| **8 Jan / Oca** | **Checkpoint: is routing reliable?** If not, drop shared reports/alerts | **Kontrol noktası: rotalama güvenilir mi?** Değilse paylaşılan raporlar/uyarılar çıkarılır |
| **9–10 Jan / Oca** | **Send a build to Apple's beta review** (see below) | **Bir build'i Apple beta incelemesine gönder** (aşağıya bakın) |
| 12 Jan / Oca | Offline map, Sentry; shared reports/alerts only if routing is ready | Çevrimdışı harita, Sentry; paylaşılan raporlar/uyarılar yalnızca rotalama hazırsa |
| 13–15 Jan / Oca | Fixes only; friends install the app | Yalnızca düzeltmeler; arkadaşlar uygulamayı yükler |

### Apple beta review / Apple beta incelemesi

**EN:** Friends are "external testers", so Apple must approve a build first. The first one gets a full review and Apple promises no time for it; later builds may not need a full review. So the first good build goes in early and fixes follow as new builds. A build works for 90 days.
**TR:** Arkadaşlar "harici test kullanıcısı" sayılır, bu yüzden önce Apple'ın bir build'i onaylaması gerekir. İlki tam incelemeden geçer ve Apple süre vermez; sonraki build'ler tam inceleme gerektirmeyebilir. Bu yüzden ilk iyi build erken gönderilir, düzeltmeler yeni build olarak gelir. Bir build 90 gün çalışır.

- [ ] **EN:** By 8 Jan: upload build 2 for the founder and try it outdoors on a real iPhone. **TR:** 8 Ocak'a kadar: build 2'yi kurucu için yükle ve gerçek iPhone'da dışarıda dene.
- [ ] **EN:** By 9 Jan: all robot and route tests pass; fill in Test Information in App Store Connect (description, feedback email, contact for the reviewer). **TR:** 9 Ocak'a kadar: tüm robot ve rota testleri geçer; App Store Connect'te Test Bilgileri doldurulur (açıklama, geri bildirim e-postası, inceleyen için iletişim).
- [ ] **EN:** Notes for the reviewer: an account is made inside the app and stays on the phone; without being in the Alps, choose a start point in Routes to see navigation; location is used only while the app is open and is never sent anywhere. **TR:** İnceleyen için notlar: hesap uygulama içinde açılır ve telefonda kalır; Alpler'de olmadan navigasyonu görmek için Rotalar'da bir başlangıç noktası seç; konum yalnızca uygulama açıkken kullanılır ve hiçbir yere gönderilmez.
- [ ] **EN:** 9–10 Jan: make a "Friends" group for external testers and submit the build (founder's OK first). **TR:** 9–10 Ocak: harici test kullanıcıları için "Friends" grubu aç ve build'i gönder (önce kurucunun onayı).
- [ ] **EN:** 11–12 Jan: if Apple refuses, fix and send again the same day. **TR:** 11–12 Ocak: Apple reddederse düzelt ve aynı gün yeniden gönder.
- [ ] **EN:** 13–15 Jan: friends install TestFlight, accept the invitation and open the map once. **TR:** 13–15 Ocak: arkadaşlar TestFlight'ı kurar, daveti kabul eder ve haritayı bir kez açar.

**EN:** After the test: friends on the map, shared ratings, Apple/Google sign-in. **TR:** Testten sonra: haritada arkadaşlar, paylaşılan puanlar, Apple/Google ile giriş.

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
- [x] **EN:** Upgrade Expo SDK 54 → 58 (React Native 0.88, React 19.3, TypeScript 6), because the App Store's Expo Go now opens only SDK 58 projects. Typecheck, expo-doctor (20/20), iOS + Android bundles and a browser click-through pass; confirmed working on a real iPhone via Expo Go (2026-12-26). **TR:** Expo SDK 54 → 58 yükseltmesi (React Native 0.88, React 19.3, TypeScript 6), çünkü App Store'daki Expo Go artık yalnızca SDK 58 projelerini açıyor. Typecheck, expo-doctor (20/20), iOS + Android paketleri ve tarayıcıda tıklama testi geçti; Expo Go ile gerçek iPhone'da çalıştığı doğrulandı (2026-12-26).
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

Resort chosen and OSM coverage checked (2026-12-26), so this work can start. / Resort seçildi ve OSM kapsamı kontrol edildi (2026-12-26), bu işler başlayabilir.

- [x] **EN:** Choose test resort: **Les 3 Vallées**. OSM coverage checked and good (area checked includes a small part of La Plagne): 1,162 downhill run lines (~560 km), 99% with a difficulty; 176 lifts, 155 named. Joining gaps of up to 50 m puts 159 of 176 lifts and 1,129 of 1,162 runs in one network where each can be reached from the others. For the routing engine: gap-filling is required (only 105 lifts connect without it), about a third of run lines have no name or number, most stations have no elevation (use an elevation source), and a few gondolas need riding down as well as up. **TR:** Test resort'unu seç: **Les 3 Vallées**. OSM kapsamı kontrol edildi, iyi (kontrol edilen alan La Plagne'ın küçük bir kısmını içerir): 1.162 iniş pisti çizgisi (~560 km), %99'unda zorluk bilgisi var; 176 lift, 155'i isimli. 50 m'ye kadar boşluklar birleştirilince 176 liftin 159'u ve 1.162 pistin 1.129'u, birbirinden ulaşılabilen tek bir ağda. Rotalama motoru için: boşluk doldurma şart (onsuz yalnızca 105 lift bağlanıyor), pist çizgilerinin yaklaşık üçte birinde isim veya numara yok, istasyonların çoğunda yükseklik yok (bir yükseklik kaynağı kullan), birkaç gondolla aşağı da inilebilmeli.
- [x] **EN:** Pull resort pistes + lifts: `npm run pull-resort` writes `src/data/osm/les-3-vallees.json` (923 run lines, 527 slope areas, 168 lifts, bundled so it works offline), and Les 3 Vallées is in the resort list. Checked against the resort's official list: 321 of 352 main runs and 141 of 156 lifts match by name; the unmatched lifts are mostly beginner lifts. Elevation is within 1 m of IGN for 90% of sampled points. 157 of 169 lifts and 908 of 923 run lines join into one network with 50 m gap-filling. Read it with `getResortData()` in `src/services/resortData.ts`. **TR:** Resort pistlerini + liftlerini çek: `npm run pull-resort`, `src/data/osm/les-3-vallees.json` dosyasını yazar (923 pist çizgisi, 527 pist alanı, 168 lift; çevrimdışı çalışsın diye uygulamaya dahil) ve Les 3 Vallées resort listesinde. Resort'un resmi listesiyle karşılaştırıldı: 352 ana pistin 321'i ve 156 liftin 141'i isimle eşleşiyor; eşleşmeyen liftler çoğunlukla başlangıç liftleri. Örneklenen noktaların %90'ında yükseklik IGN ile 1 m içinde. 50 m boşluk doldurmayla 169 liftin 157'si ve 923 pist çizgisinin 908'i tek ağda birleşiyor. `src/services/resortData.ts` içindeki `getResortData()` ile okunur.
- [x] **EN:** Real map (MapLibre): runs in their official colours with names and direction arrows, lifts, villages, peaks and mountain relief, credit line visible. Style in `src/map/resortMapStyle.ts`, screen in `src/screens/MapScreen.tsx`. Background from OpenFreeMap, relief from Mapterhorn (both free, no key). Confirmed working on a real iPhone (2027-01-01). Signed with a general development profile, under the old ID `com.skinav.app`. The app now needs its own build and no longer opens in Expo Go. **TR:** Gerçek harita (MapLibre): resmi renklerinde, isimli ve yön oklu pistler, liftler, köyler, zirveler ve dağ kabartması, kaynak satırı görünür. Stil `src/map/resortMapStyle.ts`, ekran `src/screens/MapScreen.tsx` içinde. Arka plan OpenFreeMap'ten, kabartma Mapterhorn'dan (ikisi de ücretsiz, anahtarsız). Gerçek iPhone'da çalıştığı doğrulandı (2027-01-01). Genel bir geliştirme profiliyle imzalandı, eski `com.skinav.app` kimliğiyle. Uygulama artık kendi build'ini gerektirir ve Expo Go'da açılmaz.
- [x] **EN:** First TestFlight upload (2027-01-02): `com.snowego.app` is registered with Apple, SnoWeGo exists in App Store Connect, and version 1.0.0 build 1 is uploaded for the founder only. Every new upload needs a higher build number. Before friends get it: remove the sample alerts, made-up friends and the "Season Pass 2026" label. **TR:** İlk TestFlight yüklemesi (2027-01-02): `com.snowego.app` Apple'a kaydedildi, SnoWeGo App Store Connect'te var ve 1.0.0 sürümü build 1 yalnızca kurucu için yüklendi. Her yeni yükleme daha yüksek bir build numarası ister. Arkadaşlar almadan önce: örnek uyarıları, uydurma arkadaşları ve "Season Pass 2026" etiketini kaldır.
- [~] **EN:** Robot tests: `npm run robot` lets a robot use the app like a person, in four iOS Simulators at once (`e2e/`). All 16 tests pass (2027-01-02): account, map, resort, alerts, emergency, report, friends, random tapping, and now planning a route, following it to the end with a pretend GPS, a wrong turn, and refusing location. Run it before every TestFlight upload. Simulator only, because it presses "Call 112". **TR:** Robot testleri: `npm run robot`, bir robotun uygulamayı bir insan gibi kullanmasını sağlar, aynı anda dört iOS Simülatöründe (`e2e/`). 16 testin tümü geçiyor (2027-01-02): hesap, harita, resort, uyarılar, acil durum, bildirim, arkadaşlar, rastgele dokunma ve artık rota planlama, taklit GPS ile rotayı sonuna kadar izleme, yanlış dönüş ve konum iznini reddetme. Her TestFlight yüklemesinden önce çalıştır. Yalnızca simülatörde, çünkü "112'yi ara" düğmesine basar.
- [~] **EN:** Routing engine, first version in `src/routing/engine.ts` (offline): fastest route by level, avoids closed lifts and runs, and says clearly when a harder run is needed. `npm run test:routes` checks every lift to every other lift at four levels: all 107,588 routes found obey the rules (right level, no off-piste, no long or steep walk, no jumps). 7 of 168 lifts can't be reached from elsewhere. Beginners can reach only about 4% on green runs alone. Not checked against the real mountain yet; speeds and lift waiting times are estimates. **TR:** Rotalama motoru, ilk sürüm `src/routing/engine.ts` içinde (çevrimdışı): seviyeye göre en hızlı rota, kapalı lift ve pistlerden kaçınır, daha zor bir pist gerekiyorsa bunu açıkça söyler. `npm run test:routes` dört seviyede her liftten diğer her lifte rotayı kontrol eder: bulunan 107.588 rotanın tümü kurallara uyuyor (doğru seviye, pist dışı yok, uzun veya dik yürüyüş yok, atlama yok). 168 liftin 7'sine başka yerden ulaşılamıyor. Yeni başlayanlar yalnızca yeşil pistlerle yaklaşık %4'üne ulaşabiliyor. Gerçek dağda henüz kontrol edilmedi; hızlar ve lift bekleme süreleri tahmindir.
- [ ] **EN:** Finish the routing engine — graph + hub gap-filling (THE MOAT; hardest part; use the most powerful model available). **TR:** Rotalama motorunu bitir — grafik + hub boşluk-doldurma (ASIL AVANTAJ; en zor kısım; mevcut en güçlü modeli kullan).
- [x] **EN:** Routes and navigation (2027-01-02): search any named lift or run (520), plan from your position or a chosen start, "Fastest" and "Easiest", a warning when a route is above your level, then step-by-step guidance that follows the GPS, notices a wrong turn and plans again. Works by hand without GPS. Code in `src/routing/{places,progress,words}.ts` and `src/screens/{Routes,RouteOptions,Navigation}Screen.tsx`. Simulated trips with GPS errors, gaps and wrong turns run in `npm run test:routes`: nobody on the right way was told they left it, and every wrong turn was noticed within 8 seconds of being 120 m away. Open or closed lifts are not known. **TR:** Rotalar ve navigasyon (2027-01-02): adı olan her lifti veya pisti ara (520), konumundan veya seçilen bir başlangıçtan planla, "Fastest" ve "Easiest", rota seviyenin üstündeyse uyarı, sonra GPS'i izleyen, yanlış dönüşü fark edip yeniden planlayan adım adım yönlendirme. GPS yokken elle çalışır. Kod `src/routing/{places,progress,words}.ts` ve `src/screens/{Routes,RouteOptions,Navigation}Screen.tsx` içinde. GPS hataları, kesintiler ve yanlış dönüşler içeren benzetim gezileri `npm run test:routes` ile çalışır: doğru yolda olan kimseye rotadan çıktığı söylenmedi ve her yanlış dönüş, 120 m uzaklaştıktan sonra 8 saniye içinde fark edildi. Açık veya kapalı liftler bilinmiyor.
- [x] **EN:** Live GPS (2027-01-02): your position and its accuracy on the map, in navigation and on the SOS page. Runs only while such a page is open; nothing is sent or saved. The location permission text Apple missed in build 1 is added. **TR:** Canlı GPS (2027-01-02): konumun ve doğruluğu haritada, navigasyonda ve SOS sayfasında. Yalnızca böyle bir sayfa açıkken çalışır; hiçbir şey gönderilmez veya kaydedilmez. Apple'ın build 1'de eksik bulduğu konum izni metni eklendi.
- [ ] **EN:** Try GPS and navigation outdoors on a real iPhone (accuracy at speed, battery, cold). **TR:** GPS'i ve navigasyonu gerçek iPhone'da dışarıda dene (hızda doğruluk, pil, soğuk).
- [ ] **EN:** Offline map download + live alerts online ("map offline, info online"). **TR:** Çevrimdışı harita indirme + canlı uyarılar online ("harita offline, bilgi online").
- [ ] **EN:** Cloud backend (Supabase preferred), after the routing engine — real auth + database, multi-device, data follows the account across phones. **TR:** Bulut arka uç (tercihen Supabase), rotalama motorundan sonra — gerçek kimlik doğrulama + veritabanı, çok cihaz, veri hesapla telefonlar arası taşınır.
- [ ] **EN:** Community features on that backend — reports shared between users, live alerts, friends on the map, shared run ratings. **TR:** Bu backend üzerinde topluluk özellikleri — kullanıcılar arası raporlar, canlı uyarılar, haritada arkadaşlar, paylaşılan pist puanları.
- [ ] **EN:** Field test — founder + friends on-mountain. **TR:** Saha testi — kurucu + arkadaşlar dağda.

---

## 🔮 LATER (CLOUD / SCALE STAGE) / SONRA (BULUT / ÖLÇEK AŞAMASI)

- [ ] **EN:** Usage analytics (PostHog / Firebase Analytics). **TR:** Kullanım analitiği (PostHog / Firebase Analytics).
- [ ] **EN:** Real OAuth (Apple needs paid dev account + real build, not Expo Go). **TR:** Gerçek OAuth (Apple ücretli geliştirici hesabı + gerçek build ister, Expo Go değil).
- [x] **EN:** New name and app ID: **SnoWeGo** ("snow, we go"), `com.snowego.app` (2027-01-01). "SkiNav" and its ID were already used by another app. Before choosing, no matching app was found in four App Stores and no trademark containing "snowego" in TMview (EU, US, UK, France and more). That is a first look, not legal advice. Closest: "Sno-Go", a US trademark for ski bikes. It installs as a separate app, so people sign up again. **TR:** Yeni isim ve uygulama kimliği: **SnoWeGo** ("snow, we go"), `com.snowego.app` (2027-01-01). "SkiNav" ve kimliği başka bir uygulama tarafından kullanılıyordu. Seçmeden önce dört App Store'da eşleşen uygulama, TMview'de (AB, ABD, Birleşik Krallık, Fransa ve diğerleri) "snowego" içeren marka bulunmadı. Bu bir ilk bakıştır, hukuki tavsiye değildir. En yakını: kayak bisikletleri için bir ABD markası olan "Sno-Go". Ayrı bir uygulama olarak yüklenir, bu yüzden insanlar yeniden kayıt olur.
- [ ] **EN:** Monetization model — B2C subscription vs B2B sell-to-resorts (open, undecided). **TR:** Para kazanma modeli — B2C abonelik vs B2B resort'a satış (açık, kararsız).

---

## 🧩 KNOWN LIMITATIONS (from prototype) / BİLİNEN KISITLAMALAR (prototipten)

These describe the *prototype*; some are already resolved in the native build — Claude Code should check off any that no longer apply. / Bunlar *prototibi* anlatır; bazıları native yapımda çözülmüş olabilir — Claude Code artık geçerli olmayanları işaretlemeli.

- [x] **EN:** Navigation screen shows hardcoded steps regardless of chosen route/run — pass real steps as props. **TR:** Navigasyon ekranı seçilen rotadan bağımsız sabit adımlar gösteriyor — gerçek adımları prop olarak geçir.
- [x] **EN:** "At starting point" detection uses string-match, not GPS proximity. **TR:** "Başlangıç noktasında" tespiti GPS yakınlığı değil metin eşleşmesi kullanıyor.
- [x] **EN:** Map is static SVG art, not a real map (replaced by MapLibre in native routing stage). **TR:** Harita statik SVG çizimi, gerçek harita değil (native rotalama aşamasında MapLibre ile değişir).
- [ ] **EN:** Stub buttons: Clear history, alert-card actions, friend invite, QR code, photo upload, locate-friend-on-map. **TR:** Geçici düğmeler: Geçmişi temizle, uyarı-kartı eylemleri, arkadaş daveti, QR kod, fotoğraf yükleme, arkadaşı-haritada-bul.
- [x] **EN:** Emergency screen no longer shows or shares a made-up Zermatt location, the "GPS Lock Active" claim, made-up nearby places or the Swiss number 1414. It offers 112 and a help message without a location. **TR:** Acil Durum ekranı artık uydurma Zermatt konumunu, "GPS Lock Active" iddiasını, uydurma yakın yerleri veya İsviçre numarası 1414'ü göstermiyor ya da paylaşmıyor. 112'yi ve konum içermeyen bir yardım mesajını sunuyor.
- [x] **EN:** Report screen now says reports are not sent to anyone yet, and its header shows the chosen resort. Real sending comes with the backend. **TR:** Bildir ekranı artık raporların henüz kimseye gönderilmediğini söylüyor ve başlığı seçilen resort'u gösteriyor. Gerçek gönderim backend ile gelecek.
- [ ] **EN:** Emergency screen: each valley's ski patrol number (real GPS position added 2027-01-02), only after confirming it with the resort. **TR:** Acil Durum ekranı: her vadinin kayak devriyesi numarasını (gerçek GPS konumu 2027-01-02'de eklendi), yalnızca resort ile doğruladıktan sonra ekle.
- [x] **EN:** Made-up content removed (2027-01-02): sample alerts, made-up friends and the switch for sharing your location with them, and the "Season Pass 2026" label. Alerts and Friends now say honestly that they come later. **TR:** Uydurma içerik kaldırıldı (2027-01-02): örnek uyarılar, uydurma arkadaşlar ve konumu onlarla paylaşma anahtarı, "Season Pass 2026" etiketi. Uyarılar ve Arkadaşlar artık dürüstçe daha sonra geleceklerini söylüyor.
- [ ] **EN:** The "Voice turn-by-turn" and "Alert notifications" switches in Profile do nothing yet, and the Welcome page promises "avoid queues". Decide: build, hide or reword. **TR:** Profil'deki "Voice turn-by-turn" ve "Alert notifications" anahtarları henüz bir şey yapmıyor ve Karşılama sayfası "avoid queues" vaat ediyor. Karar ver: yap, gizle veya yeniden yaz.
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
- **Map data / Harita verisi:** OpenSkiData (openskidata.org), built from OpenStreetMap, elevation from Mapterhorn; pulled with `npm run pull-resort`
- **Differentiator / Farklılaştırıcı:** navigation-focused ("Google Maps for the mountain"), NOT fitness tracking (vs Slopes/Strava). The routing/gap-filling engine is the moat. / Navigasyon odaklı ("dağ için Google Haritalar"), fitness takibi DEĞİL. Rotalama/boşluk-doldurma motoru asıl avantaj.

---

*Last updated / Son güncelleme: 2027-01-02 — routes, step-by-step navigation and live GPS; made-up content removed; plan for Apple's beta review. / Rotalar, adım adım navigasyon ve canlı GPS; uydurma içerik kaldırıldı; Apple beta incelemesi planı. Earlier / Öncesinde (2027-01-02): first TestFlight upload, founder only. / İlk TestFlight yüklemesi, yalnızca kurucu. Earlier / Öncesinde (2027-01-01): first routing engine with tests, robot tests for most screens, pop-up windows now work with VoiceOver, app icon, iPhone only. Renamed from SkiNav to SnoWeGo. / İlk rotalama motoru ve testleri, çoğu ekran için robot testleri, açılır pencereler artık VoiceOver ile çalışıyor, uygulama simgesi, yalnızca iPhone. SkiNav olan isim SnoWeGo oldu. Earlier / Öncesinde (2027-01-01): the real Les 3 Vallées map works on a real iPhone and is merged to `main`. / Gerçek Les 3 Vallées haritası gerçek iPhone'da çalışıyor ve `main`'e birleştirildi. Earlier / Öncesinde (2026-12-26): pulled the Les 3 Vallées runs and lifts from OpenSkiData and added the resort to the app. / Les 3 Vallées pistleri ve liftleri OpenSkiData'dan çekildi, resort uygulamaya eklendi. Earlier / Öncesinde (2026-12-26): chose Les 3 Vallées and checked its OSM coverage, added the field test plan, removed false information from the Emergency and Report screens. / Les 3 Vallées seçildi ve OSM kapsamı kontrol edildi, saha testi planı eklendi, Acil Durum ve Bildir ekranlarındaki yanlış bilgiler kaldırıldı. Earlier / Öncesinde (2026-12-26): upgraded to Expo SDK 58, confirmed on a real iPhone. / Expo SDK 58'e yükseltildi, gerçek iPhone'da doğrulandı. Earlier / Öncesinde (2026-12-25): moved to a Mac, added `CLAUDE.md`, added the KEY DECISIONS section, moved the backend ahead of the field test. / Mac'e taşındı, `CLAUDE.md` eklendi, ÖNEMLİ KARARLAR bölümü eklendi, backend saha testinin önüne alındı. Earlier / Öncesinde (2026-07-06): fixes: real Change Password, working Emergency call/share buttons, Alerts auto-mark-read, change-resort-from-Profile. Earlier: pushed to GitHub (https://github.com/lerilevi/skinav) with a secrets-safe .gitignore + .env.example; reconciled status marks against the actual code. / düzeltmeler: gerçek Şifre Değiştir, çalışan Acil durum düğmeleri, Uyarılar otomatik okundu, Profil'den resort değiştir. Öncesinde: GitHub'a gönderildi, durum işaretleri gerçek kodla eşitlendi.*
