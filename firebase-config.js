// ============================================================
//  KONFIGURASI FIREBASE
// ============================================================

export const CONFIG = {
  apiKey: "AIzaSyB_7DNlQBHN6mxDjEdpJMTylL0TgQe9VV4",
  authDomain: "timetracker-63e72.firebaseapp.com",
  projectId: "timetracker-63e72",
  storageBucket: "timetracker-63e72.firebasestorage.app",
  messagingSenderId: "1058502481588",
  appId: "1:1058502481588:web:39991fce441d35399329e1"
};

// Versi library Firebase (dikunci supaya tidak berubah sendiri).
export const SDK = '12.19.0';

// Hanya untuk pengujian dengan emulator lokal. Biarkan null.
export const EMULATOR = null;

// Alamat Cloudflare Worker (folder worker/) yang mengabari HP saat ada perubahan. Kosong = dimatikan.
export const PUSH_URL = 'https://time-tracker.falapps001.workers.dev/';
