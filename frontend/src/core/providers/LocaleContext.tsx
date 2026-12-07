'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type AppLocale = 'en' | 'id';

const STORAGE_KEY = 'noteflow.locale';

const DICTIONARY = {
  en: {
    // Workspace header
    captureStudio: 'Capture Studio',
    meetingDocument: 'Meeting Document',
    workspaceSettings: 'Workspace Settings',
    liveCapture: 'Live Capture',
    noAsrModel: 'No ASR model',
    shortcutsTooltip: 'Keyboard shortcuts (Ctrl+/)',
    languageTooltip: 'Switch language (EN / ID)',

    // Navigation rail / sidebar
    navHome: 'Home',
    navMeetings: 'Meetings',
    navSettings: 'Settings',
    navImportAudio: 'Import audio',
    navSearchPlaceholder: 'Search transcripts',
    navSearchMeetings: 'Search meetings',
    navNotRecording: 'Not recording',
    navOpenSession: 'Open',
    navExpandSidebar: 'Expand sidebar',
    navCollapseSidebar: 'Collapse sidebar',
    navNoMeetings: 'No meetings yet. Start a recording and it will appear here.',
    navNoMatches: 'Nothing matches',
    navRenameMeeting: 'Rename meeting',
    navTitleLabel: 'Title',
    navCancel: 'Cancel',
    navSave: 'Save',
    navDeleteConfirm:
      'Delete this meeting? The recording, transcript, and summary are removed from this machine. This cannot be undone.',

    // Theme toggle
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    themePrefix: 'Theme',

    // Capture Studio empty & live states
    readyToCapture: 'Ready to record',
    readyToCaptureDesc:
      'Audio is transcribed locally on your machine. Start below or press',
    recordingPaused: 'Recording paused',
    recordingPausedDesc: 'Resume from the bar below to keep capturing.',
    listening: 'Listening',
    listeningDesc: 'Speech appears here a few seconds after it is spoken.',
    waitingForAudio: 'Waiting for audio',
    waitingForAudioDesc:
      'The microphone is open but has not sent audio yet. Bluetooth headsets can take a couple of seconds.',
    loadingMore: 'Loading more…',
    languageBtn: 'Language',
    copyTranscript: 'Copy transcript',

    // Recording controls
    startRecording: 'Start recording',
    stop: 'Stop',
    stopping: 'Stopping…',
    finalizingNotes: 'Finalizing notes…',
    pause: 'Pause',
    resume: 'Resume',

    // Settings page
    settings: 'Settings',
    appearance: 'Appearance',
    appearanceDesc: 'System follows your OS setting.',
    appLanguage: 'App Language',
    appLanguageDesc: 'Switch interface language between English and Bahasa Indonesia.',
    computeTitle: 'Hardware & GPU Acceleration',
    computeDesc:
      'Optimizes local AI summaries & built-in Gemma 4 (NVIDIA RTX, AMD Radeon RX, CPU threads, RAM budget). Whisper transcription uses build-time GPU acceleration.',
    computeModeLabel: 'Inference Engine',
    computeModeAuto: 'Auto (GPU + CPU)',
    computeModeGpu: 'Prefer GPU',
    computeModeCpu: 'CPU Only',
    computeThreadsLabel: 'CPU Thread Limit',
    computeThreadsAuto: 'Auto',
    computeRamLabel: 'RAM Budget',
    computeRamEco: 'Eco (50%)',
    computeRamBalanced: 'Balanced (60%)',
    computeRamPerf: 'Performance (75%)',
    computeSaved: 'Hardware optimization settings saved',
    computeSaveError: 'Failed to save compute settings',
    computeCores: 'cores',
    notificationsTitle: 'Notifications',
    notificationsDesc: 'Show a system notification when a recording starts and stops.',
    callNudgeTitle: 'Offer to record on calls',
    callNudgeDesc:
      'When something starts using your microphone and nothing is recording, show a small window offering to start. It will not appear over a full-screen call.',
    dataLocationTitle: 'Where your data lives',
    dataLocationDesc:
      'Everything stays on this machine. Recordings, the transcript database, and downloaded models are all in your application data directory.',
    meetingRecordingsLabel: 'Meeting recordings',
    openFolder: 'Open folder',
    modalDone: 'Done',
    modalDismiss: 'Dismiss',
    recordingStopped: 'Recording Stopped',
    transcriptionPerfWarning: 'Transcription Performance Warning',
    speechSetupRequired: 'Speech Recognition Setup Required',
    transcriptionModelSettings: 'Transcription Model Settings',
    showConfidence: 'Show Confidence Indicators',
    showConfidenceDesc: 'Display colored dots showing transcription confidence quality',
    tabGeneral: 'General',
    tabRecordings: 'Recordings',
    tabTranscription: 'Transcription',
    tabSummary: 'Summary',

    // Transcript & Summary Settings
    transcriptModelLabel: 'Transcription Engine',
    providerLocal: 'On-device (Real-time)',
    providerBuiltinAi: 'Built-in Gemma 4 (Audio + Summary)',
    autoSummaryTitle: 'Auto Summary',
    autoSummaryDesc: 'Generate a summary automatically when a recording stops.',
    summaryModelConfigTitle: 'Summary Model',
    summaryModelConfigDesc: 'Choose the local or cloud model used to write meeting summaries.',

    // Hardware recommender
    recommendedForPc: 'Recommended for this PC',
    bestMatch: 'Best match:',
    checkUpdates: 'Check updates',
    useRecommended: 'Use recommended',
    active: 'Active',
    multilingualId: 'Multilingual / ID',
    englishEu: 'English / EU',
    openTranscriptFolder: 'Models folder',
    openLlmFolder: 'LLM folder',

    // Live Hugging Face discovery
    hfDiscoveryTitle: 'Live Hugging Face GGUF Discovery',
    hfDiscoveryDesc:
      'Search live GGUF summary models on Hugging Face with automatic RAM-fit filtering.',
    browseHf: 'Browse Hugging Face',
    hideHub: 'Hide Hub',
    search: 'Search',
    fitsRam: 'Fits RAM',
    tooLarge: 'Too large',

    // About dialog
    aboutTagline: 'Meeting notes and summaries that stay on your machine.',
    aboutFactAudioTerm: 'Audio',
    aboutFactAudioDetail: 'Captured and mixed locally without volume loss',
    aboutFactSttTerm: 'Transcription',
    aboutFactSttDetail: 'transcribe.cpp with Eco, Balanced, and Workstation tiers',
    aboutFactHubTerm: 'Model Hub',
    aboutFactHubDetail: 'Browse Hugging Face and download GGUF models directly',
    aboutFactSummaryTerm: 'Summaries',
    aboutFactSummaryDetail: 'Local Gemma 4, Qwen 3.5, and LFM2.5 models, plus optional cloud providers',
    aboutFactStorageTerm: 'Storage',
    aboutFactStorageDetail: 'Local SQLite database and audio files you control',
    aboutCheckUpdates: 'Check for updates',
    aboutChecking: 'Checking…',
    aboutLatest: 'You are on the latest version',
    aboutUpdateError: 'Could not check for updates',
    aboutMaintainedBy: 'is developed and maintained by',
    aboutUnderLicense: 'under the GNU General Public License v3.0.',

    // Keyboard shortcuts modal
    shortcutsHeading: 'Keyboard Shortcuts',
    shortcutsSubtitle: 'Navigate NoteFlow and control recording without leaving the keyboard.',
    shortcutRecord: 'Start / stop recording',
    shortcutSearch: 'Search meetings',
    shortcutSidebar: 'Toggle sidebar rail',
    shortcutHome: 'Open Capture Studio',
    shortcutSettings: 'Open Settings',
    shortcutLanguage: 'Switch language (EN / ID)',
    shortcutTranscriptFolder: 'Open transcript models folder',
    shortcutLlmFolder: 'Open LLM summary models folder',
    shortcutHelp: 'Show keyboard shortcuts',
  },
  id: {
    // Workspace header
    captureStudio: 'Studio Rekaman',
    meetingDocument: 'Catatan Rapat',
    workspaceSettings: 'Pengaturan',
    liveCapture: 'Merekam',
    noAsrModel: 'Belum ada model ASR',
    shortcutsTooltip: 'Pintasan keyboard (Ctrl+/)',
    languageTooltip: 'Ganti bahasa (ID / EN)',

    // Navigation rail / sidebar
    navHome: 'Beranda',
    navMeetings: 'Daftar Rapat',
    navSettings: 'Pengaturan',
    navImportAudio: 'Impor audio',
    navSearchPlaceholder: 'Cari transkrip',
    navSearchMeetings: 'Cari catatan rapat',
    navNotRecording: 'Tidak merekam',
    navOpenSession: 'Buka',
    navExpandSidebar: 'Buka sidebar',
    navCollapseSidebar: 'Tutup sidebar',
    navNoMeetings: 'Belum ada rapat. Mulai rekam dan hasilnya akan muncul di sini.',
    navNoMatches: 'Tidak ada yang cocok dengan',
    navRenameMeeting: 'Ubah nama rapat',
    navTitleLabel: 'Judul',
    navCancel: 'Batal',
    navSave: 'Simpan',
    navDeleteConfirm:
      'Hapus rapat ini? Rekaman, transkrip, dan ringkasan akan dihapus permanen dari perangkat ini.',

    // Theme toggle
    themeLight: 'Terang',
    themeDark: 'Gelap',
    themeSystem: 'Sistem',
    themePrefix: 'Tema',

    // Capture Studio empty & live states
    readyToCapture: 'Siap merekam',
    readyToCaptureDesc:
      'Audio ditranskripsi secara lokal di perangkatmu. Mulai di bawah atau tekan',
    recordingPaused: 'Rekaman dijeda',
    recordingPausedDesc: 'Lanjutkan dari panel bawah untuk kembali merekam.',
    listening: 'Mendengarkan',
    listeningDesc: 'Teks ucapan akan muncul di sini beberapa detik setelah diucapkan.',
    waitingForAudio: 'Menunggu audio',
    waitingForAudioDesc:
      'Mikrofon aktif tetapi belum mengirim suara. Headset Bluetooth kadang butuh beberapa detik.',
    loadingMore: 'Memuat lainnya…',
    languageBtn: 'Bahasa',
    copyTranscript: 'Salin transkrip',

    // Recording controls
    startRecording: 'Mulai rekam',
    stop: 'Berhenti',
    stopping: 'Menghentikan…',
    finalizingNotes: 'Menyelesaikan catatan…',
    pause: 'Jeda',
    resume: 'Lanjutkan',

    // Settings page
    settings: 'Pengaturan',
    appearance: 'Tampilan',
    appearanceDesc: 'Sistem mengikuti pengaturan tema OS kamu.',
    appLanguage: 'Bahasa Aplikasi',
    appLanguageDesc: 'Ubah bahasa antarmuka antara Bahasa Indonesia dan English.',
    computeTitle: 'Akselerasi GPU & Optimasi Hardware',
    computeDesc:
      'Atur GPU NVIDIA RTX / AMD Radeon RX, thread CPU, dan batas RAM untuk ringkasan AI lokal & Gemma 4. Transkripsi Whisper memakai akselerasi GPU bawaan build.',
    computeModeLabel: 'Mode Pemrosesan',
    computeModeAuto: 'Otomatis (GPU + CPU)',
    computeModeGpu: 'Utamakan GPU',
    computeModeCpu: 'CPU Saja',
    computeThreadsLabel: 'Batas Thread CPU',
    computeThreadsAuto: 'Otomatis',
    computeRamLabel: 'Batas Pemakaian RAM',
    computeRamEco: 'Hemat (50%)',
    computeRamBalanced: 'Seimbang (60%)',
    computeRamPerf: 'Performa (75%)',
    computeSaved: 'Pengaturan optimasi hardware disimpan',
    computeSaveError: 'Gagal menyimpan pengaturan hardware',
    computeCores: 'core',
    notificationsTitle: 'Notifikasi',
    notificationsDesc: 'Tampilkan notifikasi sistem saat rekaman dimulai dan dihentikan.',
    callNudgeTitle: 'Tawarkan rekam saat ada panggilan',
    callNudgeDesc:
      'Saat ada aplikasi memakai mikrofon dan belum ada rekaman berjalan, tampilkan jendela kecil untuk menawarkan mulai rekam. Tidak muncul di atas panggilan layar penuh.',
    dataLocationTitle: 'Lokasi penyimpanan data',
    dataLocationDesc:
      'Semua data tetap di perangkat ini. Rekaman, database transkrip, dan model yang diunduh tersimpan di folder data aplikasi.',
    meetingRecordingsLabel: 'Rekaman rapat',
    openFolder: 'Buka folder',
    modalDone: 'Selesai',
    modalDismiss: 'Tutup',
    recordingStopped: 'Rekaman Dihentikan',
    transcriptionPerfWarning: 'Peringatan Performa Transkripsi',
    speechSetupRequired: 'Pengaturan Pengenalan Suara Diperlukan',
    transcriptionModelSettings: 'Pengaturan Model Transkripsi',
    showConfidence: 'Tampilkan Indikator Akurasi',
    showConfidenceDesc: 'Tampilkan titik warna untuk menandai tingkat keyakinan transkripsi',
    tabGeneral: 'Umum',
    tabRecordings: 'Rekaman',
    tabTranscription: 'Transkripsi',
    tabSummary: 'Ringkasan',

    // Transcript & Summary Settings
    transcriptModelLabel: 'Mesin Transkripsi',
    providerLocal: 'Lokal di Perangkat (Real-time)',
    providerBuiltinAi: 'Gemma 4 Bawaan (Audio + Ringkasan)',
    autoSummaryTitle: 'Ringkasan Otomatis',
    autoSummaryDesc: 'Buat ringkasan secara otomatis setiap kali rekaman selesai.',
    summaryModelConfigTitle: 'Model Ringkasan',
    summaryModelConfigDesc: 'Pilih model lokal atau cloud untuk menyusun ringkasan rapat.',

    // Hardware recommender
    recommendedForPc: 'Rekomendasi untuk PC ini',
    bestMatch: 'Paling cocok:',
    checkUpdates: 'Cek pembaruan',
    useRecommended: 'Pakai rekomendasi',
    active: 'Aktif',
    multilingualId: 'Multibahasa / ID',
    englishEu: 'Inggris / EU',
    openTranscriptFolder: 'Folder model ASR',
    openLlmFolder: 'Folder model LLM',

    // Live Hugging Face discovery
    hfDiscoveryTitle: 'Pencarian Live GGUF Hugging Face',
    hfDiscoveryDesc:
      'Cari model ringkasan GGUF terbaru langsung dari Hugging Face dengan filter otomatis batas RAM.',
    browseHf: 'Jelajahi Hugging Face',
    hideHub: 'Tutup Hub',
    search: 'Cari',
    fitsRam: 'Muat di RAM',
    tooLarge: 'Terlalu besar',

    // About dialog
    aboutTagline: 'Catatan rapat dan ringkasan yang sepenuhnya tersimpan di perangkatmu.',
    aboutFactAudioTerm: 'Audio',
    aboutFactAudioDetail: 'Direkam dan dicampur secara lokal tanpa menurunkan volume sistem',
    aboutFactSttTerm: 'Transkripsi',
    aboutFactSttDetail: 'transcribe.cpp dengan pilihan tier Eco, Balanced, dan Workstation',
    aboutFactHubTerm: 'Model Hub',
    aboutFactHubDetail: 'Cari dan unduh model GGUF langsung dari Hugging Face',
    aboutFactSummaryTerm: 'Ringkasan',
    aboutFactSummaryDetail: 'Model lokal Gemma 4, Qwen 3.5, dan LFM2.5, serta opsi provider cloud',
    aboutFactStorageTerm: 'Penyimpanan',
    aboutFactStorageDetail: 'Database SQLite lokal dan file audio sepenuhnya dalam kendalimu',
    aboutCheckUpdates: 'Cek pembaruan',
    aboutChecking: 'Memeriksa…',
    aboutLatest: 'Kamu sudah memakai versi terbaru',
    aboutUpdateError: 'Gagal memeriksa pembaruan',
    aboutMaintainedBy: 'dikembangkan dan dikelola oleh',
    aboutUnderLicense: 'di bawah lisensi GNU General Public License v3.0.',

    // Keyboard shortcuts modal
    shortcutsHeading: 'Pintasan Keyboard',
    shortcutsSubtitle: 'Navigasi NoteFlow dan kontrol rekaman lebih cepat langsung dari keyboard.',
    shortcutRecord: 'Mulai / hentikan rekaman',
    shortcutSearch: 'Cari catatan rapat',
    shortcutSidebar: 'Buka / tutup sidebar',
    shortcutHome: 'Buka Studio Rekaman',
    shortcutSettings: 'Buka Pengaturan',
    shortcutLanguage: 'Ganti bahasa (ID / EN)',
    shortcutTranscriptFolder: 'Buka folder model transkripsi',
    shortcutLlmFolder: 'Buka folder model LLM ringkasan',
    shortcutHelp: 'Tampilkan pintasan keyboard',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY.en;

interface LocaleContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'id') {
        setLocaleState(saved);
        document.documentElement.lang = saved;
        return;
      }
      if (navigator.language.toLowerCase().startsWith('id')) {
        setLocaleState('id');
        document.documentElement.lang = 'id';
      }
    } catch {
      // Ignore storage access errors in restricted webviews.
    }
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'id' : 'en');
  }, [locale, setLocale]);

  const t = useCallback(
    (key: TranslationKey) => DICTIONARY[locale][key] ?? DICTIONARY.en[key],
    [locale]
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale, toggleLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return ctx;
}
