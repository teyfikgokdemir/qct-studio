# QCT Studio — Astro site

QCT Studio, QCTONE ekosisteminin teknik mimari ve dijital sistemler çalışma alanıdır. Ortak ekosistem üyeliği tek başına müşteri ilişkisi anlamına gelmez. Site EN `/`, SQ `/sq/`, MK `/mk/`, SR `/sr/`, RO `/ro/` ve BG `/bg/` dillerinde yayımlanır.

## Yerel geliştirme ve kontroller

Node.js 22.12+ ve npm kullanın:

```sh
npm ci
npm run check:analytics
node --test tests/diagnostic-function.test.mjs
npm run build
npx playwright install chromium
npx playwright test tests/diagnostic.spec.ts
```

Geliştirme sunucusunu `npm run dev` ile başlatın. Astro varsayılan olarak `http://localhost:4321` adresini kullanır. Playwright burada form akışını taklit edilmiş API yanıtıyla kontrol eder; D1 ya da CRM’e veri göndermez. Değişiklikleri ayrı dal ve PR üzerinden gönderin. CI ve Responsive QA sonuçlarını birleştirmeden önce kontrol edin.

## Bölgesel büyüme formu

`/api/diagnostic` bir Cloudflare Pages Function’dır. Geçerli bir gönderim önce `LEADS_DB` D1 veritabanına yazılır. Şema `migrations/0001_diagnostic_leads.sql` dosyasındadır. `DIAGNOSTIC_RATE_LIMIT` KV binding’i hız sınırlaması için kullanılır. Statik derleme, canlıda yeni kayıt kabul edildiğini doğrulamaz.

CRM yönlendirmesi isteğe bağlıdır. Webhook ayarlanmadığında kayıt D1’de kalır; form yanıtı CRM’e teslimat anlamına gelmez. Yönlendirme gerekir ve yetkilendirilirse doğru ortam için `LEAD_WEBHOOK_URL` ve gerekiyorsa `LEAD_WEBHOOK_SECRET` Cloudflare’da ayrıca yapılandırılmalıdır. Değerleri depoya veya loglara koymayın.

Pages Function günlüklerinde `diagnostic.crm_forward` kaydıyla `not_configured`, `delivered`, `http_error`, `timeout` veya `network_error` sonucu görülebilir. Başarısız yönlendirme başvuruyu kaybettirmez; bu akış otomatik yeniden deneme yapmaz. CRM başarısızsa yetkili kişi D1 kayıtlarını esas almalıdır.
