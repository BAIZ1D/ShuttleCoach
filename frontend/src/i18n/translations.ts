import type { OfflineStatusState } from '../hooks/useOfflineStatus';
import type { Language, Persona } from '../types/tactical';

export interface DifferentialBadgeMeta {
  delta_pct: number;
  stroke_code: number;
  persona: Exclude<Persona, 'Neutral'>;
}

const EN_MESSAGES = {
  // Header & Action Strip
  'header.playstyleGroupAria': 'Regional playstyle',
  'header.openSettings': 'Open settings',
  'action.changeShot': 'Change Shot',
  'action.allShots': 'All',
  'action.openAllShotsAria': 'Open all incoming shots',
  'action.quickShotStripAria': 'Quick incoming shot selector',
  'action.resetRally': 'Reset Rally',

  // Court & Pucks
  'court.ariaLabel': 'Interactive badminton singles court',
  'puck.me': 'Me',
  'puck.opp': 'Opp',
  'court.incomingArrowAria': 'Incoming shot: {stroke}',
  'court.returnPillAria': '#{rank} {stroke}, {pct}% win chance',

  // Offline Status
  'status.warming': 'Loading Coach…',
  'status.ready': 'Offline Ready',
  'status.offline': 'Offline Mode',
  'status.preview': 'Quick Coach',

  // CoachingPeekBar
  'coaching.ariaLabel': 'Tactical coaching advice',
  'coaching.expandedAriaLabel': 'Expanded coaching recommendations',
  'coaching.emptyHeading': 'Tap court to position players',
  'coaching.emptyBody':
    'Drag Me (near court) and Opp (far court), or tap any zone to get instant shot advice.',
  'coaching.expandAria': 'Show all 3 shot options',
  'coaching.collapseAria': 'Hide shot options',
  'coaching.tightLineMargin': 'Tight Line Margin',
  'coaching.recoverToTPoint': 'Recover to T-Point',
  'coaching.proPick': 'Pro Pick {pct}%',
  'coaching.winPct': 'Win {pct}%',

  // RadialStrokeWheel
  'wheel.dialogAria': 'Select incoming shot',
  'wheel.kicker': 'Incoming Shot',
  'wheel.title': 'Select Stroke',
  'wheel.closeAria': 'Close stroke picker',

  // AudioCueBanner
  'audio.voiceCue': 'Voice Cue',
  'audio.visualCue': 'Visual Cue',

  // SettingsDrawer
  'settings.dialogAria': 'Coaching settings',
  'settings.title': 'Coaching Settings',
  'settings.closeAria': 'Close settings',
  'settings.updateCached': 'New offline update ready',
  'settings.refresh': 'Refresh',
  'settings.coachingLanguage': 'Coaching Language',
  'settings.myScore': 'My Score',
  'settings.decreaseMyScore': 'Decrease my score',
  'settings.increaseMyScore': 'Increase my score',
  'settings.opponentScore': 'Opponent Score',
  'settings.decreaseOpponentScore': 'Decrease opponent score',
  'settings.increaseOpponentScore': 'Increase opponent score',
  'settings.rallyShot': 'Rally Shot #',
  'settings.decreaseRallyShot': 'Decrease rally shot number',
  'settings.increaseRallyShot': 'Increase rally shot number',
  'settings.serveStartBtn': 'Serve Start (Shot 1)',
  'settings.incomingShotLabel': 'Incoming Shot',
  'settings.courtTheme': 'Court Theme',
  'settings.themeGreen': 'Tournament Green',
  'settings.themeDark': 'Broadcast Dark',
  'settings.shuttleDragLabel': 'Shuttle Marker',
  'settings.shuttleIndependent': 'Independent Drag',
  'settings.shuttleSynced': 'Synced to Me',
  'settings.voiceCoaching': 'Voice Coaching',
  'settings.voiceReady': 'Voice Ready',
  'settings.voiceUnavailable': 'Visual & Vibrate Only',
  'settings.voiceCuesOn': 'Voice Cues: On',
  'settings.voiceCuesOff': 'Voice Cues: Off',
  'settings.testVoice': 'Test Voice',
  'settings.onlineSync': 'Online Sync',
  'settings.syncVersion': 'Model {version}',
  'settings.privacyNote':
    'No personal data or device IDs saved. Anonymous practice summaries sync only when enabled.',
  'settings.sharePracticeStatsOn': 'Share Anonymous Practice Stats: On',
  'settings.sharePracticeStatsOff': 'Share Anonymous Practice Stats: Off',
  'settings.liveCameraCoach': 'Live Camera Coach',
  'settings.courtSetupReady': 'Court Ready',
  'settings.courtSetupNeeded': 'Setup Needed',
  'settings.courtSetupDesc':
    'Tap the 4 singles court corners so the camera matches the court.',
  'settings.courtLineSetup': 'Court Line Setup',
  'settings.startLiveCamera': 'Start Live Camera',
  'settings.practiceDrills': 'Practice Drills',
  'settings.loggedCount': '{count} rallies logged',
  'settings.practiceDrillsDesc':
    'Build multi-week shuttle drills from your toughest shots and court zones.',
  'settings.openPracticeDrills': 'Open Practice Drills',
  'settings.matchVideoAnalysis': 'Match Video Analysis',
  'settings.videoFormatLimit': 'MP4 or MOV clip, up to 50 MB',
  'settings.analyzeMatchVideo': 'Analyze Match Video',
  'settings.resetRally': 'Reset Rally',
  'settings.resetSettings': 'Reset Settings',
  'settings.resetConfirmBody':
    'Restore default English language, All playstyles, and Tournament Green court?',
  'settings.confirmReset': 'Confirm Reset',
  'settings.keepSettings': 'Keep Settings',

  // CourtCalibrationModal
  'calibration.dialogAria': 'Court line setup',
  'calibration.title': 'Court Line Setup',
  'calibration.subtitle':
    'Tap the 4 singles court corners so the camera matches the court.',
  'calibration.closeAria': 'Close court line setup',
  'calibration.cornerFarLeft': 'Far-Left',
  'calibration.cornerFarRight': 'Far-Right',
  'calibration.cornerNearRight': 'Near-Right',
  'calibration.cornerNearLeft': 'Near-Left',
  'calibration.tapCornerPrompt': 'Tap corner {step}/4: {corner}',
  'calibration.allCornersSet': 'All 4 corners marked',
  'calibration.accuracyLabel': 'Alignment accuracy: {error} m',
  'calibration.accuracyGood': 'Good alignment',
  'calibration.accuracyCheck': 'Try tapping corners more closely',
  'calibration.resetCorners': 'Reset Corners',
  'calibration.saveSetup': 'Save Court Setup',
  'calibration.useCamera': 'Use Camera Frame',
  'calibration.uploadPhoto': 'Upload Court Photo',
  'calibration.cameraError':
    'Camera access is off. Allow camera permission in your browser settings, then tap Try Again.',

  // LiveCameraModal
  'camera.dialogAria': 'Live camera coach',
  'camera.title': 'Live Camera Coach',
  'camera.closeAria': 'Close live camera coach',
  'camera.statusRunning': 'Tracking Live',
  'camera.statusStopped': 'Camera Paused',
  'camera.statusCalibrated': 'Court Aligned',
  'camera.statusUncalibrated': 'Court Setup Needed',
  'camera.permissionDenied':
    'Camera access is off. Allow camera permission in your browser settings, then tap Try Again.',
  'camera.tryAgain': 'Try Again',
  'camera.courtLineSetup': 'Court Line Setup',
  'camera.startCamera': 'Start Live Camera',
  'camera.stopCamera': 'Stop Camera',
  'camera.drillMode': 'Drill Mode',
  'camera.rallyMode': 'Rally Mode',
  'camera.drillFeedStroke': 'Drill Feed Shot',
  'camera.voiceReady': 'Voice Ready',
  'camera.voiceOff': 'Voice Off',
  'camera.radarTitle': 'Live Court Radar',
  'camera.fpsLabel': '{fps} FPS',

  // VideoAnalysisModal
  'video.dialogAria': 'Match video analysis',
  'video.title': 'Match Video Analysis',
  'video.closeAria': 'Close match video analysis',
  'video.uploadHeading': 'Upload a Match Rally Clip',
  'video.uploadDesc':
    'Upload a short MP4 or MOV clip (under 50 MB) to inspect shots on the tactical court.',
  'video.chooseVideo': 'Choose Video',
  'video.analyzing': 'Analyzing rally shots…',
  'video.wakingUp': 'Waking up cloud analyzer…',
  'video.uploadFailed':
    'Could not analyze video. Check your connection and use an MP4 or MOV clip under 50 MB.',
  'video.trySample': 'Try Offline Sample Rally',
  'video.sampleModeBadge': 'Offline Sample',
  'video.timelineHeading': 'Detected Rally Shots',
  'video.noEvents': 'No rally shots detected yet.',
  'video.applyToCourt': 'Show on Court',
  'video.shotCount': '{count} shots',
  'video.resetVideo': 'Analyze Another Clip',
  'video.cameraAngleLabel': 'Camera Angle',
  'video.angleCourtLevel': 'Court Level',
  'video.angleHighAngle': 'High Angle',
  'video.errorOffline':
    'You are offline. Reconnect to Wi-Fi or mobile data, or use "Try Offline Sample Rally" below.',
  'video.errorServerUnreachable':
    'The video analysis service is not reachable right now. Make sure the coaching server is running on your network, or use "Try Offline Sample Rally" below.',
  'video.errorInvalidFile': 'Please choose an MP4 or MOV video under 50 MB.',
  'video.errorProcessingFailed':
    'We could not read rally shots from this clip. Try a shorter MP4 or MOV clip, or use "Try Offline Sample Rally" below.',

  // DrillPlanModal
  'drills.dialogAria': 'Practice drills',
  'drills.title': 'Practice Drills',
  'drills.closeAria': 'Close practice drills',
  'drills.weaknessProfile': 'Weakness Profile',
  'drills.resetProfile': 'Reset Profile',
  'drills.weeksOption': '{count} Weeks',
  'drills.weekHeading': 'Week {week}',
  'drills.volumeSets': '{volume} shuttles × {sets} sets',
  'drills.voiceCue': 'Voice Cue',
  'drills.startInDrillMode': 'Start in Drill Mode',
  'drills.defaultPlan': 'Default Plan',
  'drills.emptyWeakness':
    'Play rallies on the court to track your toughest shots and court zones.',
  'drills.focusLabel': 'Focus',
  'drills.targetZoneLabel': 'Target Zone',

  // PersistentMediaDock
  'dock.loading': 'Loading media tools…',
  'dock.minimizeAria': 'Minimize media dock',
  'dock.expandAria': 'Expand media dock',
  'dock.stopAria': 'Stop live session',
  'dock.closeAria': 'Close media dock',
  'dock.prevShotAria': 'Previous rally shot',
  'dock.nextShotAria': 'Next rally shot',
  'dock.shotProgress': 'Shot {current}/{total}',
  'dock.activeBadge': 'Running',
  'dock.practiceDemo': 'Practice Demo',
  'dock.drillFeedSummary': 'Drill: {stroke}',
  'dock.hitsCount': '{count} hits',
} as const;

export type TranslationKey = keyof typeof EN_MESSAGES;

const ID_MESSAGES: Record<TranslationKey, string> = {
  // Header & Action Strip
  'header.playstyleGroupAria': 'Gaya bermain negara',
  'header.openSettings': 'Buka pengaturan',
  'action.changeShot': 'Ubah Pukulan',
  'action.allShots': 'Semua',
  'action.openAllShotsAria': 'Buka semua pilihan pukulan datang',
  'action.quickShotStripAria': 'Pemilih cepat pukulan datang',
  'action.resetRally': 'Ulang Reli',

  // Court & Pucks
  'court.ariaLabel': 'Lapangan bulu tangkis tunggal interaktif',
  'puck.me': 'Saya',
  'puck.opp': 'Lawan',
  'court.incomingArrowAria': 'Pukulan datang: {stroke}',
  'court.returnPillAria': '#{rank} {stroke}, peluang menang {pct}%',

  // Offline Status
  'status.warming': 'Memuat Pelatih…',
  'status.ready': 'Siap Offline',
  'status.offline': 'Mode Offline',
  'status.preview': 'Pelatih Cepat',

  // CoachingPeekBar
  'coaching.ariaLabel': 'Saran taktik pelatih',
  'coaching.expandedAriaLabel': 'Rincian pilihan pukulan pelatih',
  'coaching.emptyHeading': 'Ketuk lapangan untuk atur posisi pemain',
  'coaching.emptyBody':
    'Geser Saya (lapangan dekat) dan Lawan (lapangan jauh), atau ketuk zona mana saja untuk saran cepat.',
  'coaching.expandAria': 'Lihat 3 pilihan pukulan',
  'coaching.collapseAria': 'Tutup pilihan pukulan',
  'coaching.tightLineMargin': 'Dekat Garis Batas',
  'coaching.recoverToTPoint': 'Kembali ke Tengah',
  'coaching.proPick': 'Pilihan Pro {pct}%',
  'coaching.winPct': 'Menang {pct}%',

  // RadialStrokeWheel
  'wheel.dialogAria': 'Pilih pukulan datang',
  'wheel.kicker': 'Pukulan Datang',
  'wheel.title': 'Pilih Pukulan',
  'wheel.closeAria': 'Tutup pemilih pukulan',

  // AudioCueBanner
  'audio.voiceCue': 'Arahan Suara',
  'audio.visualCue': 'Arahan Layar',

  // SettingsDrawer
  'settings.dialogAria': 'Pengaturan pelatih',
  'settings.title': 'Pengaturan Pelatih',
  'settings.closeAria': 'Tutup pengaturan',
  'settings.updateCached': 'Pembaruan offline siap dipakai',
  'settings.refresh': 'Muat Ulang',
  'settings.coachingLanguage': 'Bahasa Pelatih',
  'settings.myScore': 'Skor Saya',
  'settings.decreaseMyScore': 'Kurangi skor saya',
  'settings.increaseMyScore': 'Tambah skor saya',
  'settings.opponentScore': 'Skor Lawan',
  'settings.decreaseOpponentScore': 'Kurangi skor lawan',
  'settings.increaseOpponentScore': 'Tambah skor lawan',
  'settings.rallyShot': 'Pukulan Reli #',
  'settings.decreaseRallyShot': 'Kurangi nomor pukulan reli',
  'settings.increaseRallyShot': 'Tambah nomor pukulan reli',
  'settings.serveStartBtn': 'Mulai Servis (Pukulan 1)',
  'settings.incomingShotLabel': 'Pukulan Datang',
  'settings.courtTheme': 'Tema Lapangan',
  'settings.themeGreen': 'Hijau Turnamen',
  'settings.themeDark': 'Gelap Siaran',
  'settings.shuttleDragLabel': 'Penanda Kok',
  'settings.shuttleIndependent': 'Geser Bebas',
  'settings.shuttleSynced': 'Ikuti Posisi Saya',
  'settings.voiceCoaching': 'Pelatih Suara',
  'settings.voiceReady': 'Suara Siap',
  'settings.voiceUnavailable': 'Layar & Getar Saja',
  'settings.voiceCuesOn': 'Arahan Suara: Aktif',
  'settings.voiceCuesOff': 'Arahan Suara: Mati',
  'settings.testVoice': 'Tes Suara',
  'settings.onlineSync': 'Sinkronisasi Online',
  'settings.syncVersion': 'Model {version}',
  'settings.privacyNote':
    'Tidak ada data pribadi atau ID perangkat yang disimpan. Ringkasan latihan anonim hanya disinkronkan saat aktif.',
  'settings.sharePracticeStatsOn': 'Bagikan Statistik Latihan Anonim: Aktif',
  'settings.sharePracticeStatsOff': 'Bagikan Statistik Latihan Anonim: Mati',
  'settings.liveCameraCoach': 'Kamera Pelatih Langsung',
  'settings.courtSetupReady': 'Lapangan Siap',
  'settings.courtSetupNeeded': 'Perlu Atur Garis',
  'settings.courtSetupDesc':
    'Ketuk 4 sudut lapangan tunggal agar kamera sesuai lapangan.',
  'settings.courtLineSetup': 'Atur Garis Lapangan',
  'settings.startLiveCamera': 'Mulai Kamera Langsung',
  'settings.practiceDrills': 'Latihan Khusus',
  'settings.loggedCount': '{count} reli tercatat',
  'settings.practiceDrillsDesc':
    'Susun latihan kok mingguan dari pukulan dan zona tersulit Anda.',
  'settings.openPracticeDrills': 'Buka Latihan Khusus',
  'settings.matchVideoAnalysis': 'Analisis Video Pertandingan',
  'settings.videoFormatLimit': 'Klip MP4 atau MOV, maksimal 50 MB',
  'settings.analyzeMatchVideo': 'Analisis Video',
  'settings.resetRally': 'Ulang Reli',
  'settings.resetSettings': 'Reset Pengaturan',
  'settings.resetConfirmBody':
    'Kembalikan ke bahasa Inggris, semua gaya bermain, dan lapangan Hijau Turnamen?',
  'settings.confirmReset': 'Ya, Reset',
  'settings.keepSettings': 'Batal',

  // CourtCalibrationModal
  'calibration.dialogAria': 'Atur garis lapangan',
  'calibration.title': 'Atur Garis Lapangan',
  'calibration.subtitle':
    'Ketuk 4 sudut lapangan tunggal agar kamera sesuai lapangan.',
  'calibration.closeAria': 'Tutup pengaturan garis lapangan',
  'calibration.cornerFarLeft': 'Kiri Jauh',
  'calibration.cornerFarRight': 'Kanan Jauh',
  'calibration.cornerNearRight': 'Kanan Dekat',
  'calibration.cornerNearLeft': 'Kiri Dekat',
  'calibration.tapCornerPrompt': 'Ketuk sudut {step}/4: {corner}',
  'calibration.allCornersSet': 'Keempat sudut sudah ditandai',
  'calibration.accuracyLabel': 'Ketepatan garis: {error} m',
  'calibration.accuracyGood': 'Garis sudah pas',
  'calibration.accuracyCheck': 'Coba ketuk sudut lebih tepat',
  'calibration.resetCorners': 'Ulangi Sudut',
  'calibration.saveSetup': 'Simpan Garis Lapangan',
  'calibration.useCamera': 'Gunakan Kamera',
  'calibration.uploadPhoto': 'Unggah Foto Lapangan',
  'calibration.cameraError':
    'Akses kamera mati. Izinkan kamera di pengaturan browser Anda, lalu ketuk Coba Lagi.',

  // LiveCameraModal
  'camera.dialogAria': 'Kamera pelatih langsung',
  'camera.title': 'Kamera Pelatih Langsung',
  'camera.closeAria': 'Tutup kamera pelatih langsung',
  'camera.statusRunning': 'Melacak Langsung',
  'camera.statusStopped': 'Kamera Dijeda',
  'camera.statusCalibrated': 'Lapangan Pas',
  'camera.statusUncalibrated': 'Perlu Atur Garis',
  'camera.permissionDenied':
    'Akses kamera mati. Izinkan kamera di pengaturan browser Anda, lalu ketuk Coba Lagi.',
  'camera.tryAgain': 'Coba Lagi',
  'camera.courtLineSetup': 'Atur Garis Lapangan',
  'camera.startCamera': 'Mulai Kamera Langsung',
  'camera.stopCamera': 'Hentikan Kamera',
  'camera.drillMode': 'Mode Latihan',
  'camera.rallyMode': 'Mode Reli',
  'camera.drillFeedStroke': 'Pukulan Umpan Latihan',
  'camera.voiceReady': 'Suara Siap',
  'camera.voiceOff': 'Suara Mati',
  'camera.radarTitle': 'Radar Lapangan Langsung',
  'camera.fpsLabel': '{fps} FPS',

  // VideoAnalysisModal
  'video.dialogAria': 'Analisis video pertandingan',
  'video.title': 'Analisis Video Pertandingan',
  'video.closeAria': 'Tutup analisis video pertandingan',
  'video.uploadHeading': 'Unggah Klip Reli Pertandingan',
  'video.uploadDesc':
    'Unggah klip MP4 atau MOV singkat (di bawah 50 MB) untuk melihat pukulan di papan taktik.',
  'video.chooseVideo': 'Pilih Video',
  'video.analyzing': 'Menganalisis pukulan reli…',
  'video.wakingUp': 'Menyiapkan penganalisis video…',
  'video.uploadFailed':
    'Gagal menganalisis video. Periksa koneksi Anda dan gunakan klip MP4 atau MOV di bawah 50 MB.',
  'video.trySample': 'Coba Contoh Reli Offline',
  'video.sampleModeBadge': 'Contoh Offline',
  'video.timelineHeading': 'Pukulan Reli Terdeteksi',
  'video.noEvents': 'Belum ada pukulan reli yang terdeteksi.',
  'video.applyToCourt': 'Tampilkan di Lapangan',
  'video.shotCount': '{count} pukulan',
  'video.resetVideo': 'Analisis Klip Lain',
  'video.cameraAngleLabel': 'Sudut Kamera',
  'video.angleCourtLevel': 'Setinggi Lapangan',
  'video.angleHighAngle': 'Sudut Tinggi',
  'video.errorOffline':
    'Anda sedang offline. Sambungkan ke Wi-Fi atau data seluler, atau gunakan "Coba Contoh Reli Offline" di bawah.',
  'video.errorServerUnreachable':
    'Layanan analisis video belum dapat dijangkau saat ini. Pastikan server pelatih aktif di jaringan Anda, atau gunakan "Coba Contoh Reli Offline" di bawah.',
  'video.errorInvalidFile': 'Pilih video MP4 atau MOV di bawah 50 MB.',
  'video.errorProcessingFailed':
    'Kami tidak dapat membaca pukulan reli dari klip ini. Coba klip MP4 atau MOV yang lebih singkat, atau gunakan "Coba Contoh Reli Offline" di bawah.',

  // DrillPlanModal
  'drills.dialogAria': 'Latihan khusus',
  'drills.title': 'Latihan Khusus',
  'drills.closeAria': 'Tutup latihan khusus',
  'drills.weaknessProfile': 'Profil Kelemahan',
  'drills.resetProfile': 'Reset Profil',
  'drills.weeksOption': '{count} Minggu',
  'drills.weekHeading': 'Minggu {week}',
  'drills.volumeSets': '{volume} kok × {sets} set',
  'drills.voiceCue': 'Arahan Suara',
  'drills.startInDrillMode': 'Mulai di Mode Latihan',
  'drills.defaultPlan': 'Program Dasar',
  'drills.emptyWeakness':
    'Mainkan reli di papan untuk mencatat pukulan dan zona tersulit Anda.',
  'drills.focusLabel': 'Fokus',
  'drills.targetZoneLabel': 'Zona Target',

  // PersistentMediaDock
  'dock.loading': 'Memuat alat media…',
  'dock.minimizeAria': 'Kecilkan panel media',
  'dock.expandAria': 'Perluas panel media',
  'dock.stopAria': 'Hentikan sesi langsung',
  'dock.closeAria': 'Tutup panel media',
  'dock.prevShotAria': 'Pukulan reli sebelumnya',
  'dock.nextShotAria': 'Pukulan reli berikutnya',
  'dock.shotProgress': 'Pukulan {current}/{total}',
  'dock.activeBadge': 'Aktif',
  'dock.practiceDemo': 'Demo Latihan',
  'dock.drillFeedSummary': 'Latihan: {stroke}',
  'dock.hitsCount': '{count} pukulan',
};

const MS_MESSAGES: Record<TranslationKey, string> = {
  // Header & Action Strip
  'header.playstyleGroupAria': 'Gaya permainan negara',
  'header.openSettings': 'Buka tetapan',
  'action.changeShot': 'Tukar Pukulan',
  'action.allShots': 'Semua',
  'action.openAllShotsAria': 'Buka semua pilihan pukulan datang',
  'action.quickShotStripAria': 'Pemilih pantas pukulan datang',
  'action.resetRally': 'Set Semula Rali',

  // Court & Pucks
  'court.ariaLabel': 'Gelanggang badminton perseorangan interaktif',
  'puck.me': 'Saya',
  'puck.opp': 'Lawan',
  'court.incomingArrowAria': 'Pukulan masuk: {stroke}',
  'court.returnPillAria': '#{rank} {stroke}, peluang menang {pct}%',

  // Offline Status
  'status.warming': 'Memuat Jurulatih…',
  'status.ready': 'Sedia Luar Talian',
  'status.offline': 'Mod Luar Talian',
  'status.preview': 'Jurulatih Pantas',

  // CoachingPeekBar
  'coaching.ariaLabel': 'Nasihat taktikal jurulatih',
  'coaching.expandedAriaLabel': 'Senarai pilihan pukulan jurulatih',
  'coaching.emptyHeading': 'Ketik gelanggang untuk letak pemain',
  'coaching.emptyBody':
    'Seret Saya (gelanggang dekat) dan Lawan (gelanggang jauh), atau ketik mana-mana zon untuk nasihat segera.',
  'coaching.expandAria': 'Lihat 3 pilihan pukulan',
  'coaching.collapseAria': 'Tutup pilihan pukulan',
  'coaching.tightLineMargin': 'Hampir Garisan Luar',
  'coaching.recoverToTPoint': 'Kembali ke Tengah',
  'coaching.proPick': 'Pilihan Pro {pct}%',
  'coaching.winPct': 'Menang {pct}%',

  // RadialStrokeWheel
  'wheel.dialogAria': 'Pilih pukulan masuk',
  'wheel.kicker': 'Pukulan Masuk',
  'wheel.title': 'Pilih Pukulan',
  'wheel.closeAria': 'Tutup pemilih pukulan',

  // AudioCueBanner
  'audio.voiceCue': 'Arahan Suara',
  'audio.visualCue': 'Arahan Skrin',

  // SettingsDrawer
  'settings.dialogAria': 'Tetapan jurulatih',
  'settings.title': 'Tetapan Jurulatih',
  'settings.closeAria': 'Tutup tetapan',
  'settings.updateCached': 'Kemas kini luar talian sedia',
  'settings.refresh': 'Muat Semula',
  'settings.coachingLanguage': 'Bahasa Jurulatih',
  'settings.myScore': 'Skor Saya',
  'settings.decreaseMyScore': 'Kurangkan skor saya',
  'settings.increaseMyScore': 'Tambahkan skor saya',
  'settings.opponentScore': 'Skor Lawan',
  'settings.decreaseOpponentScore': 'Kurangkan skor lawan',
  'settings.increaseOpponentScore': 'Tambahkan skor lawan',
  'settings.rallyShot': 'Pukulan Rali #',
  'settings.decreaseRallyShot': 'Kurangkan nombor pukulan rali',
  'settings.increaseRallyShot': 'Tambahkan nombor pukulan rali',
  'settings.serveStartBtn': 'Mula Servis (Pukulan 1)',
  'settings.incomingShotLabel': 'Pukulan Masuk',
  'settings.courtTheme': 'Tema Gelanggang',
  'settings.themeGreen': 'Hijau Kejohanan',
  'settings.themeDark': 'Gelap Siaran',
  'settings.shuttleDragLabel': 'Penanda Bulu Tangkis',
  'settings.shuttleIndependent': 'Seret Bebas',
  'settings.shuttleSynced': 'Ikut Kedudukan Saya',
  'settings.voiceCoaching': 'Jurulatih Suara',
  'settings.voiceReady': 'Suara Sedia',
  'settings.voiceUnavailable': 'Skrin & Getar Sahaja',
  'settings.voiceCuesOn': 'Arahan Suara: Hidup',
  'settings.voiceCuesOff': 'Arahan Suara: Mati',
  'settings.testVoice': 'Uji Suara',
  'settings.onlineSync': 'Segerak Dalam Talian',
  'settings.syncVersion': 'Model {version}',
  'settings.privacyNote':
    'Tiada data peribadi atau ID peranti disimpan. Ringkasan latihan tanpa nama hanya disegerak apabila dihidupkan.',
  'settings.sharePracticeStatsOn': 'Kongsi Statistik Latihan Tanpa Nama: Hidup',
  'settings.sharePracticeStatsOff': 'Kongsi Statistik Latihan Tanpa Nama: Mati',
  'settings.liveCameraCoach': 'Kamera Jurulatih Langsung',
  'settings.courtSetupReady': 'Gelanggang Sedia',
  'settings.courtSetupNeeded': 'Perlu Tetapan',
  'settings.courtSetupDesc':
    'Ketik 4 penjuru gelanggang perseorangan supaya kamera sepadan.',
  'settings.courtLineSetup': 'Tetapan Garisan Gelanggang',
  'settings.startLiveCamera': 'Mula Kamera Langsung',
  'settings.practiceDrills': 'Latihan Khusus',
  'settings.loggedCount': '{count} rali direkod',
  'settings.practiceDrillsDesc':
    'Bina pelan latihan mingguan daripada pukulan dan zon paling sukar anda.',
  'settings.openPracticeDrills': 'Buka Latihan Khusus',
  'settings.matchVideoAnalysis': 'Analisis Video Perlawanan',
  'settings.videoFormatLimit': 'Klip MP4 atau MOV, bawah 50 MB',
  'settings.analyzeMatchVideo': 'Analisis Video',
  'settings.resetRally': 'Set Semula Rali',
  'settings.resetSettings': 'Set Semula Tetapan',
  'settings.resetConfirmBody':
    'Pulihkan bahasa Inggeris, semua gaya permainan, dan gelanggang Hijau Kejohanan?',
  'settings.confirmReset': 'Sahkan Set Semula',
  'settings.keepSettings': 'Kekalkan Tetapan',

  // CourtCalibrationModal
  'calibration.dialogAria': 'Tetapan garisan gelanggang',
  'calibration.title': 'Tetapan Garisan Gelanggang',
  'calibration.subtitle':
    'Ketik 4 penjuru gelanggang perseorangan supaya kamera sepadan.',
  'calibration.closeAria': 'Tutup tetapan garisan gelanggang',
  'calibration.cornerFarLeft': 'Kiri Jauh',
  'calibration.cornerFarRight': 'Kanan Jauh',
  'calibration.cornerNearRight': 'Kanan Dekat',
  'calibration.cornerNearLeft': 'Kiri Dekat',
  'calibration.tapCornerPrompt': 'Ketik penjuru {step}/4: {corner}',
  'calibration.allCornersSet': 'Semua 4 penjuru ditanda',
  'calibration.accuracyLabel': 'Ketepatan penjajaran: {error} m',
  'calibration.accuracyGood': 'Penjajaran tepat',
  'calibration.accuracyCheck': 'Cuba ketik penjuru dengan lebih tepat',
  'calibration.resetCorners': 'Set Semula Penjuru',
  'calibration.saveSetup': 'Simpan Tetapan Gelanggang',
  'calibration.useCamera': 'Guna Kamera',
  'calibration.uploadPhoto': 'Muat Naik Foto Gelanggang',
  'calibration.cameraError':
    'Akses kamera dimatikan. Benarkan kamera dalam tetapan pelayar anda, kemudian ketik Cuba Lagi.',

  // LiveCameraModal
  'camera.dialogAria': 'Kamera jurulatih langsung',
  'camera.title': 'Kamera Jurulatih Langsung',
  'camera.closeAria': 'Tutup kamera jurulatih langsung',
  'camera.statusRunning': 'Menjejak Langsung',
  'camera.statusStopped': 'Kamera Dijeda',
  'camera.statusCalibrated': 'Gelanggang Sejajar',
  'camera.statusUncalibrated': 'Perlu Tetapan Garisan',
  'camera.permissionDenied':
    'Akses kamera dimatikan. Benarkan kamera dalam tetapan pelayar anda, kemudian ketik Cuba Lagi.',
  'camera.tryAgain': 'Cuba Lagi',
  'camera.courtLineSetup': 'Tetapan Garisan Gelanggang',
  'camera.startCamera': 'Mula Kamera Langsung',
  'camera.stopCamera': 'Hentikan Kamera',
  'camera.drillMode': 'Mod Latihan',
  'camera.rallyMode': 'Mod Rali',
  'camera.drillFeedStroke': 'Pukulan Umpan Latihan',
  'camera.voiceReady': 'Suara Sedia',
  'camera.voiceOff': 'Suara Mati',
  'camera.radarTitle': 'Radar Gelanggang Langsung',
  'camera.fpsLabel': '{fps} FPS',

  // VideoAnalysisModal
  'video.dialogAria': 'Analisis video perlawanan',
  'video.title': 'Analisis Video Perlawanan',
  'video.closeAria': 'Tutup analisis video perlawanan',
  'video.uploadHeading': 'Muat Naik Klip Rali Perlawanan',
  'video.uploadDesc':
    'Muat naik klip MP4 atau MOV pendek (bawah 50 MB) untuk menyemak pukulan di gelanggang taktikal.',
  'video.chooseVideo': 'Pilih Video',
  'video.analyzing': 'Menganalisis pukulan rali…',
  'video.wakingUp': 'Menyediakan penganalisis video…',
  'video.uploadFailed':
    'Tidak dapat menganalisis video. Semak sambungan anda dan gunakan klip MP4 atau MOV bawah 50 MB.',
  'video.trySample': 'Cuba Contoh Rali Luar Talian',
  'video.sampleModeBadge': 'Contoh Luar Talian',
  'video.timelineHeading': 'Pukulan Rali Dikesan',
  'video.noEvents': 'Tiada pukulan rali dikesan lagi.',
  'video.applyToCourt': 'Papar di Gelanggang',
  'video.shotCount': '{count} pukulan',
  'video.resetVideo': 'Analisis Klip Lain',
  'video.cameraAngleLabel': 'Sudut Kamera',
  'video.angleCourtLevel': 'Aras Gelanggang',
  'video.angleHighAngle': 'Sudut Tinggi',
  'video.errorOffline':
    'Anda berada di luar talian. Sambung semula ke Wi-Fi atau data mudah alih, atau guna "Cuba Contoh Rali Luar Talian" di bawah.',
  'video.errorServerUnreachable':
    'Perkhidmatan analisis video tidak dapat dicapai buat masa ini. Pastikan pelayan jurulatih berjalan pada rangkaian anda, atau guna "Cuba Contoh Rali Luar Talian" di bawah.',
  'video.errorInvalidFile': 'Sila pilih video MP4 atau MOV di bawah 50 MB.',
  'video.errorProcessingFailed':
    'Kami tidak dapat membaca pukulan rali daripada klip ini. Cuba klip MP4 atau MOV yang lebih pendek, atau guna "Cuba Contoh Rali Luar Talian" di bawah.',

  // DrillPlanModal
  'drills.dialogAria': 'Latihan khusus',
  'drills.title': 'Latihan Khusus',
  'drills.closeAria': 'Tutup latihan khusus',
  'drills.weaknessProfile': 'Profil Kelemahan',
  'drills.resetProfile': 'Set Semula Profil',
  'drills.weeksOption': '{count} Minggu',
  'drills.weekHeading': 'Minggu {week}',
  'drills.volumeSets': '{volume} bulu tangkis × {sets} set',
  'drills.voiceCue': 'Arahan Suara',
  'drills.startInDrillMode': 'Mula dalam Mod Latihan',
  'drills.defaultPlan': 'Pelan Asas',
  'drills.emptyWeakness':
    'Mainkan rali di gelanggang untuk menjejak pukulan dan zon paling sukar anda.',
  'drills.focusLabel': 'Fokus',
  'drills.targetZoneLabel': 'Zon Sasaran',

  // PersistentMediaDock
  'dock.loading': 'Memuatkan alat media…',
  'dock.minimizeAria': 'Kecilkan panel media',
  'dock.expandAria': 'Luaskan panel media',
  'dock.stopAria': 'Hentikan sesi langsung',
  'dock.closeAria': 'Tutup panel media',
  'dock.prevShotAria': 'Pukulan rali sebelumnya',
  'dock.nextShotAria': 'Pukulan rali seterusnya',
  'dock.shotProgress': 'Pukulan {current}/{total}',
  'dock.activeBadge': 'Aktif',
  'dock.practiceDemo': 'Demo Latihan',
  'dock.drillFeedSummary': 'Latihan: {stroke}',
  'dock.hitsCount': '{count} pukulan',
};

const TH_MESSAGES: Record<TranslationKey, string> = {
  // Header & Action Strip
  'header.playstyleGroupAria': 'สไตล์การเล่นตามประเทศ',
  'header.openSettings': 'เปิดการตั้งค่า',
  'action.changeShot': 'เปลี่ยนลูกที่รับ',
  'action.allShots': 'ทั้งหมด',
  'action.openAllShotsAria': 'เปิดรายการลูกที่ตีมาทั้งหมด',
  'action.quickShotStripAria': 'เลือกประเภทลูกที่ตีมาอย่างรวดเร็ว',
  'action.resetRally': 'เริ่มแรลลี่ใหม่',

  // Court & Pucks
  'court.ariaLabel': 'สนามแบดมินตันเดี่ยวแบบโต้ตอบ',
  'puck.me': 'ฉัน',
  'puck.opp': 'คู่แข่ง',
  'court.incomingArrowAria': 'ลูกที่พุ่งมา: {stroke}',
  'court.returnPillAria': '#{rank} {stroke} โอกาสชนะ {pct}%',

  // Offline Status
  'status.warming': 'กำลังโหลดโค้ช…',
  'status.ready': 'พร้อมใช้งานออฟไลน์',
  'status.offline': 'โหมดออฟไลน์',
  'status.preview': 'โค้ชด่วน',

  // CoachingPeekBar
  'coaching.ariaLabel': 'คำแนะนำแท็กติกโค้ช',
  'coaching.expandedAriaLabel': 'ตัวเลือกลูกโต้กลับทั้งหมด',
  'coaching.emptyHeading': 'แตะสนามเพื่อวางตำแหน่งผู้เล่น',
  'coaching.emptyBody':
    'ลากตัวฉัน (แดนใกล้) และคู่แข่ง (แดนไกล) หรือแตะโซนใดก็ได้เพื่อรับคำแนะนำทันที',
  'coaching.expandAria': 'ดูตัวเลือกลูกตี 3 แบบ',
  'coaching.collapseAria': 'ซ่อนตัวเลือกลูกตี',
  'coaching.tightLineMargin': 'ใกล้เส้นออก',
  'coaching.recoverToTPoint': 'กลับเข้ากลางคอร์ท',
  'coaching.proPick': 'โปรเลือก {pct}%',
  'coaching.winPct': 'โอกาสชนะ {pct}%',

  // RadialStrokeWheel
  'wheel.dialogAria': 'เลือกลูกที่คู่แข่งตีมา',
  'wheel.kicker': 'ลูกที่พุ่งมา',
  'wheel.title': 'เลือกประเภทลูก',
  'wheel.closeAria': 'ปิดหน้าต่างเลือกลูก',

  // AudioCueBanner
  'audio.voiceCue': 'เสียงโค้ช',
  'audio.visualCue': 'คำแนะนำหน้าจอ',

  // SettingsDrawer
  'settings.dialogAria': 'ตั้งค่าโค้ช',
  'settings.title': 'ตั้งค่าโค้ช',
  'settings.closeAria': 'ปิดการตั้งค่า',
  'settings.updateCached': 'มีอัปเดตออฟไลน์พร้อมใช้งาน',
  'settings.refresh': 'รีเฟรช',
  'settings.coachingLanguage': 'ภาษาโค้ช',
  'settings.myScore': 'คะแนนของฉัน',
  'settings.decreaseMyScore': 'ลดคะแนนของฉัน',
  'settings.increaseMyScore': 'เพิ่มคะแนนของฉัน',
  'settings.opponentScore': 'คะแนนคู่ต่อสู้',
  'settings.decreaseOpponentScore': 'ลดคะแนนคู่ต่อสู้',
  'settings.increaseOpponentScore': 'เพิ่มคะแนนคู่ต่อสู้',
  'settings.rallyShot': 'ลูกที่ในแรลลี่',
  'settings.decreaseRallyShot': 'ลดลำดับลูกในแรลลี่',
  'settings.increaseRallyShot': 'เพิ่มลำดับลูกในแรลลี่',
  'settings.serveStartBtn': 'เริ่มเสิร์ฟ (ลูกที่ 1)',
  'settings.incomingShotLabel': 'ลูกที่พุ่งมา',
  'settings.courtTheme': 'ธีมสนาม',
  'settings.themeGreen': 'เขียวสนามแข่ง',
  'settings.themeDark': 'เข้มถ่ายทอดสด',
  'settings.shuttleDragLabel': 'จุดลูกขนไก่',
  'settings.shuttleIndependent': 'ลากอิสระ',
  'settings.shuttleSynced': 'ตามตำแหน่งฉัน',
  'settings.voiceCoaching': 'โค้ชเสียง',
  'settings.voiceReady': 'เสียงพร้อมใช้',
  'settings.voiceUnavailable': 'แสดงผลและสั่นเท่านั้น',
  'settings.voiceCuesOn': 'เสียงโค้ช: เปิด',
  'settings.voiceCuesOff': 'เสียงโค้ช: ปิด',
  'settings.testVoice': 'ทดสอบเสียง',
  'settings.onlineSync': 'ซิงค์ออนไลน์',
  'settings.syncVersion': 'โมเดล {version}',
  'settings.privacyNote':
    'ไม่บันทึกข้อมูลส่วนตัวหรือรหัสอุปกรณ์ สรุปการฝึกซ้อมแบบไม่ระบุตัวตนจะซิงค์เมื่อเปิดใช้งานเท่านั้น',
  'settings.sharePracticeStatsOn': 'แชร์สถิติฝึกซ้อมแบบไม่ระบุตัวตน: เปิด',
  'settings.sharePracticeStatsOff': 'แชร์สถิติฝึกซ้อมแบบไม่ระบุตัวตน: ปิด',
  'settings.liveCameraCoach': 'โค้ชกล้องสด',
  'settings.courtSetupReady': 'สนามพร้อมแล้ว',
  'settings.courtSetupNeeded': 'ต้องตั้งค่าเส้นสนาม',
  'settings.courtSetupDesc':
    'แตะ 4 มุมสนามเดี่ยวเพื่อให้กล้องตรงกับสนาม',
  'settings.courtLineSetup': 'ตั้งค่าเส้นสนาม',
  'settings.startLiveCamera': 'เริ่มกล้องสด',
  'settings.practiceDrills': 'โปรแกรมฝึกซ้อม',
  'settings.loggedCount': 'บันทึกแล้ว {count} แรลลี่',
  'settings.practiceDrillsDesc':
    'สร้างตารางฝึกตีลูกขนไก่รายสัปดาห์จากลูกและโซนที่คุณรับยากที่สุด',
  'settings.openPracticeDrills': 'เปิดโปรแกรมฝึกซ้อม',
  'settings.matchVideoAnalysis': 'วิเคราะห์วิดีโอแมตช์',
  'settings.videoFormatLimit': 'คลิป MP4 หรือ MOV ขนาดไม่เกิน 50 MB',
  'settings.analyzeMatchVideo': 'วิเคราะห์วิดีโอ',
  'settings.resetRally': 'เริ่มแรลลี่ใหม่',
  'settings.resetSettings': 'รีเซ็ตการตั้งค่า',
  'settings.resetConfirmBody':
    'คืนค่าเป็นภาษาอังกฤษ สไตล์ทั้งหมด และสนามสีเขียวสนามแข่งใช่ไหม?',
  'settings.confirmReset': 'ยืนยันรีเซ็ต',
  'settings.keepSettings': 'คงค่าเดิม',

  // CourtCalibrationModal
  'calibration.dialogAria': 'ตั้งค่าเส้นสนาม',
  'calibration.title': 'ตั้งค่าเส้นสนาม',
  'calibration.subtitle': 'แตะ 4 มุมสนามเดี่ยวเพื่อให้กล้องตรงกับสนาม',
  'calibration.closeAria': 'ปิดการตั้งค่าเส้นสนาม',
  'calibration.cornerFarLeft': 'ซ้ายไกล',
  'calibration.cornerFarRight': 'ขวาไกล',
  'calibration.cornerNearRight': 'ขวาใกล้',
  'calibration.cornerNearLeft': 'ซ้ายใกล้',
  'calibration.tapCornerPrompt': 'แตะมุม {step}/4: {corner}',
  'calibration.allCornersSet': 'กำหนดครบทั้ง 4 มุมแล้ว',
  'calibration.accuracyLabel': 'ความแม่นยำเส้นสนาม: {error} ม.',
  'calibration.accuracyGood': 'แนวสนามแม่นยำดี',
  'calibration.accuracyCheck': 'ลองแตะมุมสนามให้ชิดเส้นมากขึ้น',
  'calibration.resetCorners': 'ล้างจุดมุม',
  'calibration.saveSetup': 'บันทึกเส้นสนาม',
  'calibration.useCamera': 'ใช้ภาพจากกล้อง',
  'calibration.uploadPhoto': 'อัปโหลดรูปสนาม',
  'calibration.cameraError':
    'ปิดสิทธิ์กล้องอยู่ โปรดอนุญาตการใช้กล้องในการตั้งค่าเบราว์เซอร์ แล้วแตะ ลองอีกครั้ง',

  // LiveCameraModal
  'camera.dialogAria': 'โค้ชกล้องสด',
  'camera.title': 'โค้ชกล้องสด',
  'camera.closeAria': 'ปิดโค้ชกล้องสด',
  'camera.statusRunning': 'กำลังติดตามสด',
  'camera.statusStopped': 'หยุดกล้องชั่วคราว',
  'camera.statusCalibrated': 'ตั้งค่าสนามแล้ว',
  'camera.statusUncalibrated': 'ต้องตั้งค่าเส้นสนาม',
  'camera.permissionDenied':
    'ปิดสิทธิ์กล้องอยู่ โปรดอนุญาตการใช้กล้องในการตั้งค่าเบราว์เซอร์ แล้วแตะ ลองอีกครั้ง',
  'camera.tryAgain': 'ลองอีกครั้ง',
  'camera.courtLineSetup': 'ตั้งค่าเส้นสนาม',
  'camera.startCamera': 'เริ่มกล้องสด',
  'camera.stopCamera': 'หยุดกล้อง',
  'camera.drillMode': 'โหมดฝึกซ้อม',
  'camera.rallyMode': 'โหมดแรลลี่',
  'camera.drillFeedStroke': 'ลูกป้อนฝึกซ้อม',
  'camera.voiceReady': 'เสียงพร้อมใช้',
  'camera.voiceOff': 'ปิดเสียง',
  'camera.radarTitle': 'เรดาร์สนามสด',
  'camera.fpsLabel': '{fps} FPS',

  // VideoAnalysisModal
  'video.dialogAria': 'วิเคราะห์วิดีโอแมตช์',
  'video.title': 'วิเคราะห์วิดีโอแมตช์',
  'video.closeAria': 'ปิดการวิเคราะห์วิดีโอแมตช์',
  'video.uploadHeading': 'อัปโหลดคลิปแรลลี่การแข่งขัน',
  'video.uploadDesc':
    'อัปโหลดคลิป MP4 หรือ MOV สั้นๆ (ไม่เกิน 50 MB) เพื่อดูลำดับลูกตีบนสนามแท็กติก',
  'video.chooseVideo': 'เลือกวิดีโอ',
  'video.analyzing': 'กำลังวิเคราะห์ลูกตีในแรลลี่…',
  'video.wakingUp': 'กำลังเปิดระบบวิเคราะห์วิดีโอ…',
  'video.uploadFailed':
    'ไม่สามารถวิเคราะห์วิดีโอได้ ตรวจสอบการเชื่อมต่อและใช้คลิป MP4 หรือ MOV ขนาดไม่เกิน 50 MB',
  'video.trySample': 'ลองคลิปตัวอย่างออฟไลน์',
  'video.sampleModeBadge': 'ตัวอย่างออฟไลน์',
  'video.timelineHeading': 'ลูกตีที่ตรวจพบ',
  'video.noEvents': 'ยังไม่พบลูกตีในแรลลี่',
  'video.applyToCourt': 'แสดงบนสนาม',
  'video.shotCount': '{count} ลูก',
  'video.resetVideo': 'วิเคราะห์คลิปอื่น',
  'video.cameraAngleLabel': 'มุมกล้อง',
  'video.angleCourtLevel': 'ระดับสนาม',
  'video.angleHighAngle': 'มุมสูง',
  'video.errorOffline':
    'คุณกำลังออฟไลน์ กรุณาเชื่อมต่อ Wi-Fi หรืออินเทอร์เน็ตมือถือ หรือใช้ "ลองคลิปตัวอย่างออฟไลน์" ด้านล่าง',
  'video.errorServerUnreachable':
    'ยังไม่สามารถเชื่อมต่อบริการวิเคราะห์วิดีโอได้ในขณะนี้ ตรวจสอบว่าเปิดเซิร์ฟเวอร์โค้ชในเครือข่ายแล้ว หรือใช้ "ลองคลิปตัวอย่างออฟไลน์" ด้านล่าง',
  'video.errorInvalidFile': 'กรุณาเลือกไฟล์วิดีโอ MP4 หรือ MOV ขนาดไม่เกิน 50 MB',
  'video.errorProcessingFailed':
    'ไม่สามารถอ่านลำดับลูกตีจากคลิปนี้ได้ ลองใช้คลิป MP4 หรือ MOV ที่สั้นลง หรือใช้ "ลองคลิปตัวอย่างออฟไลน์" ด้านล่าง',

  // DrillPlanModal
  'drills.dialogAria': 'โปรแกรมฝึกซ้อม',
  'drills.title': 'โปรแกรมฝึกซ้อม',
  'drills.closeAria': 'ปิดโปรแกรมฝึกซ้อม',
  'drills.weaknessProfile': 'จุดที่ควรพัฒนา',
  'drills.resetProfile': 'ล้างข้อมูลจุดอ่อน',
  'drills.weeksOption': '{count} สัปดาห์',
  'drills.weekHeading': 'สัปดาห์ที่ {week}',
  'drills.volumeSets': '{volume} ลูก × {sets} เซต',
  'drills.voiceCue': 'เสียงโค้ช',
  'drills.startInDrillMode': 'เริ่มในโหมดฝึกซ้อม',
  'drills.defaultPlan': 'แผนพื้นฐาน',
  'drills.emptyWeakness':
    'ลองวางลูกแรลลี่บนสนามเพื่อเก็บข้อมูลลูกและโซนที่รับยากที่สุด',
  'drills.focusLabel': 'จุดเน้น',
  'drills.targetZoneLabel': 'โซนเป้าหมาย',

  // PersistentMediaDock
  'dock.loading': 'กำลังโหลดเครื่องมือสื่อ…',
  'dock.minimizeAria': 'ย่อแถบสื่อ',
  'dock.expandAria': 'ขยายแถบสื่อ',
  'dock.stopAria': 'หยุดการติดตามสด',
  'dock.closeAria': 'ปิดแถบสื่อ',
  'dock.prevShotAria': 'ลูกก่อนหน้าในแรลลี่',
  'dock.nextShotAria': 'ลูกถัดไปในแรลลี่',
  'dock.shotProgress': 'ลูกที่ {current}/{total}',
  'dock.activeBadge': 'กำลังทำงาน',
  'dock.practiceDemo': 'เดโมฝึกซ้อม',
  'dock.drillFeedSummary': 'ฝึกซ้อม: {stroke}',
  'dock.hitsCount': '{count} ครั้ง',
};

const TRANSLATIONS: Record<Language, Record<TranslationKey, string>> = {
  en: EN_MESSAGES,
  id: ID_MESSAGES,
  ms: MS_MESSAGES,
  th: TH_MESSAGES,
};

export const ALL_TRANSLATION_KEYS = Object.keys(
  EN_MESSAGES
) as TranslationKey[];

const STROKE_NAMES: Record<Language, Record<number, string>> = {
  en: {
    0: 'Smash',
    1: 'Drop',
    2: 'Clear',
    3: 'Drive',
    4: 'Net Shot',
    5: 'Lift',
    6: 'Push',
    7: 'Block',
    8: 'Short Serve',
    9: 'Long Serve',
    10: 'Serve Start',
  },
  id: {
    0: 'Smes',
    1: 'Dropshot',
    2: 'Lob',
    3: 'Drive',
    4: 'Netting',
    5: 'Angkat',
    6: 'Dorong',
    7: 'Bertahan',
    8: 'Servis Pendek',
    9: 'Servis Panjang',
    10: 'Mulai Servis',
  },
  ms: {
    0: 'Smesy',
    1: 'Drop',
    2: 'Lob',
    3: 'Drive',
    4: 'Jaring',
    5: 'Angkat',
    6: 'Tolak',
    7: 'Pertahanan',
    8: 'Servis Pendek',
    9: 'Servis Panjang',
    10: 'Mula Servis',
  },
  th: {
    0: 'ตบ',
    1: 'หยอด',
    2: 'เคลียร์',
    3: 'ดาด',
    4: 'หน้าเน็ต',
    5: 'งัด',
    6: 'ดัน',
    7: 'รับ',
    8: 'เสิร์ฟสั้น',
    9: 'เสิร์ฟยาว',
    10: 'เริ่มเสิร์ฟ',
  },
};

const PERSONA_NAMES_FULL: Record<Language, Record<Persona, string>> = {
  en: {
    Neutral: 'All',
    INA: 'Indonesia',
    MAS: 'Malaysia',
    THA: 'Thailand',
  },
  id: {
    Neutral: 'Semua',
    INA: 'Indonesia',
    MAS: 'Malaysia',
    THA: 'Thailand',
  },
  ms: {
    Neutral: 'Semua',
    INA: 'Indonesia',
    MAS: 'Malaysia',
    THA: 'Thailand',
  },
  th: {
    Neutral: 'ทั้งหมด',
    INA: 'อินโดนีเซีย',
    MAS: 'มาเลเซีย',
    THA: 'ไทย',
  },
};

const PERSONA_NAMES_COMPACT: Record<Language, Record<Persona, string>> = {
  en: PERSONA_NAMES_FULL.en,
  id: PERSONA_NAMES_FULL.id,
  ms: PERSONA_NAMES_FULL.ms,
  th: {
    Neutral: 'ทั้งหมด',
    INA: 'อินโดฯ',
    MAS: 'มาเลย์',
    THA: 'ไทย',
  },
};

function resolveLanguage(language?: Language): Language {
  if (language && language in TRANSLATIONS) {
    return language;
  }
  return 'en';
}

export function t(
  key: TranslationKey,
  language: Language = 'en',
  params?: Record<string, string | number>
): string {
  const lang = resolveLanguage(language);
  const template = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? String(key);
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, token: string) =>
    token in params ? String(params[token]) : match
  );
}

export function getLocalizedStrokeName(
  code: number,
  language: Language = 'en'
): string {
  const lang = resolveLanguage(language);
  const table = STROKE_NAMES[lang];
  if (Number.isFinite(code)) {
    const normalized = Math.trunc(code);
    if (normalized in table) {
      return table[normalized];
    }
  }
  return table[2];
}

export function getLocalizedPersonaName(
  persona: Persona,
  language: Language = 'en',
  options?: { compact?: boolean }
): string {
  const lang = resolveLanguage(language);
  const table = options?.compact
    ? PERSONA_NAMES_COMPACT[lang]
    : PERSONA_NAMES_FULL[lang];
  return table[persona] ?? PERSONA_NAMES_FULL.en[persona] ?? String(persona);
}

export function formatDifferentialBadge(
  meta: DifferentialBadgeMeta,
  language: Language = 'en'
): string {
  const lang = resolveLanguage(language);
  const delta = Number.isFinite(meta.delta_pct) ? meta.delta_pct : 0;
  const sign = delta >= 0 ? '+' : '';
  const pctStr = Number.isInteger(delta) ? String(delta) : delta.toFixed(1);
  const stroke = getLocalizedStrokeName(meta.stroke_code, lang);
  const persona = getLocalizedPersonaName(meta.persona, lang, {
    compact: false,
  });

  switch (lang) {
    case 'id':
    case 'ms':
      return `${sign}${pctStr}% ${stroke} (gaya ${persona})`;
    case 'th':
      return `${sign}${pctStr}% ${stroke} (สไตล์${persona})`;
    case 'en':
    default:
      return `${sign}${pctStr}% ${stroke} (${persona} style)`;
  }
}

export function getOfflineStatusLabel(
  state: OfflineStatusState,
  language: Language = 'en'
): string {
  const keyMap: Record<OfflineStatusState, TranslationKey> = {
    warming: 'status.warming',
    ready: 'status.ready',
    offline: 'status.offline',
    preview: 'status.preview',
  };
  return t(keyMap[state] ?? 'status.ready', language);
}
