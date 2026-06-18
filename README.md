# Benim Viski Barım · My Whisky Bar

Sahip olduğun viskileri seç, premium bir **Instagram Story (1080×1920)** görseli oluştur ve PNG olarak indir. `hepsiviski.com` markalı.

Tamamen **statik** — sadece HTML, CSS ve vanilla JavaScript. Backend yok. GitHub Pages'te ve iframe içinde çalışır.

## Dosyalar

| Dosya | Açıklama |
|---|---|
| `index.html` | Uygulama iskeleti |
| `style.css` | Karanlık / premium tema + 1080×1920 story tasarımı |
| `app.js` | Arama, seçim, localStorage, istatistik, story üretimi, PNG export |
| `whiskies.json` | Viski veri seti — 500+ gerçek kayıt (genişletilebilir) |
| `README.md` | Bu dosya |

Dış bağımlılık: PNG export için CDN'den [`html-to-image`](https://github.com/bubkoo/html-to-image) ve Google Fonts (Cormorant Garamond + Jost).

## Yerelde çalıştırma

`fetch("whiskies.json")` kullanıldığı için dosyayı çift tıklayıp `file://` ile açmak yerine küçük bir sunucu çalıştır:

```bash
# Python 3
python3 -m http.server 8000
# veya Node
npx serve .
```

Sonra `http://localhost:8000` adresini aç. (Sunucu yoksa uygulama gömülü küçük bir örnek veriyle yine de çalışır, ama tam liste için sunucu önerilir.)

## GitHub Pages'e yayınlama

1. Bu dosyaları bir repoya at (örn. `viski-bar`).
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch.**
3. Branch: `main`, klasör: `/ (root)`. Kaydet.
4. Birkaç dakika sonra `https://<kullanıcı-adı>.github.io/<repo>/` adresinde yayında.

## iframe ile gömme

Kendi sitende:

```html
<iframe
  src="https://<kullanıcı-adı>.github.io/<repo>/"
  style="width:100%;max-width:560px;height:100vh;border:0;"
  title="Benim Viski Barım"
  loading="lazy"></iframe>
```

Uygulama mobil uyumludur ve dar genişliklerde düzgün çalışır.

## Viski ekleme (`whiskies.json`)

Dizi içine yeni nesne ekle. Veri seti şu an 500+ gerçek viski içerir; aynı yapı 700+ kayda kadar ölçeklenir:

```json
{
  "id": "benzersiz-kisa-id",
  "name": "Görünen ad",
  "brand": "Marka",
  "country": "İskoçya",
  "region": "Islay",
  "style": "Single Malt",
  "abv": 46,
  "image_url": ""
}
```

- `id` benzersiz olmalı (localStorage ve seçim bunun üzerinden çalışır).
- `country` istatistikte kullanılır — İskoçya oranı için `"İskoçya"` (veya `"Scotland"`) yaz.
- `region` ve `style` "en yoğun bölge" / "favori tarz" istatistiklerini besler.
- `abv` ve `image_url` opsiyoneldir.

Kullanıcılar listede olmayan viskiyi uygulama içinden de elle ekleyebilir (isim/ülke/bölge/stil); bu kayıtlar yalnızca o tarayıcıda tutulur.

## Görseller hakkında (önemli)

MVP bilinçli olarak **metin tabanlıdır**. Şişe görseli yoktur çünkü:

- Perakende sitelerinden görsel **scrape edilmez** ve **hotlink yapılmaz**.
- Görsel kaynağı eklenecekse net lisans/izin (örn. açık veri/API) gerekir.

İleride güvenli bir kaynak (ör. Open Food Facts — açık veri, ama **atıf ve lisans şartlarına uyularak**) eklemek için `app.js` içindeki `ImageProvider` modülü hazır bırakıldı:

```js
const ImageProvider = {
  enabled: false,
  async getImage(whisky) { return null; } // burada url döndür
};
```

`enabled`'ı `true` yapıp `getImage`'i doldurman yeterli; render katmanı görsel destekleyecek şekilde genişletilebilir.

## Marka metnini / logoyu güncelleme

- **Marka adı & CTA:** `app.js` başındaki sabitler:
  ```js
  const BRAND = "hepsiviski.com";
  const CTA   = "Sen de kendi viski barını oluştur.";
  ```
- **Üst başlık (header) ve footer:** `index.html` içindeki `.brand-text` ve `.app-footer`.
- **Renkler:** `style.css` en üstteki `:root` değişkenleri (`--gold`, `--bg`, `--ink` …).
- **Logo glyph:** `index.html` içindeki `.brand-glyph` (⬡). Dilersen `<img src="logo.svg">` ile değiştir.

## Notlar

- Seçili bar `localStorage` (`benim-viski-barim:v1`) ile aynı tarayıcıda hatırlanır.
- Story görseli her zaman 1080×1920 üretilir; export `pixelRatio: 2` ile yüksek kalitelidir.
- Viski isimleri sayıya göre otomatik küçülür, alttaki istatistik alanı sabit kalır.
