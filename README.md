# WarriorsArena — Dövüş Hissi Prototipi

Telefonda oynanan 1v1 kılıç dövüşü oyununun **his prototipi**: bota karşı.
Tasarım belgesindeki 2. aşamanın ("His prototipi") web sürümü. Amaç, vuruş,
kaçış ve kamera hissini Unity'ye geçmeden önce telefonda test edip doğru
değerleri bulmak.

**Kapı (geçiş kriteri):** Grafik olmadan bile 10 kişiden çoğu "vuruş güzel
hissettiriyor" diyor.

## Çalıştırma

Kurulum gerekmez. Statik dosyalar:

```bash
python3 -m http.server 8000   # sonra http://localhost:8000
```

Tek dosyalık sürüm (paylaşmak için): `python3 tools/build_single.py` → `dist/warriorsarena.html`

## Yayınlama ve Android

- **Netlify:** depoyu Netlify'a bağla (ayarlar `netlify.toml` içinde, derleme adımı yok).
- **APK / Google Play:** yayınlanan adresi PWABuilder'a ver (manifest + ikonlar + service worker hazır).

## Kontroller

| Dokunmatik | Klavye | Ne yapar |
|---|---|---|
| Sol yarı | WASD / oklar | Hareket (dinamik joystick) |
| SALDIR (dokun) | J | Anında hafif saldırı; art arda dokun: 3'lü kombo |
| SALDIR (basılı tut) | K | Hafif saldırının ardından ağır saldırı: dar açı, sert, yere serer |
| KALKAN | E | Kalkan Darbesi: savunmayı ve savuşturmayı kırar, sersemletir (6 sn bekleme) |
| KAÇ | Boşluk / L | Kaçış (3 hak, 1,5 sn'de bir dolar) |
| SAVUŞ | O | Savuşturma (parry) |
| ULTİ | U | Ulti, çubuk dolunca |
| ⚙ | Esc | Ayarlar / duraklat |

## Mekanikler

- **Üç kaçış seviyesi:** saldırı aktif olmadan ≤120 ms önce *mükemmel* (yavaşlama + karşı saldırı penceresi),
  ≤250 ms önce *kıl payı* (ıslık sesi, kamera savrulması), daha erken *normal*.
- **Azalan ödül:** 5 sn içinde tekrarlanan mükemmel kaçışta yavaşlama ve pencere kısalır.
- **Savuşturma:** 150 ms pencere; boşa basılırsa 350 ms savunmasız.
- **Karşı saldırı:** +%25 hasar, en az 18 kare hitstop.
- **Girdi tamponu:** 150 ms.
- **Geri dönüş:** can %25 altındayken ulti 1,3 kat hızlı dolar (hasar artışı yok).
- **Kılıç çarpışması:** rakip hazırlanırken erken vurursan *karşı saldırı*, tam vuruş anına (son 150 ms) denk getirirsen *çarpışma*: hasar yok, ikisi de geri seker. Bot bazen senin saldırına karşılık verir ve çarpışmadan sonra tekrar saldırır. 1,4 sn içinde 3 çarpışma = **KILIÇ FIRTINASI** (ağır çekim, ikisine ulti).
- **Yön takibi ve isabet açısı:** karakterler rakibe anında dönmez; saldırı başlayınca dönüş yavaşlar. Yatay savuruş geniş, dikey/ağır saldırı dar açılıdır: yana kayarak ıskalatılabilir ("yandan sıyrıldın"). Iskalanan saldırının toparlanması uzar.
- **Taş-kağıt-makas:** saldırı → savuşturmaya yenilir; savuşturma → Kalkan Darbesi'ne yenilir; Kalkan Darbesi → hazırlığında vurulursa karşı saldırı yer.
- **Bot:** bazen savuşturur, Kalkan Darbesi ve ulti kullanır (mor uyarı = savuşturulamaz).
- **Ulti kaçışı:** ulti 0,45 sn hazırlıkla başlar; vurmadan en fazla 130 ms önce kaçan kurtulur, kullanan 1,3 sn sendeler. Bot senin ultinden %15 olasılıkla kaçar.
- **Yere düşme:** ağır vuruşlar rakibi yere serer; kalkarken kısa yenilmezlik.
- **Vuruş etkisi:** karşı saldırıda kamera yakınlaşması, ağır vuruş ve karşı saldırıda anime hız çizgileri, kaçış ve atılmada toz, büyük anlarda seyirci sesi.
- **Raund süresi:** 60 sn. Son 10 saniyede hareket 2 kat, saldırı/kaçış 1,4 kat hızlanır (`TUNING.round`). Süre biterse canı fazla olan kazanır, eşitse berabere.
- **Müzik:** davul ritmi; can %25 altı / son raund / son 10 saniyede tempo artar.
- **Zorluk:** Kolay / Normal / Zor (`TUNING.difficulty`): bot hazırlık süresi, tepki olasılıkları, karar hızı, hasar.
- **Bitiriş sahnesi:** son raundda alçak kamera, ağır çekim, sinema şeritleri, ZAFER.

## Değer ayarlama (tuning)

Bütün sayılar `src/tuning.js` içinde. Oyunda ⚙ → *Dövüş hissi değerleri* kaydırıcılarıyla
telefonda canlı değiştirilebilir (tarayıcıda saklanır). *Geliştirici bilgisi* açılınca FPS ve son
kaçışın kaç ms önce basıldığı görünür. *Değerleri kopyala* bütün ayarları JSON olarak verir.

**Unity'ye geçiş:** `TUNING` nesnesi birebir bir ScriptableObject'e (`CombatTuning`) dönüşür.
Süreler saniye, `hs` değerleri 60 FPS karesidir.

## Görünüm

- **Karakterler:** hücre gölgeli (cel-shading) çizim, mürekkep kontur; dirsek/diz eklemli kollar ve bacaklar,
  omuzluklar, etek plakaları, kemer tokası, dalgalanan pelerin. Oyuncu: kızıl pelerin ve alın bandı;
  bot: boynuzlu miğferli Kara Şövalye, parlayan gözler (saldırı hazırlığında güçlenir).
- **Kılıç:** kabza, balçak, topuz, oluklu ve kenarı parlayan bıçak; vuruş anında savuruş izi (smear),
  karşı saldırı ve ulti sırasında kılıç parlar.
- **Vuruş anları:** yıldız patlaması, vurulanın üstünde kesik izi, çift katmanlı kıvılcımlar,
  eğimli hasar sayıları (KARŞI / AĞIR etiketi). Kılıç izleri incelen hilal biçiminde süpürülür.
- **Animasyon gerçekçiliği:** darbe hangi yönden geldiyse karakter o yöne savrulup toparlanır; dikey ve
  ağır darbede dizler bükülür; yere düşüş ve ölüm darbenin yönüne olur. Saldırıda ağırlık aktarımı: hazırlıkta
  savuruşun başladığı yana yüklenir, vuruşta öbür yana devrilir; ağır saldırıda çömelip gerilir.
  Kılıç çarpışmasında iki kılıç havada kilitlenip titrer, sonra ikisi de geri seker.
  Arkadan görülen oyuncunun savuruşu gövdenin önünden (kameradan uzakta) geçer.
- **Arena:** ortada sıcak ışık, meşalelerin altında ışık havuzları, havada süzülen toz, kenar karartması.
- **Arayüz:** eğimli can çubukları ve isim plakaları, kalkan biçimli süre rozeti, ikonlu butonlar,
  Cinzel (başlıklar) ve Rajdhani (arayüz) yazı tipleri; yazı tipi yüklenemezse sistem yazı tipi kullanılır.

## Performans

- Ekran çözünürlüğü en fazla 2x.
- **Otomatik grafik:** dövüş sırasında 3 saniye üst üste 48 FPS altı ölçülürse düşük grafiğe geçer
  (1x çözünürlük, sade meşaleler, az seyirci; karakter gölgeleri, ışık havuzları ve toz kapanır).
- Uygulama arka plana alınınca oyun duraklar.

## Dosyalar

```
index.html            sayfa ve arayüz
src/tuning.js         bütün dövüş değerleri (tek kaynak)
src/game.js           oyun döngüsü, dövüş, bot, kamera, çizim, ses
src/style.css         butonlar ve menüler
sw.js, manifest.webmanifest, icons/   PWA (çevrimdışı + kurulabilir)
tools/                ikon üretici, tek dosya derleyici
```
