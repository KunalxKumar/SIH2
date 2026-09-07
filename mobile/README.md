# WeatherGPT Mobile — Native iOS & Android Application

A high-performance, native React Native mobile application for **WeatherGPT — Disaster Intelligence & Meteorological Risk Platform**, built from the ground up with **Expo SDK 57** and **React Native 0.86**.

---

## Key Features

1. **Native Performance (60–120 FPS)**:
   - Zero web browser overhead or hydration delays.
   - Fluid native gestures, pull-to-refresh, bottom navigation, and modal sheets.
   - Built-in subtle tactile haptics (`expo-haptics`).

2. **Hardware-Accelerated Native Integrations**:
   - **Native Location (`expo-location`)**: Instant GPS coordinate acquisition.
   - **Native Voice Dialect Engine (`src/utils/audio.js`)**: Real-time dialect capture and Himalayan voice queries optimized for Expo Go and bare React Native.

3. **1-Tap Fail-Safe Onboarding**:
   - Prominent 1-tap **"Enter WeatherGPT Dashboard"** button (0 delay).
   - 4 localized dialect chips (**हिन्दी**, **English**, **गढ़वाली**, **कुमाऊँनी**).
   - Voice dialect detector with automated fallback so you are never blocked.

4. **Comprehensive Disaster Intelligence**:
   - **Overview**: Real-time temperature, humidity, wind gusts, atmospheric pressure, and official IMD warnings.
   - **Risk Map & Highway Corridors**: Char Dham highway arteries (**NH-58 Badrinath**, **NH-107 Kedarnath**, **NH-34 Gangotri**, **NH-66 Konkan**) with clearance status and interactive details.
   - **AI Advisor**: Multi-turn disaster advisory engine with real-time natural language progress scanner, prompt chips, and voice input.
   - **Agri Intel**: Terrace farming soil moisture, erosion vulnerability, and spraying windows.
   - **Settings**: Switch operational persona (**Traveler**, **Farmer**, **Authority**, **Citizen**), change language, or customize the backend IP.

---

## How to Run on Your Mobile Phone

### Step 1: Install Expo Go
- **Android**: Install [Expo Go from Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent).
- **iPhone**: Install [Expo Go from Apple App Store](https://apps.apple.com/app/expo-go/id982107779).

### Step 2: Start the Expo Development Server
In your terminal, navigate to the `mobile` directory and run:

```bash
cd D:\weathergpt\mobile
npm start
```

### Step 3: Connect Your Phone
1. Ensure your phone is connected to the same Wi-Fi network (`192.168.29.x`).
2. Open **Expo Go** on Android (or the **Camera app** on iPhone).
3. Scan the QR code displayed in your terminal.
4. The native WeatherGPT app will load directly on your phone with native performance!
