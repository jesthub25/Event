# ⚔ Event — Otomatik 1v1 Turnuva

Paper/Spigot **1.20.1+** (1.20.x, 1.21.x) · Java 17 · Bağımlılık yok (WorldEdit/FAWE isteğe bağlı) · **Jestron**

## Akış

1. Event saatinden 60, 30, 10, 5 ve 1 dakika önce bütün oyunculara title ile hatırlatma yapılır (`hatirlatma-dakikalari`).
   Event her gün ayarlanan saatte (Europe/Istanbul) açılır. Katılım süresi varsayılan 5 dakikadır.
2. Oyuncu `/event` yazar. **Envanteri tamamen boş olmalıdır** (zırh ve sol el dahil). Boş değilse chat'te uyarılır.
3. Bekleme alanında eşya alınamaz, atılamaz, craft yapılamaz. Sistem dışından gelen eşyalar anında silinir.
4. Süre bitince oyuncular rastgele eşleşir. Boş odaların hepsi aynı anda doldurulur (1. oyuncu **Spawn1**, 2. oyuncu **Spawn2**), herkesin ekranında 3-2-1 sayılır ve maçlar **aynı anda** başlar.
5. Oda yetmeyenler bekler. Odaların **hepsi boşalınca** o turda oynamamış olanlar aralarında eşleşir ve yine aynı anda başlar. Tur böyle aşama aşama biter.
6. Turda tek kişi açıkta kalırsa, o turda **son ölen** oyuncuyla oynar. Kazanan devam eder, kaybeden elenir.
7. Kazananın kiti hemen silinir, bekleme alanına döner, sonraki maçta kit eksiksiz verilir. Kaybeden `/event sethub` noktasına gönderilir.
8. **Yarı final** (4 kişi): iki kaybeden bekleme alanında kalır ve **3.lük savaşı** yapar. Kazanan 3., kaybeden 4. olur.
9. **Final**: kazanan şampiyon, kaybeden 2. olur. Chat'te ilk 3 gösterilir (`1. Jestron (6 kill)`), ödüller verilir.
10. Kontenjan doluysa yeni katılım kabul edilmez.

Event sürerken alanda duran herkes **görünmezdir** (parçacık ve simge yok). Odaya giren, alandan çıkan ve event bitince herkes görünür olur. `bekleme-alani-gorunmez: false` ile kapanır.

Sadece `/event` ile katılanlar katılımcıdır. Alana başka yolla gelen biri (op dahil) eventte sayılmaz, katılımcılara vuramaz, onlardan hasar almaz.

## Kurulum

1. `/event oluştur 20:00`
2. Bekleme alanını seç (WorldEdit/FAWE wand ya da `/event wand`) → `/event alan oluştur 20:00 16` (16 = en fazla kişi, yazılmazsa sınırsız)
3. Alanın içinde dur → `/event setspawn 20:00`
4. Elenenlerin gideceği yerde dur → `/event sethub`
5. Odayı seç → `/event oda oluştur oda1 20:00`
6. Odanın içinde dur → `/event oda setspawn1 oda1`, sonra öbür uçta `/event oda setspawn2 oda1`
   (bloğun tam ortası kaydedilir, bakış yönü en yakın ana yöne hizalanır)
7. Kiti envanterine diz → `/event kit ayarla 20:00`
8. `/event liste` ile kontrol et, test için `/event başlat 20:00`

## Komutlar

| Komut | İş |
|---|---|
| `/event` · `/event ayril` | Katıl · ayrıl |
| `/event bilgi` · `/event gecmis` | Durum · son sonuçlar |
| `/event oluştur\|sil <saat>` | Event saati |
| `/event alan oluştur <saat> [maks]` · `/event alan sil <saat>` | Bekleme alanı + kontenjan |
| `/event maks <saat> <kişi>` | Kontenjanı değiştir (0 = sınırsız) |
| `/event setspawn [saat]` · `/event sethub` | Giriş noktası · çıkış noktası |
| `/event oda oluştur <isim> <saat>` | Oda (isimler benzersiz) |
| `/event oda setspawn1\|setspawn2 <oda>` | Oda spawnları (odanın içinde) |
| `/event oda sil <oda>` · `/event oda liste [saat]` | Sil · listele |
| `/event kit ayarla\|al\|sil <saat>` | Kit (slot slot) |
| `/event başlat <saat>` · `/event durdur` | Hemen aç · durdur |
| `/event wand` · `/event reload` | Seçim çubuğu · yenile |

Yetkiler: `event.use` (herkes), `event.admin` (op). Tüm argümanlarda tab tamamlama vardır, Türkçe karakterli ve karaktersiz yazım çalışır.

## RoseAC bağlantısı

RoseAC kuruluysa kendiliğinden bağlanır, ayar gerekmez. Oyuncu `/kontrol` ile (ya da menüden, Discord'dan) hile kontrolüne çekilince:

- Eventten anında çıkar, kiti silinir, kontrol alanına gider. Sıralamaya ve ödüllere girmez.
- Maçtaysa maç sayılmaz. Rakibi bekleme alanına döner: açıkta biri varsa onunla, yoksa turda son ölen oyuncuyla eşleşir; o da yoksa sonraki turu bekler.
- Finale kalmışsa boşalan yere 3.lük savaşının kazananı geçer. Final sırasında çekilirse rakibi şampiyon olur.
- Kontrol iptal edilirse odaya değil hub'a döner.
- RoseAC'nin iptal ettiği hileli vuruşlar maçta da işlemez.

## Koruma

- Kit eşyaları görünmez bir etiket taşır. Eventteyken oyundan çıkan (ya da sunucu çökünce içeride kalan) oyuncu girişte kiti silinip hub'a gönderilir.
- Maçta koyulan/kırılan bloklar, su, lav, ateş kaydedilir. Maç bitince oda birebir eski haline döner, yerdeki eşya/ok/xp temizlenir.
- Geri sayımda hareket, vuruş ve eşya kullanımı yoktur. Alandan ve odadan çıkılamaz, dışarı ışınlanılamaz.
- Eventte sandık açılamaz, sadece izinli komutlar kullanılabilir.
- Maç süre sınırı (`mac-max-sure`) dolunca canı yüksek olan kazanır.

## Performans

- Ayarlar ve mesajlar önbellekte tutulur; hareket, hasar ve blok olaylarında config okunmaz.
- Event yokken bütün dinleyiciler tek bir kontrolle çıkar.
- Zamanlama dakikada bir kontrol edilir, kit event başına bir kez hazırlanır.
- Dosyaya yazma arka planda tek bir thread'de yapılır, sunucu donmaz. Veritabanı yoktur.

## Derleme

```bash
mvn clean package   # target/Event-<sürüm>.jar
```

GitHub'a her push'ta eklenti Paper 1.20.1, 1.21.4 ve 1.21.11 sunucularında, gerçek RoseAC ve botlarla denenir (`test/`).
