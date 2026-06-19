# 📝 Click & Count — Yapılacaklar Listesi (TODO)

Bu dosya, uygulamanıza eklenecek yeni özellikleri ve bu özelliklerin adım adım nasıl gerçekleştirileceğini listeleyen yol haritasıdır. Seçtiğiniz özellikleri sırayla ve adım adım uygulayacağız.

---

## 🗺️ Yol Haritası & Özellik Listesi

- [x] **1. Kategori/Grup Sistemi (Category/Group System)**
- [x] **2. Zamanlayıcı/Kronometre Modu (Timer/Stopwatch Mode)**
- [x] **3. Akıllı Hatırlatma Sistemi (Smart Reminder System)**
- [x] **4. Sayaç Şablonları (Counter Templates)**
- [x] **5. Sayaç Özel Arka Plan/Tema (Custom Counter Background/Theme)**
- [ ] **6. Gelişmiş Grafikler (Advanced Charts)**
- [ ] **7. Liderlik Tablosu (Leaderboard)**

---

## 🛠️ Detaylı Teknik Yol Haritası & Değişiklik Adımları

### 🏷️ 1. Kategori/Grup Sistemi
Sayaçları "Spor", "Alışkanlık", "İş" gibi kategorilere ayırma, filtreleme ve kategori bazlı istatistik alma.

* **Adımlar:**
  - [x] `types/index.ts` dosyasına `Category` interface'i (`id`, `name`, `icon`, `color`) ekle. `Counter` interface'ine `categoryId?: string` alanını dahil et.
  - [x] `store/counterStore.ts` içine default kategorileri (`[ { id: 'health', name: 'Sağlık', ... } ]`) ve kategori ekleme/silme action'larını yaz.
  - [x] `app/add-counter.tsx` ve `components/EditCounterModal.tsx` arayüzlerine kategori seçimi için yatay bir liste/dropdown yerleştir.
  - [x] `app/index.tsx` (Ana Sayfa) üst kısmına kategorilere göre filtreleme yapabilecek sekmeler (Tab Bar) ekle.
  - [x] `app/stats.tsx` ekranında kategori bazlı dağılım istatistiklerini göster.

---

### ⏱️ 2. Zamanlayıcı/Kronometre Modu
Sayaç başına manuel artırma dışında, geri sayım (Pomodoro vb.) veya kronometre ile zaman bazlı takip özelliği ekleme.

* **Adımlar:**
  - [x] `types/index.ts` dosyasına `mode: 'manual' | 'timer' | 'stopwatch'`, `timerDuration?: number` (saniye cinsinden) ve `elapsedTime?: number` alanlarını ekle.
  - [x] `app/counter/[id].tsx` (Sayaç Detay) ekranında eğer mod `timer` veya `stopwatch` ise dev tıklama alanını (BigClickArea) "Başlat / Durdur" butonuna dönüştür.
  - [x] React Native `setInterval` veya Reanimated Worklets kullanarak hassas zaman takibini sağla. Süre bittiğinde ses çal ve değeri artır.
  - [x] `app/add-counter.tsx` ekranında mod seçimi ve hedef süre belirleme arayüzünü (örn. 25 dk Pomodoro) oluştur.

---

### 🔔 3. Akıllı Hatırlatma Sistemi
Kullanılmayan `reminderTime` ve `reminderEnabled` alanlarını aktif hale getirerek sayaç bazlı yerel bildirimler (Local Notifications) gönderme.

* **Adımlar:**
  - [x] `utils/notificationManager.ts` dosyasını oluştur veya güncelle. `expo-notifications` kullanarak belirli saatlerde tekrarlayan bildirim planlama (`scheduleNotification`) ve iptal etme (`cancelNotification`) fonksiyonlarını ekle.
  - [x] `store/counterStore.ts` içindeki sayaç kaydetme ve güncelleme adımlarında, `reminderEnabled` aktifse bildirimi planla, pasifse veya sayaç silindiyse bildirimi temizle.
  - [x] `app/add-counter.tsx` ve `components/EditCounterModal.tsx` ekranlarına saat seçici (`DateTimePicker` veya şık bir özel modal saat seçici) ekle.

---

### 📦 4. Sayaç Şablonları
Kullanıcıların tek tıkla hızlıca hazır şablonlardan (Su İçme, Sigara Bırakma, Egzersiz, Kitap Okuma vb.) sayaç oluşturmasını sağlama.

* **Adımlar:**
  - [x] `utils/constants.ts` içine önceden tanımlanmış şablon nesnelerini (`TEMPLATES = [{ name: 'Su İç', icon: 'water', color: '#4A90D9', targetGoal: 8, step: 1 }]`) ekle.
  - [x] `app/add-counter.tsx` formunun en üstüne yatay kaydırılabilir "Şablonlar" listesi ekle.
  - [x] Bir şablona tıklandığında; isim, ikon, renk, step ve hedef gibi form alanlarının otomatik dolmasını sağla.

---

### 🎨 5. Sayaç Özel Arka Plan/Tema
Sayaç detay ekranını ve kartlarını daha premium göstermek için özel gradient veya görsel arka plan seçeneği sunma.

* **Adımlar:**
  - [x] `types/index.ts` dosyasına `backgroundType: 'color' | 'gradient'`, `gradientColors?: string[]` alanlarını ekle.
  - [x] `components/ColorPicker.tsx` bileşenini gradient seçeneklerini de (örn: Sunset, Neon, Ocean vb. çift renk geçişleri) destekleyecek şekilde güncelle.
  - [x] `app/counter/[id].tsx` ekranının arka planını `expo-linear-gradient` kullanarak seçilen gradient renklerine göre renklendir.
  - [x] `components/CounterCard.tsx` kart görünümlerine hafif gradient arka plan desteği ekle.

---

### 📊 6. Gelişmiş Grafikler
Mevcut istatistik ekranını daha detaylı analizler ve görsel grafikler ile genişletme.

* **Adımlar:**
  - [ ] Haftalık aktivitenin yanı sıra aylık ve yıllık trendleri gösteren sütun/çizgi grafikleri ekle.
  - [ ] Sayaçların toplam tıklamalara oranını gösteren bir pasta grafik (Pie Chart) yerleştir (Hangi sayaç daha aktif?).
  - [ ] İki sayacı yan yana karşılaştıran çizgi grafik görünümü tasarla.

---

### 🏆 7. Liderlik Tablosu (Leaderboard)
Kullanıcıların anonim olarak diğer dünya genelindeki kullanıcılarla en yüksek streak veya toplam tıklama skorlarını yarıştırabilmesi.

* **Adımlar:**
  - [ ] Firebase Firestore veya özel bir REST API kullanarak basit bir veri tabanı bağlantısı kur.
  - [ ] Ayarlar ekranında kullanıcıya benzersiz bir "Anonim Takma Ad" oluşturma seçeneği sun.
  - [ ] Günlük/Haftalık olarak kullanıcının toplam skorunu veya streak değerini buluta gönder.
  - [ ] Yeni bir `app/leaderboard.tsx` ekranı oluşturarak en yüksek ilk 50 kullanıcıyı listeleyen şık bir liderlik tablosu sun.

---

> **💡 Nasıl İlerleyeceğiz?**
>
> Bir sonraki adımda bu özelliklerden hangisiyle başlamak istediğinizi belirtin. Seçtiğiniz özellik için detaylı bir kodlama planı hazırlayıp adım adım kodları yazmaya başlayacağız.
