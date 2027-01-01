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
    micOn: 'Mic on',
    micMuted: 'Muted',
    muteMic: 'Mute microphone (Alt+M)',
    unmuteMic: 'Unmute microphone (Alt+M)',
    shortcutMuteMic: 'Mute / unmute microphone',
    shortcutAskMeetings: 'Search across all meetings',
    exportBtn: 'Export',
    exportMeeting: 'Export meeting notes & transcript',
    exportMarkdown: 'Markdown (.md)',
    exportTxt: 'Plain text (.txt)',
    exportSrt: 'Subtitles (.srt)',
    exportSuccess: 'Meeting exported',
    exportFailed: 'Export failed',
    quickNotes: 'Notes',
    quickNotesDesc: 'Jot down key points to prioritize in the AI summary',
    quickNotesAutoHint: 'Saved locally',
    quickNotesPlaceholder: 'Type quick bullet points during the meeting…',
    askTitle: 'Search Across Meetings',
    askDesc: 'Full-text search across every local transcript and summary (SQLite FTS5).',
    askPlaceholder: 'Search decisions, topics, names…',
    askTooltip: 'Search across all meetings (Ctrl+Shift+F)',
    askCopyContext: 'Copy excerpts',
    askCopied: 'Matching excerpts copied',
    askSearching: 'Searching…',
    askEmptyHint: 'Type keywords to search across all saved meetings.',
    askNoResults: 'No matching meetings found.',
    askSearchFailed: 'Search failed',
    askAiBtn: 'Ask AI',
    askAiThinking: 'Thinking…',
    askAiAnswerLabel: 'AI Answer',
    askCopyAnswer: 'Copy answer',
    askAnswerCopied: 'AI answer copied',
    askSourcesLabel: 'Sources',
    mcpTitle: 'AI Agent Access (MCP)',
    mcpDesc: 'Connect Claude Desktop, Cursor, or any MCP agent to your local meetings database.',
    mcpBundled: 'Bundled',
    mcpManualBuild: 'Build required',
    mcpAllowWriteLabel: 'Include write tools (--allow-write)',
    mcpAllowWriteDesc: 'Allow agents to rename meetings and speaker labels. Off keeps access strictly read-only.',
    mcpCopyPath: 'Copy path',
    mcpPathCopied: 'MCP binary path copied',
    mcpCopyConfig: 'Copy MCP JSON config',
    mcpConfigCopied: 'MCP config copied to clipboard',
    mcpCopyFailed: 'Failed to copy to clipboard',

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

    // Status overlays & Nudge
    finalizingTranscription: 'Finalizing transcription…',
    savingToMachine: 'Saving to this machine…',
    nudgeDefaultHeadline: 'A call may have started',
    nudgeNotRecording: 'NoteFlow is not recording.',
    nudgeNotNow: 'Not now',

    // Hardware profile presets
    hwProfileTitle: 'Hardware Optimization & Device Profiles',
    hwProfileAutoTuning: 'Auto-Tuning',
    hwProfileDesc: 'Pick a profile based on your laptop or PC specs to balance speed, accuracy, and battery.',
    hwProfileActive: 'Active',
    hwProfileApply: 'Apply Profile',

    // Recording settings & devices
    recSettingsTitle: 'Recording Settings',
    recSettingsDesc: 'Configure how your audio recordings are saved during meetings.',
    recAutoSaveTitle: 'Save Audio Recordings',
    recAutoSaveDesc: 'Automatically save audio files when recording stops',
    recSaveLocation: 'Save Location',
    recDefaultFolder: 'Default folder',
    recFileFormat: 'File Format:',
    recFileFormatDesc: 'Recordings are saved with timestamp:',
    recDisabledWarning: 'Audio recording is disabled. Enable "Save Audio Recordings" to keep meeting audio.',
    recStartNotifTitle: 'Recording Start Notification',
    recStartNotifDesc: 'Show reminder to inform participants when recording starts',
    recDefaultDevicesTitle: 'Default Audio Devices',
    recDefaultDevicesDesc: 'Set your preferred microphone and system audio devices for new recordings.',
    devMicrophone: 'Microphone',
    devSelectMicrophone: 'Select Microphone',
    devDefaultMicrophone: 'Default Microphone',
    devNoMicFound: 'No microphone devices found',
    devSystemAudio: 'System Audio',
    devSelectSystemAudio: 'Select System Audio',
    devDefaultSystemAudio: 'Default System Audio',
    devNoSystemFound: 'No system audio devices found',

    // Speaker labeling & Summary language
    speakerLabelTitle: 'Label speakers',
    speakerLabelDesc: 'After a recording, identify who spoke and label up to four speakers on the transcript.',
    speakerModelDownloaded: 'Speaker model downloaded.',
    speakerModelDownloadError: 'Could not download the speaker model:',
    sumLangTitle: 'Summary Language',
    sumLangDesc: 'Pin one language as the default for new meetings. Auto uses the dominant transcript language.',
    sumLangAddBtn: '+ Add language',
    sumLangHintDefault: 'click it again to unset. Max 5 quick-switch options.',
    sumLangHintNone: 'Click any language to set it as your default. Max 5 quick-switch options.',

    // Meeting details
    txCopy: 'Copy',
    txRecording: 'Recording',
    txRetranscribe: 'Retranscribe',
    txSpeakers: 'Speakers',
    txContextLabel: 'Context for the summary',
    txContextPlaceholder: 'Who was in the room, what the meeting was for, anything the model should know.',
    sumAutoLabel: 'Auto',

    // Summary Templates
    tplTitle: 'Summary Templates',
    tplNewBtn: 'New template',
    tplDesc: 'Each template defines the sections of a generated summary. Built-in templates can be edited and reset.',
    tplEdit: 'Edit',
    tplClose: 'Close',
    tplDuplicate: 'Duplicate',
    tplReset: 'Reset to default',
    tplDelete: 'Delete',
    tplName: 'Name',
    tplDescription: 'Description',
    tplSectionTitle: 'Section title',
    tplFormatParagraph: 'Paragraph',
    tplFormatList: 'List',
    tplFormatString: 'Single line',

    // Import & Retranscribe Dialogs
    dlgProcessingAudio: 'Processing audio…',
    dlgLanguage: 'Language',
    dlgSelectLanguage: 'Select language',
    dlgModel: 'Model',
    dlgSelectModel: 'Select model',
    dlgLoadingModels: 'Loading models…',
    dlgTryAgain: 'Try Again',
    impTitleDefault: 'Import Audio File',
    impTitleBusy: 'Importing Audio…',
    impTitleFail: 'Import Failed',
    impTitleDone: 'Import Complete',
    impDescDefault: 'Import an audio file to create a new meeting with transcripts',
    impDescFail: 'An error occurred during import',
    impMeetingTitle: 'Meeting Title',
    impMeetingTitlePlaceholder: 'Enter meeting title',
    impChooseOther: 'Choose Different File',
    impValidating: 'Validating…',
    impSelectFile: 'Select Audio File',
    impAdvanced: 'Advanced Options',
    impBtn: 'Import',
    impCancelled: 'Import cancelled',
    retTitleDefault: 'Retranscribe Meeting',
    retTitleBusy: 'Retranscribing…',
    retTitleFail: 'Retranscription Failed',
    retDescDefault: 'Re-process the audio with different language settings',
    retDescFail: 'An error occurred during retranscription',
    retChooseModel: 'Choose a transcription model',
    retStartBtn: 'Start Retranscription',
    retCancelled: 'Retranscription cancelled',

    // Update Dialog
    updAvailable: 'Update Available',
    updDownloading: 'Downloading Update',
    updError: 'Update Error',
    updDescDownloading: 'Downloading the latest version…',
    updDescError: 'An error occurred while updating',
    updCurrentVer: 'Current Version:',
    updNewVer: 'New Version:',
    updReleaseDate: 'Release Date:',
    updRestartHint: 'The app will restart automatically after installation',
    updLater: 'Later',
    updDownloadInstall: 'Download & Install',

    // Onboarding wizard
    onbWelcomeTitle: 'Welcome to NoteFlow',
    onbWelcomeDesc: 'Record. Transcribe. Summarize. All on your device.',
    onbFeatPrivacy: 'Your data never leaves your device',
    onbFeatSummary: 'Local meeting summaries and action items',
    onbFeatOffline: 'Works offline, no cloud required',
    onbGetStarted: 'Get Started',
    onbTakesTime: 'Takes less than 3 minutes',
    onbOverviewTitle: 'Setup Overview',
    onbOverviewDesc: 'NoteFlow needs to download local speech and summary models to run offline.',
    onbStep1Title: 'Step 1: Download Transcription Engine',
    onbStep2Title: 'Step 2: Download Summarization Engine',
    onbProviderTip: 'You can also pick external providers like OpenAI, Claude, or Ollama later in Settings.',
    onbLetsGo: "Let's Go",
    onbReportIssue: 'Report issues on GitHub',
    onbReadyTitle: 'Getting things ready',
    onbReadyDesc: 'You can start using NoteFlow after the Transcription Engine finishes downloading.',
    onbTxEngine: 'Transcription Engine',
    onbSumEngine: 'Summary Engine',
    onbWaiting: 'Waiting…',
    onbFailed: 'Failed',
    onbDownloadError: 'Download Error',
    onbContinueHintTitle: 'You can continue while this finishes',
    onbContinueHintDesc: 'Download will continue in the background.',
    onbContinue: 'Continue',
    onbPermTitle: 'Grant Permissions',
    onbPermDesc: 'NoteFlow needs access to your microphone and system audio to record meetings.',
    onbPermMicDesc: 'Required to capture your voice during meetings',
    onbPermSysDesc: 'Click Enable to grant Audio Capture permission',
    onbPermFinish: 'Finish Setup',
    onbPermLater: "I'll do this later",
    onbPermHint: "Recording won't work without permissions. You can grant them later in Settings.",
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
    micOn: 'Mic aktif',
    micMuted: 'Dibisukan',
    muteMic: 'Bisukan mikrofon (Alt+M)',
    unmuteMic: 'Aktifkan mikrofon (Alt+M)',
    shortcutMuteMic: 'Bisukan / aktifkan mikrofon',
    shortcutAskMeetings: 'Cari di seluruh rapat',
    exportBtn: 'Ekspor',
    exportMeeting: 'Ekspor catatan & transkrip rapat',
    exportMarkdown: 'Markdown (.md)',
    exportTxt: 'Teks polos (.txt)',
    exportSrt: 'Subtitle (.srt)',
    exportSuccess: 'Rapat berhasil diekspor',
    exportFailed: 'Ekspor gagal',
    quickNotes: 'Catatan',
    quickNotesDesc: 'Tulis poin penting untuk diprioritaskan saat bikin ringkasan AI',
    quickNotesAutoHint: 'Tersimpan lokal',
    quickNotesPlaceholder: 'Tulis catatan singkat selama rapat…',
    askTitle: 'Cari di Seluruh Rapat',
    askDesc: 'Pencarian cepat di semua transkrip dan ringkasan lokal (SQLite FTS5).',
    askPlaceholder: 'Cari keputusan, topik, atau nama…',
    askTooltip: 'Cari di seluruh rapat (Ctrl+Shift+F)',
    askCopyContext: 'Salin kutipan',
    askCopied: 'Kutipan yang cocok disalin',
    askSearching: 'Mencari…',
    askEmptyHint: 'Ketik kata kunci untuk mencari di semua rapat tersimpan.',
    askNoResults: 'Tidak ada rapat yang cocok.',
    askSearchFailed: 'Pencarian gagal',
    askAiBtn: 'Tanya AI',
    askAiThinking: 'Berpikir…',
    askAiAnswerLabel: 'Jawaban AI',
    askCopyAnswer: 'Salin jawaban',
    askAnswerCopied: 'Jawaban AI disalin',
    askSourcesLabel: 'Sumber',
    mcpTitle: 'Akses Agen AI (MCP)',
    mcpDesc: 'Hubungkan Claude Desktop, Cursor, atau agen MCP lain ke database rapat lokalmu.',
    mcpBundled: 'Terbundel',
    mcpManualBuild: 'Perlu build',
    mcpAllowWriteLabel: 'Aktifkan tool ubah data (--allow-write)',
    mcpAllowWriteDesc: 'Izinkan agen mengganti judul rapat dan label pembicara. Mati berarti baca-saja.',
    mcpCopyPath: 'Salin path',
    mcpPathCopied: 'Path binary MCP disalin',
    mcpCopyConfig: 'Salin config JSON MCP',
    mcpConfigCopied: 'Config MCP disalin ke clipboard',
    mcpCopyFailed: 'Gagal menyalin ke clipboard',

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

    // Status overlays & Nudge
    finalizingTranscription: 'Menyelesaikan transkripsi…',
    savingToMachine: 'Menyimpan ke perangkat…',
    nudgeDefaultHeadline: 'Ada panggilan yang baru dimulai',
    nudgeNotRecording: 'NoteFlow belum merekam.',
    nudgeNotNow: 'Nanti saja',

    // Hardware profile presets
    hwProfileTitle: 'Optimasi Hardware & Profil Perangkat',
    hwProfileAutoTuning: 'Otomatis',
    hwProfileDesc: 'Pilih profil sesuai spesifikasi laptop atau PC untuk menyeimbangkan kecepatan, akurasi, dan daya.',
    hwProfileActive: 'Aktif',
    hwProfileApply: 'Terapkan Profil',

    // Recording settings & devices
    recSettingsTitle: 'Pengaturan Rekaman',
    recSettingsDesc: 'Atur cara penyimpanan file audio saat rapat berlangsung.',
    recAutoSaveTitle: 'Simpan Rekaman Audio',
    recAutoSaveDesc: 'Simpan file audio secara otomatis saat rekaman dihentikan',
    recSaveLocation: 'Lokasi Penyimpanan',
    recDefaultFolder: 'Folder bawaan',
    recFileFormat: 'Format File:',
    recFileFormatDesc: 'Rekaman disimpan dengan penanda waktu:',
    recDisabledWarning: 'Penyimpanan audio dimatikan. Aktifkan "Simpan Rekaman Audio" agar audio rapat tersimpan.',
    recStartNotifTitle: 'Pengingat Mulai Rekam',
    recStartNotifDesc: 'Tampilkan pengingat untuk memberi tahu peserta saat rekaman dimulai',
    recDefaultDevicesTitle: 'Perangkat Audio Bawaan',
    recDefaultDevicesDesc: 'Pilih mikrofon dan audio sistem utama yang dipakai otomatis untuk rekaman baru.',
    devMicrophone: 'Mikrofon',
    devSelectMicrophone: 'Pilih Mikrofon',
    devDefaultMicrophone: 'Mikrofon Bawaan',
    devNoMicFound: 'Tidak ada mikrofon terdeteksi',
    devSystemAudio: 'Audio Sistem',
    devSelectSystemAudio: 'Pilih Audio Sistem',
    devDefaultSystemAudio: 'Audio Sistem Bawaan',
    devNoSystemFound: 'Tidak ada perangkat audio sistem terdeteksi',

    // Speaker labeling & Summary language
    speakerLabelTitle: 'Label pembicara',
    speakerLabelDesc: 'Setelah rekaman selesai, deteksi siapa yang berbicara dan beri label hingga empat pembicara di transkrip.',
    speakerModelDownloaded: 'Model pembicara selesai diunduh.',
    speakerModelDownloadError: 'Gagal mengunduh model pembicara:',
    sumLangTitle: 'Bahasa Ringkasan',
    sumLangDesc: 'Sematkan satu bahasa sebagai bawaan untuk rapat baru. Mode Otomatis mengikuti bahasa utama transkrip.',
    sumLangAddBtn: '+ Tambah bahasa',
    sumLangHintDefault: 'klik lagi untuk melepas. Maksimal 5 pilihan cepat.',
    sumLangHintNone: 'Klik bahasa mana saja untuk dijadikan bawaan. Maksimal 5 pilihan cepat.',

    // Meeting details
    txCopy: 'Salin',
    txRecording: 'Rekaman',
    txRetranscribe: 'Transkrip Ulang',
    txSpeakers: 'Pembicara',
    txContextLabel: 'Konteks untuk ringkasan',
    txContextPlaceholder: 'Siapa yang hadir, topik rapat, atau catatan tambahan untuk model ringkasan.',
    sumAutoLabel: 'Otomatis',

    // Summary Templates
    tplTitle: 'Template Ringkasan',
    tplNewBtn: 'Template baru',
    tplDesc: 'Setiap template menentukan bagian ringkasan. Template bawaan bisa diubah dan dikembalikan ke awal.',
    tplEdit: 'Ubah',
    tplClose: 'Tutup',
    tplDuplicate: 'Duplikat',
    tplReset: 'Reset ke bawaan',
    tplDelete: 'Hapus',
    tplName: 'Nama',
    tplDescription: 'Deskripsi',
    tplSectionTitle: 'Judul bagian',
    tplFormatParagraph: 'Paragraf',
    tplFormatList: 'Daftar',
    tplFormatString: 'Satu baris',

    // Import & Retranscribe Dialogs
    dlgProcessingAudio: 'Memproses audio…',
    dlgLanguage: 'Bahasa',
    dlgSelectLanguage: 'Pilih bahasa',
    dlgModel: 'Model',
    dlgSelectModel: 'Pilih model',
    dlgLoadingModels: 'Memuat model…',
    dlgTryAgain: 'Coba Lagi',
    impTitleDefault: 'Impor File Audio',
    impTitleBusy: 'Mengimpor Audio…',
    impTitleFail: 'Gagal Mengimpor',
    impTitleDone: 'Impor Selesai',
    impDescDefault: 'Impor file audio untuk membuat catatan rapat baru beserta transkripnya',
    impDescFail: 'Terjadi kesalahan saat mengimpor audio',
    impMeetingTitle: 'Judul Rapat',
    impMeetingTitlePlaceholder: 'Masukkan judul rapat',
    impChooseOther: 'Pilih File Lain',
    impValidating: 'Memeriksa file…',
    impSelectFile: 'Pilih File Audio',
    impAdvanced: 'Opsi Lanjutan',
    impBtn: 'Impor',
    impCancelled: 'Impor dibatalkan',
    retTitleDefault: 'Transkrip Ulang Rapat',
    retTitleBusy: 'Mentranskrip Ulang…',
    retTitleFail: 'Gagal Transkrip Ulang',
    retDescDefault: 'Proses ulang audio dengan pengaturan bahasa atau model berbeda',
    retDescFail: 'Terjadi kesalahan saat transkrip ulang',
    retChooseModel: 'Pilih model transkripsi',
    retStartBtn: 'Mulai Transkrip Ulang',
    retCancelled: 'Transkrip ulang dibatalkan',

    // Update Dialog
    updAvailable: 'Pembaruan Tersedia',
    updDownloading: 'Mengunduh Pembaruan',
    updError: 'Gagal Memperbarui',
    updDescDownloading: 'Mengunduh versi terbaru…',
    updDescError: 'Terjadi kesalahan saat memperbarui aplikasi',
    updCurrentVer: 'Versi Saat Ini:',
    updNewVer: 'Versi Baru:',
    updReleaseDate: 'Tanggal Rilis:',
    updRestartHint: 'Aplikasi akan dimulai ulang otomatis setelah pemasangan selesai',
    updLater: 'Nanti',
    updDownloadInstall: 'Unduh & Pasang',

    // Onboarding wizard
    onbWelcomeTitle: 'Selamat Datang di NoteFlow',
    onbWelcomeDesc: 'Rekam. Transkrip. Ringkas. Semua di perangkatmu.',
    onbFeatPrivacy: 'Data rapat tidak pernah keluar dari perangkatmu',
    onbFeatSummary: 'Ringkasan rapat dan poin tindak lanjut lokal',
    onbFeatOffline: 'Berjalan offline tanpa cloud',
    onbGetStarted: 'Mulai',
    onbTakesTime: 'Butuh kurang dari 3 menit',
    onbOverviewTitle: 'Ringkasan Pengaturan',
    onbOverviewDesc: 'NoteFlow perlu mengunduh model transkripsi dan ringkasan lokal agar berjalan offline.',
    onbStep1Title: 'Langkah 1: Unduh Mesin Transkripsi',
    onbStep2Title: 'Langkah 2: Unduh Mesin Ringkasan',
    onbProviderTip: 'Kamu juga bisa memakai OpenAI, Claude, atau Ollama nanti di Pengaturan.',
    onbLetsGo: 'Lanjutkan',
    onbReportIssue: 'Laporkan kendala di GitHub',
    onbReadyTitle: 'Menyiapkan aplikasi',
    onbReadyDesc: 'Kamu bisa mulai memakai NoteFlow setelah Mesin Transkripsi selesai diunduh.',
    onbTxEngine: 'Mesin Transkripsi',
    onbSumEngine: 'Mesin Ringkasan',
    onbWaiting: 'Menunggu…',
    onbFailed: 'Gagal',
    onbDownloadError: 'Gagal Mengunduh',
    onbContinueHintTitle: 'Kamu bisa lanjut sambil menunggu selesai',
    onbContinueHintDesc: 'Proses unduh akan berlanjut di latar belakang.',
    onbContinue: 'Lanjutkan',
    onbPermTitle: 'Berikan Izin Akses',
    onbPermDesc: 'NoteFlow butuh izin mikrofon dan audio sistem untuk merekam rapat.',
    onbPermMicDesc: 'Diperlukan untuk merekam suaramu saat rapat',
    onbPermSysDesc: 'Klik Aktifkan untuk memberi izin rekam audio sistem',
    onbPermFinish: 'Selesaikan Pengaturan',
    onbPermLater: 'Atur nanti saja',
    onbPermHint: 'Rekaman tidak akan berjalan tanpa izin ini. Kamu bisa mengaturnya nanti di Pengaturan.',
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
