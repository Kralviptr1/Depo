'use strict';
/*
 * WarriorsArena — DÖVÜŞ AYARLARI (tek kaynak)
 *
 * Oyunun "hissini" belirleyen bütün sayılar burada. Kodun geri kalanı bu
 * değerleri okur; dengeleme için sadece bu dosya değişir.
 * Unity'ye geçişte bu nesne birebir bir ScriptableObject'e (veya sunucu
 * ayarına) dönüştürülür. Süreler saniye, hitstop değerleri 60 FPS karesidir.
 *
 * Oyun içindeki AYARLAR > "Değerleri kopyala" butonu, o anki değerleri JSON
 * olarak panoya kopyalar.
 */
const TUNING = {
  // ---- Saldırılar ----
  // wind: hazırlık (rakibin görüp tepki verdiği an), act: aktif kareler,
  // rec: toparlanma (saldıranın savunmasız olduğu an).
  // hs: hitstop (kare), kb: geri itme, lunge: atılma hızı, lvl: vuruş ağırlığı (1-3)
  // arc: isabet açısının yarısı (radyan). Yatay savuruş (h) geniş alanı süpürür;
  // dikey (v) dardır, yana kayarak boşa çıkarılabilir.
  // stun: vurulanı sersemletme süresi, guardBreak: savunmayı ve savuşturmayı kırar.
  attacks: {
    p1: { wind: .07, act: .09, rec: .17, dmg: 6,  range: 1.95, kb: 1.6, hs: 5,  lvl: 1, lunge: 2.6, swing: 'h',  arc: 1.15 },
    p2: { wind: .07, act: .09, rec: .19, dmg: 6,  range: 1.95, kb: 1.6, hs: 5,  lvl: 1, lunge: 2.6, swing: 'hr', arc: 1.15 },
    p3: { wind: .11, act: .10, rec: .32, dmg: 11, range: 2.15, kb: 5.5, hs: 15, lvl: 2, lunge: 3.6, swing: 'd',  arc: 0.8  }, // kombo bitirici
    ph: { wind: .30, act: .12, rec: .38, dmg: 18, range: 2.35, kb: 7.5, hs: 12, lvl: 3, lunge: 5,   swing: 'v',  arc: 0.45 }, // ağır: SALDIR'a basılı tut
    ps: { wind: .14, act: .12, rec: .36, dmg: 7,  range: 2.2,  kb: 6,   hs: 12, lvl: 2, lunge: 9,   swing: 'd',  arc: 0.75, stun: 0.9, guardBreak: true }, // Kalkan Darbesi
    b1: { wind: .44, act: .10, rec: .38, dmg: 8,  range: 2.05, kb: 3,   hs: 6,  lvl: 1, lunge: 3.2, swing: 'h',  arc: 1.15 },
    b2: { wind: .32, act: .10, rec: .48, dmg: 8,  range: 2.05, kb: 3,   hs: 6,  lvl: 1, lunge: 3.2, swing: 'hr', arc: 1.15 },
    bh: { wind: .78, act: .14, rec: .62, dmg: 17, range: 2.7,  kb: 8,   hs: 12, lvl: 3, lunge: 7,   swing: 'v',  arc: 0.45 },
    bs: { wind: .46, act: .12, rec: .50, dmg: 7,  range: 2.2,  kb: 6,   hs: 12, lvl: 2, lunge: 9,   swing: 'd',  arc: 0.75, stun: 0.8, guardBreak: true }
  },

  // ---- Yön takibi (radyan/saniye) ----
  // Karakter rakibe anında dönmez. Saldırı başlayınca dönüş yavaşlar,
  // vuruş anında neredeyse kilitlenir: yana kayan rakip ıskalatılabilir.
  turn: { free: 12, wind: 1.8, active: 0.5, other: 6 },

  // ---- Kılıç çarpışması ----
  // İki saldırı aynı anda buluşursa kılıçlar çarpışır, hasar olmaz.
  clash: {
    windGrace: 0.06,       // rakibin vuruşuna bu kadar kala gelen saldırı da çarpışır
    hitstop: 10,
    push: 4,
    evenStagger: 0.3,      // eşit ağırlıkta ikisi de bu kadar sendeler
    loserStagger: 0.6      // hafif saldırı ağıra çarparsa daha uzun sendeler
  },

  // ---- Yetenek: Kalkan Darbesi (Savaşçı Skill 1) ----
  skill: { cooldown: 6 },

  // ---- Vuruş hissi ----
  hit: {
    counterMult: 1.25,     // karşı saldırı hasar çarpanı (belge: +%25)
    counterHitstop: 18,    // karşı saldırıda en az bu kadar kare donma (belge: 16-20)
    maxHitstop: 20,        // 20 kareyi aşan donma hata gibi hissettirir
    flashTime: 2 / 60,     // vurulan karakterin beyaz parlama süresi (2 kare)
    impactFrame: 0.06,     // ağır vuruşta siyah-beyaz "darbe karesi" süresi
    shakePerLevel: 5,
    vibratePerLevel: 12
  },

  // ---- Kaçış ----
  dodge: {
    duration: 0.30,        // kaçış hareketinin süresi
    invuln: 0.24,          // yenilmezlik süresi
    speed: 11,
    perfectWindow: 0.12,   // saldırı aktif olmadan en fazla bu kadar önce basıldıysa: MÜKEMMEL
    nearWindow: 0.25,      // en fazla bu kadar önce basıldıysa: KIL PAYI
    extraReach: 1.3,       // saldırının menzilinden bu kadar uzakta olan kaçış da sayılır
    staminaMax: 3,         // belge: 3 hak
    staminaRegen: 1.5,     // belge: 1,5 saniyede bir dolar
    nearUlt: 6             // kıl payı kaçışın ulti çubuğuna katkısı
  },

  // ---- Mükemmel kaçınma ödülü ----
  perfect: {
    slowTime: 0.65,        // görsel yavaşlama süresi (gerçek saniye)
    slowScale: 0.22,       // yavaşlama sırasında oyun hızı
    counterWindow: 1.7,    // karşı saldırı penceresi
    attackerStagger: 1.05, // saldıranın sendeleme süresi
    ultGain: 20,
    // Arka arkaya mükemmel kaçınmada ödül azalır (spam önlemi)
    repeatWindow: 5,       // bu kadar saniye içinde tekrar edilirse
    repeatFalloff: 0.6,    // ödül süreleri bu oranla çarpılır (her tekrarda)
    minFactor: 0.4
  },

  // ---- Savuşturma (parry) ----
  parry: {
    window: 0.15,          // basıldıktan sonra saldırıyı karşılayan süre
    whiff: 0.35,           // boşa basılırsa savunmasız kalınan süre
    attackerStagger: 0.85,
    counterWindow: 1.2,
    ultGain: 15,
    cooldown: 0.5
  },

  // ---- Girdi ----
  input: {
    buffer: 0.15,          // belge: bir hareket bitmeden 0,15 sn önce basılan komut kaybolmaz
    holdHeavy: 0.22,       // SALDIR bu kadar basılı tutulursa ağır saldırı olur
    moveSpeed: 4.4,
    whiffRec: 0.12         // ıskalanan saldırıya eklenen toparlanma (boşa sallamanın bedeli)
  },

  // ---- Geri dönüş (comeback) ----
  comeback: {
    hpThreshold: 25,       // canı bunun altına düşünce
    ultMult: 1.3           // ulti çubuğu bu kadar hızlı dolar (hasar artışı YOK)
  },

  // ---- Bot ----
  bot: {
    guardAfterHits: 3,     // art arda bu kadar vuruş yiyince savunmaya geçebilir
    guardChance: 0.65,
    guardTime: 0.75,
    dodgeOnHeavy: 0.38,
    dodgeOnLight: 0.15,
    parryChance: 0.12,     // senin saldırını savuşturmayı deneme olasılığı
    skillChance: 0.14,
    skillCd: 7
  },

  // ---- Ulti ----
  // Ulti kısa bir hazırlık hareketiyle başlar. Hazırlığın sonuna en fazla
  // dodgeWindow kala kaçan usta oyuncu kurtulur; ulti boşa gider.
  ult: {
    wind: 0.45,
    dodgeWindow: 0.13,
    whiffStagger: 1.3,     // boşa giden ultiden sonra kullananın sendeleme süresi
    range: 7.5,
    botEvadeChance: 0.15,  // botun senin ultinden kaçma olasılığı (nadiren)
    botUseChance: 0.5
  },

  // ---- Bitiriş sahnesi ----
  finish: {
    koTime: 2.5,           // normal raund nakavtı
    killcamTime: 3.4,      // son raund bitirişi
    killcamSlow: 0.12
  }
};
