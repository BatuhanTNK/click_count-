# Android Build Kılavuzu — Click & Count

> **Bu dosya AI ajanları (Copilot, Gemini, Claude vb.) için referans dökümanıdır.**
> Build yapılandırması değiştirilmeden önce mutlaka bu dosya okunmalıdır.

---

## Proje Bilgileri

| Özellik | Değer |
|---------|-------|
| **Proje Adı** | click-and-count |
| **Framework** | React Native (Expo SDK 54) |
| **React Native Sürümü** | 0.81.5 |
| **Yeni Mimari (New Architecture)** | ✅ Aktif (`newArchEnabled=true`) |
| **JS Motoru** | Hermes |
| **Paket Yöneticisi** | npm |
| **Android Build Sistemi** | Gradle 8.14.x |

---

## ⚠️ Kritik Yapılandırma: CPU Mimarisi

### Geliştirme Ortamı (Emülatör)

Emülatör **x86_64** mimarisinde çalışmaktadır. `gradle.properties` dosyasında:

```properties
reactNativeArchitectures=x86_64
```

> [!CAUTION]
> Bu ayar **sadece emülatör geliştirme** içindir. Bu değer 4 mimariden 1'e düşürülerek C++ derleme süresi ~%75 azaltılmıştır.

### Release APK / Google Play İçin

Release APK oluşturulmadan önce `android/gradle.properties` dosyasında mimari ayarı tüm platformları kapsayacak şekilde değiştirilmelidir:

```properties
reactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
```

Veya CLI üzerinden geçici olarak override edilebilir:

```bash
./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
```

---

## Gradle Build Optimizasyonları

`android/gradle.properties` dosyasında aşağıdaki optimizasyonlar aktiftir:

| Ayar | Değer | Açıklama |
|------|-------|----------|
| `org.gradle.jvmargs` | `-Xmx2048m -XX:MaxMetaspaceSize=512m` | JVM bellek limitleri |
| `org.gradle.parallel` | `true` | Modüller paralel derlenir |
| `org.gradle.caching` | `true` | Build cache aktif — tekrar eden build'ler hızlanır |
| `hermesEnabled` | `true` | Hermes JS motoru (daha hızlı başlatma) |
| `newArchEnabled` | `true` | Yeni mimari aktif (Fabric + TurboModules) |

### ❌ Kullanılmaması Gereken Ayarlar

| Ayar | Neden Kullanılmamalı |
|------|---------------------|
| `org.gradle.configuration-cache=true` | Expo projeleri Gradle konfigürasyon aşamasında `node` komutları çalıştırır. Configuration cache bu yapıyla **uyumsuz** olup build hatasına neden olur. |

---

## Build Komutları

### Geliştirme (Emülatör)

```bash
# İlk çalıştırma veya native değişiklik sonrası
npm run android
# veya
npx expo run:android

# JS-only değişiklikler için (native rebuild gerektirmez)
npx expo start --dev-client
```

### Temiz Build

```bash
cd android
./gradlew clean
cd ..
npm run android
```

### Release APK

```bash
cd android
./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64
```

---

## Yavaş Build Sorunlarını Giderme

Build'in uzun sürmesinin başlıca nedenleri:

1. **Çoklu mimari derleme** — `reactNativeArchitectures` 4 mimari içeriyorsa C++ kodu 4 kez derlenir. Emülatörde sadece `x86_64` yeterlidir.
2. **Yeni mimari (New Arch)** — `newArchEnabled=true` olduğunda C++ kodu (Fabric, TurboModules) derlenir. Bu ilk build'de uzun sürer ama cache'lendikten sonra hızlanır.
3. **Clean build gereksiz yapılması** — `gradlew clean` sadece native bağımlılık değiştiğinde yapılmalıdır, her build'den önce yapılmamalıdır.
4. **`node_modules` değişiklikleri** — `npm install` sonrası native modüller değiştiğinde rebuild tetiklenir.

### İpuçları

- JS-only değişikliklerde `expo start --dev-client` kullanın, native rebuild tetiklemeyin
- `gradlew clean` sadece gerektiğinde çalıştırın
- Build cache'i silmeyin (`android/.gradle` ve `android/app/build` klasörleri)

---

## Dosya Yapısı

```
android/
├── gradle.properties    ← CPU mimarisi ve Gradle ayarları BURADA
├── build.gradle         ← Root Gradle konfigürasyonu
├── app/
│   └── build.gradle     ← Uygulama seviyesi Gradle (namespace, sdk, dependencies)
├── .gradle/             ← Gradle cache (SİLMEYİN)
└── gradlew.bat          ← Windows Gradle wrapper
```

---

## Native Bağımlılıklar (C++ Derleme Gerektiren)

Bu paketler native C++ kodu içerir ve değiştirildiğinde/güncellendiğinde rebuild gerektirir:

- `react-native-reanimated`
- `react-native-gesture-handler`
- `react-native-screens`
- `react-native-worklets`
- `expo-modules-core`
- `react-native-google-mobile-ads`

---

*Son güncelleme: 2026-06-22*
