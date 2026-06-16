import { Audio } from 'expo-av';

const SOUNDS = {
  mechanical: require('../assets/sounds/computer-mouse-click.mp3'),
  bubble: require('../assets/sounds/bubble-pop.mp3'),
  tink: require('../assets/sounds/tink.wav'),
};

const soundObjects: Record<string, Audio.Sound | null> = {
  mechanical: null,
  bubble: null,
  tink: null,
};

let preloadPromise: Promise<void> | null = null;

// ─── Sesleri Önceden Yükle (Düşük Gecikme İçin) ──────────
export async function preloadSounds(): Promise<void> {
  if (preloadPromise) {
    return preloadPromise;
  }
  preloadPromise = (async () => {
    try {
      // iOS'ta sessiz moddayken bile ses çıkmasını sağla
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playThroughEarpieceAndroid: false,
      });

      for (const key of Object.keys(SOUNDS) as Array<keyof typeof SOUNDS>) {
        if (!soundObjects[key]) {
          const { sound } = await Audio.Sound.createAsync(
            SOUNDS[key],
            { shouldPlay: false, volume: 0.8 }
          );
          soundObjects[key] = sound;
        }
      }
    } catch (error) {
      console.warn('Failed to preload sounds:', error);
      // Reset promise on failure so we can retry later
      preloadPromise = null;
    }
  })();
  return preloadPromise;
}

// ─── Seçilen Klik Sesini Çal ───────────────────────────
export async function playClickSound(soundType: 'mechanical' | 'bubble' | 'tink') {
  try {
    const sound = soundObjects[soundType];
    if (sound) {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        // Zaten oynatılıyorsa başa sar ve oynat
        await sound.stopAsync();
        await sound.playAsync();
      }
    } else {
      // Yüklenmediyse anlık yükle ve oynat
      const { sound: newSound } = await Audio.Sound.createAsync(
        SOUNDS[soundType],
        { shouldPlay: true, volume: 0.8 }
      );
      soundObjects[soundType] = newSound;
    }
  } catch (error) {
    console.warn('Error playing sound:', error);
  }
}

// ─── Bellek Temizliği İçin Sesleri Kapat ─────────────
export async function unloadSounds() {
  preloadPromise = null;
  for (const key of Object.keys(soundObjects)) {
    const sound = soundObjects[key];
    if (sound) {
      try {
        await sound.unloadAsync();
      } catch (e) {
        // ignore
      }
      soundObjects[key] = null;
    }
  }
}
