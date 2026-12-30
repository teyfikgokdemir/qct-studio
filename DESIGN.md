# QCT Studio — DESIGN.md

> Durum: Tasarım rehberi taslağı, 31 Aralık 2026 (TSİ). Kaynak: `teyfikgokdemir/qct-studio` deposunun okunan `main` sürümü ve kullanıcı tarafından onaylanan görsel yaklaşım. Bu belge değişiklik veya yayın onayı değildir.

## 1. Marka kimliği ve tasarım yönü

QCT Studio uluslararası web mühendisliği, performans mimarisi, headless storefront, Dynamic SEO ve AI otomasyonları için premium stüdyo markasıdır. **Koyu gece yüzeyleri + nane yeşili / soğuk mint + teknik ve sinematik derinlik** imzasıdır. QCT Commerce'in fildişi/bordo paletini, yerel satış dilini veya TL fiyat sistemini taşımayın. Stüdyo sakin, teknik, güvenilir ve modern görünmeli; gerçek mühendislik faydası ile görsel ihtişamı dengeler.

## 2. Renkler ve tipografi

Aşağıdaki değerler `public/styles/base.css`, `studio-3d.css`, `Header.astro` ve `PricingPage.astro` içinden doğrulanmıştır.

| Rol | Mevcut değer |
|---|---|
| Ana koyu zemin / `--qct-color-background` | `#07080b` |
| Temel yüzey | `#0d0f15` |
| Yükseltilmiş yüzey | `#12151e` |
| Birincil yazı | `#f3f4f6` |
| İkincil yazı | `#9ca3af` |
| Teknik koyu yüzey / mevcut plum | `#0b0d13` |
| Ana yeşil CTA / `--qct-color-accent` | `#00f5a0` |
| Hafif vurgu | `rgba(0,245,160,.14)` |
| Ayırıcı | `rgba(255,255,255,.08)` / güçlü `rgba(255,255,255,.18)` |
| V3 hero ve journey zemini | `#090c10` |
| V3 açık yazı ve vurgu | `#eef5f4`, `#a6fce0` |
| V3 kart/estimator sahne minti | `#a5ffe0` / `#a6fce0` |

- V3 sahne temaları yalnız anlatı durumuna özel: ilk glow `#1a554a` + `#a5ffe0`; ikinci `#38244a` + `#c4b1fe`; üçüncü `#543528` + `#ffc69c`. Bu renkler bütün siteye dağıtılacak genel marka renkleri değildir. Koyu cam tutarlılığı ve ana mint CTA korunmalı.
- Normal CTA nane yeşili zemin üzerinde koyu okunaklı yazı (`#07080b`); ikincil aksiyon koyu veya saydam yüzey, ince sınır ve belirgin açık metin. Fiyat sayfası CTA mevcut kodunda 48px min yüksekliğe sahip.
- Temel font: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`; V3 sahne `Inter,Arial,sans-serif`, teknik eyebrow etiketlerde mevcut monospace. Çeviri alfabeleri olan Latin/Balkan Kiril için okunaklı fallback; yeni ücretli/tescilli font veya uzak font çağrısı ekleme.
- H1/H2 ve açıklama geniş ekranda mümkünse tek satır ve ortalı; mevcut imza hero'nun sol metin/sağ 3D kompozisyonu istisna. Mobilde doğal satır kırma, uzun çevirilerde okunabilirlik öncelikli; taşma, zorunlu küçültme yok. Kart başlık, ikon ve kısa açıklama ortak hizaya sahip. Teknik eyebrow küçük ve ölçülü uppercase; gereksiz 01/02 kart numarası yok. Journey adım göstergesi işlevsel gezinme parçasıdır, kaldırma.

## 3. Mevcut ana sayfa ve V3 journey

- `HomePage.astro` akışı: `StudioJourney` → gerçek `Hero` → `CapabilityMarquee` → `ArchitectureComparison` → `ProjectEstimator` → `Problem` → `Services` → `InsightsPreview` → `Contact`, sonra onaylı footer. İç sayfaya bunu kopyalamak veya sırayı değiştirmek ayrı tasarım kararı gerektirir.
- Journey `studio-3d.css` ve `studio-journey.js`: 3 bölüm (mevcut içerik sözlüğü `src/data/studioMotion`), scroll tabanlı 300svh (mobil 290svh) tutarlı sticky 100svh sahneler; değişken sahne vurgusu ve özgün Q işareti/katmanlar. İlk görünümde vaat, açıklama ve CTA; içerik kaydırmadan bağımsız erişilebilir. Doğal sayfa kaydırması, kontrol edilen animasyon, no-canvas ve reduced-motion fallback korunur.
- Ana sahne mevcut V3 H1 yaklaşık `clamp(53px,7.1vw,122px)` (mobil farklı eşikler); masaüstünde metin solda, canvas sağda; 760px altında ortalı metin ve görsel ayrı bölgede. Kısa ekranlarda mevcut ek kurallar; 320px testinde başlık ve CTA okunabilir, görsel metni kapatmıyor.
- Gerçek `Hero.astro` ayrı ikinci mühendislik içeriğidir: performans mimarisi, estimator CTA, benchmark model. Canlı telemetry/ölçüm kanıtı olmayan gösterimi demo/örnek olarak açıkça ayır. Kaynakta bulunan performans iddiaları yeni sayfa için otomatik garanti veya ölçülmüş sonuç olarak genişletilmez.
- Services rack mevcut 5-way rail, ikon ve yerelleştirilmiş etiket; aktif durum `aria-pressed` ve mint çizgiyle. Masaüstünde rail en çok 620px, 5 eşit sütun, 67px min yükseklik; mobil 92% ve 58px min, kısa ekran düzeni. Scroll ile kartın konumu/fokus korunur, reduced-motion'da tüm kartlar normal grid ile erişilebilir. Yeni zorunlu 3D kütüphane kullanma.
- Benchmark ve fiyat ek kalemleri için `studio-alignment.css` yalnız layout düzeltmesi; mevcut masaüstü karşılaştırma kolonları 42/58, mobil 41/59; fiyat extras 53/47 ve mobil 52/48. Değerler ayrılmış sütunlarda satır bazında taşmadan hizalanır. Yanlış metrik, sayı, müşteri performansı veya yeni garantiyi yalnız tasarım amacıyla üretme.
- Estimator korunur: mevcut seçimler, fiyat veri kaynağı, CTA ve mobilde mantıklı sıra (intro → panel → qualifier). Mobil/masaüstü gerçek akış ve standart başlangıç fiyatı ile özel kapsam ayrımı. Vergi/para birimi ve rakamlara tasarım kapsamında dokunma.
- Özgün, gerçekçi sahne ve kontrollü cam-metal derinlik tercih edilir; 3D render görsel olarak kanıtlanmış gerçek müşteri projesi gibi sunulmaz. Fazladan karmaşık sahne, vektör estetiği, görsel titremesi veya bir sayfada bütün hareketlerin üst üste binmesi yok.

## 4. Onaylanan koyu liquid-glass dock

- `Header.astro` içindeki `.qct-elite-dock`, `.qct-dock-capsule`, `.glass-rail`, `.glass-services-panel` ve `public/scripts/main.js` birlikte otoritedir. Eski global `.main-navigation` CSS'lerini yeni dock'un üzerine körlemesine uygulama.
- Masaüstünde 1440px max kapsül, iç satır 76px normal / 60px compact, 22px yarıçap / compact 17px; koyu cam degradeleri `rgba(19,25,31,.74)` → `rgba(13,20,26,.86)`, nane tonlu ince sınır. Mobil 62px normal /54px compact. Genel dock top 16px, V3 ana sayfa top **12px** (mobil 8px), scroll halinde **6px**. Fixed header ilk sahne geometrisini değiştirmez; section ve anchor clearance koru.
- Kapsül içinde mevcut logo, nav, dil geçişi ve estimator CTA; hareketli mint cam rail, hover/focus ve active route aynı aile. Servis paneli ön tanıtım + servis linkleri + 3D/görsel kart; açılış kaplaması sticky header'ın altına yerleşir, decode edilmiş görseller arası akıcı crossfade. Pointer hareketi yalnız destekli masaüstü; mobil veya reduced-motion ışık animasyonu kapalı.
- Mobil 999px ve altı açılır koyu cam panel, aynı kapsül altına bağlanır; 100dvh içinde scroll, safe-area, hizmetler akordeon, altı dil 3 sütun, CTA görünür. Menü açılıp kapanırken sayfa zıplamasın, floating CTA/çerez paneli çakışmasın.
- Mevcut CTA hedefi yerelleştirilmiş `/#project-estimator`; gerçek hizmetler ve iletişim için mevcut linkler. Sosyal yönlendirme değişikliği yok. Açık panel durumunda klavye, Escape, aria-expanded, focus geri dönüşü ve resize geçişi korunur.

## 5. Site genel bileşen kuralları

- `.container` mevcut 1220px max, 20px padding (620px altında mevcut 16px). Bölüm ve gridler mevcut breakpoints ile; desktop kart araları dengeli, mobile tek sütun ve normal metin sarımı. Kart başlığı kısa, ikon ortalı ve açıklama anlamlı, aynı satırdaki fiyat/etiketler hizalı; mizanpaj için veri veya çeviri silme.
- Koyu kart yüzeyi, ince sınır, mevcut şeffaf gölge; premium derinlik için ölçülü gradient. Footer `#050509`, ince çizgiler, mevcut logo ve footer kolonları; sosyal ikonlarda özgün marka renkleri tercih edilir (yeni öğede SVG'yi istemeden renksizleştirme). Footer yapısı ve yasal linkler onaysız değişmez.
- Pricing hero ortalı, `#0d0f15` standart paket kartları, 22px yarıçap ve 3 sütun → mobil mevcut responsive; özel hizmetler mevcut extras grid. EUR/metin/aylık etiket ve vergi koşulları kaynakta tutulur, tasarım tokenı değildir. Kampanya veya garanti ekleme; gerçek fiyatı ve kapsamı kaynaksız hesaplama.
- WhatsApp **sol**, yukarı **sağ**; mevcut scroll >200px görünürlük eşiği, safe-area ve RTL gerekmeyen mevcut diller korunur. V3 journey/rack görünürken mevcut floating action gizleme kuralı var; CTA/menü etkileşimi ve görünümden çıkarken geri gelmesi test edilmeli. Yeni chat aktif edilmez; preview ve izin kapısı ayrı. Çerez reddet/ayarlar ve iletişim formu yeni örtü, izleme veya baskın popup ile kapatılmaz.
- Her form native semantik, görünen label, gerekli hata mesajı, klavye ve focus; yeni açılır menü yalnız hover ile çalışmamalı. CTA'lar yalnız kendi marka ve locale adreslerine; farklı QCT markalarının iletişim/ücret bilgileri karıştırılmaz.

## 6. Motion, performans ve erişilebilirlik

- Native CSS/JS, mevcut rAF ve resize/scroll yönetimini tercih et. Canvas/responsive WebP kullanırken düşük güç cihazları ve no-canvas, prefers-reduced-motion fallback korunur. Gereksiz sürekli animasyon, yeni WebGL/3D bağımlılığı, büyük video veya dış font yükü yok. Kesintisiz, yazıyı sabit bırakan animasyon; zıplama ve titreşim kabul edilmez.
- Hero ilk anda okunur. Şeffaf koyu cam üstünde kontrast kontrol edilir. Yeni normal metin için hedef WCAG AA ≥4.5:1, büyük metin ≥3:1; akışta focus görünür ve yeni dokunma hedefi ≥44×44px. Test hedefi, otomatik uyumluluk iddiası değildir.
- Altı locale **EN, SQ, MK, SR, RO, BG**, aynı anlam/sayfa nav eşleşmeleri, dil etiketleri ve canonical/hreflang korunur. Uzun metin için mobilde doğal sarım; hover dekorda tek başına bilgi verilmez. Satış CTA'sı için keyboard erişimi, mobile drawer scroll ve reduced-motion test edilir.
- Önizleme kalite kapısı: 320, 390, 768, 1024, 1440px; kısa yükseklik 568/620/710px, altı dil; hero journey bölüm geçişleri, no-canvas, hizmet rail, estimator, pricing, work ve contact, mobil/dock apertura kapama, scroll sonrası top=6px, çerez reddet/ayar, güvenli alan, footer, klavye/Escape ve overflow. Mobil scroll ve touch'ta native dikey kaydırma; horizontal scroll yok.
- Gerçek CWV veya SEO ölçümünün yerine model benchmark/demoyu koyma. Kanıtlı laptop/telefon önizleme ve perf ölçümü olmadan mutlak garanti verme. Kullanıcı istemedikçe proxy/analytics/pixel veya izin ayarı değiştirme.
- Önce ayrı çalışma kopyasında diff/preview, mevcut onaylı ana sayfa, CTA/hesaplayıcı ve tasarım korunur. Açık kullanıcı onayı olmadan commit/push/merge/deploy, canlı sitenin analitik veya gizlilik ayarlarına müdahale yok.

## 7. Kaynak izleri (okunan main, blob SHA)

| Depo dosyası | Blob SHA |
|---|---|
| `src/layouts/BaseLayout.astro` | `7edff095cb3de4db39011e0b6c24c28e17eadc40` |
| `public/styles/base.css` | `93f1806b93d0994af98b47f9fc5d6be503954cde` |
| `public/styles/components.css` | `3acf382c2d1174d3f6844f72b82ab91ff163bfbd` |
| `public/styles/home.css` | `5ba9bdf752f078bfe4028b34189c4cbcb5efa312` |
| `public/styles/studio-3d.css` | `f63733cb9ee33f246cc7e2e28d7a1045a987aea8` |
| `public/styles/studio-alignment.css` | `773f1215416e2051a8aefa69f784884c61e14cc8` |
| `public/scripts/main.js` | `33b8b171782257155fc0c60ab5094052d1cb2803` |
| `public/scripts/studio-journey.js` | `9ba1e603281ff4a6ad380d4cd2e184c18cb8903c` |
| `src/components/Header.astro` | `1fa233fe661d524ea71c773fd4f16f086de8fa18` |
| `src/components/HomePage.astro` | `80c1284fd3cd5296f83c257b403c0a3deec8ba58` |
| `src/components/StudioJourney.astro` | `26663054a91566021bdcc47ec810961457a97b58` |
| `src/components/Hero.astro` | `2e3041185e57601efbff507e42deba45c5cd258a` |
| `src/components/Services.astro` | `f8564c448c74661cfc6e81e343cfd91b3e286655` |
| `src/components/ProjectEstimator.astro` | `dc9d8c0bcea53a3617710cd751fbbe5096ddb190` |
| `src/components/PricingPage.astro` | `2464aee82a883e4b3607819a49456aed5894e23a` |
| `src/components/Footer.astro` | `17cf16e52c6e20b84c44df0c66107c1fe7a58757` |
| `src/components/WhatsAppButton.astro` | `93d0e1e189606e3672782c08ca86c1d6474d88a8` |
| `src/components/CookieConsent.astro` | `23aee1d301825ed57614618f002b916857458b37` |

Kaynak erişimi: [QCT Studio GitHub](https://github.com/teyfikgokdemir/qct-studio). Bloblar okuma anına ait; canlı sürümün birebir eşleşmesi veya kullanıcı testi doğrulaması değildir. Uygulamaya başlamadan önce güncel kaynak/cascade kontrolü zorunludur.
