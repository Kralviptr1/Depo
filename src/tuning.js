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
  attacks: {
    p1: { wind: .07, act: .09, rec: .17, dmg: 6,  range: 1.95, kb: 1.6, hs: 5,  lvl: 1, lunge: 2.6, swing: 'h'  },
    p2: { wind: .07, act: .09, rec: .19, dmg: 6,  range: 1.95, kb: 1.6, hs: 5,  lvl: 1, lunge: 2.6, swing: 'hr' },
    p3: { wind: .11, act: .10, rec: .32, dmg: 11, range: 2.15, kb: 5.5, hs: 15, lvl: 2, lunge: 3.6, swing: 'd'  }, // kombo bitirici
    ph: { wind: .30, act: .12, rec: .38, dmg: 18, range: 2.35, kb: 7.5, hs: 12, lvl: 3, lunge: 5,   swing: 'v'  }, // ağır
    b1: { wind: .44, act: .10, rec: .38, dmg: 8,  range: 2.05, kb: 3,   hs: 6,  lvl: 1, lunge: 3.2, swing: 'h'  },
    b2: { wind: .32, act: .10, rec: .48, dmg: 8,  range: 2.05, kb: 3,   hs: 6,  lvl: 1, lunge: 3.2, swing: 'hr' },
    bh: { wind: .78, act: .14, rec: .62, dmg: 17, range: 2.7,  kb: 8,   hs: 12, lvl: 3, lunge: 7,   swing: 'v'  }
  },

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
    moveSpeed: 4.4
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
    dodgeOnLight: 0.15
  },

  // ---- Bitiriş sahnesi ----
  finish: {
    koTime: 2.5,           // normal raund nakavtı
    killcamTime: 3.4,      // son raund bitirişi
    killcamSlow: 0.12
  }
};
