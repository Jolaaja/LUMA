import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import './App.css'
import './Brand.css'
import './Account.css'
import './MobilePolish.css'
import { SafeMarkdown } from './SafeMarkdown'
import { calendarMonthGrid, moveCalendarMonth } from './calendar'
import { playLumaChime, unlockLumaChime, type ChimeTone } from './lumaChime'

type Task = { id: number; title: string; description: string | null; due_date: string | null; schedule_date: string | null; schedule_time: string | null; reminder_at: string | null; duration_minutes: number | null; priority: 'low' | 'medium' | 'high'; completed: boolean; completed_at: string | null; parent_task_id: number | null; goal_id: number | null; recurrence_series_id: string | null; recurrence_frequency: 'daily' | 'weekly' | 'monthly' | null; recurrence_timezone: string | null; recurrence_occurrence: number | null; subtasks?: Task[]; next_occurrence?: Task | null; created_at?: string }
type Draft = { title: string; description: string; due_date: string; schedule_date: string; schedule_time: string; reminder_at: string; duration_minutes: number; priority: Task['priority']; parent_task_id: number | null; goal_id: number | null; recurrence_frequency: Task['recurrence_frequency']; recurrence_timezone: string }
type HabitCheckIn = { id: number; completed_on: string }
type Habit = { id: number; title: string; description: string | null; target_per_week: number; check_ins: HabitCheckIn[] }
type HabitDraft = { title: string; description: string; target_per_week: number }
type Note = { id: number; title: string; content: string | null; content_format: 'plain' | 'markdown'; category: string | null; tags: string[] | null; pinned: boolean; favorite: boolean; archived: boolean; updated_at: string }
type NoteDraft = { title: string; content: string; content_format: 'plain' | 'markdown'; category: string; tags: string[]; pinned: boolean; favorite: boolean; archived: boolean }
type Milestone = { id: number; goal_id: number; title: string; completed: boolean }
type Goal = { id: number; title: string; description: string | null; category: string | null; start_date: string; deadline: string | null; status: 'active' | 'completed' | 'paused'; milestones: Milestone[]; tasks?: Task[] }
type GoalDraft = { title: string; description: string; category: string; start_date: string; deadline: string; status: Goal['status'] }
type MoneyTransaction = { id: number; type: 'income' | 'expense'; amount: string; category: string; description: string | null; transaction_date: string }
type Budget = { id: number; category: string; period: string; amount: string }
type TransactionDraft = { type: MoneyTransaction['type']; amount: string; category: string; description: string; transaction_date: string }
type BudgetDraft = { category: string; period: string; amount: string }
type SearchResult = { title: string; detail: string; view: 'today' | 'all' | 'notes' | 'goals' | 'finance'; action?: 'task' }
type InterfaceLanguage = 'en' | 'id' | 'es' | 'zh'
type Preferences = { displayName: string; theme: 'dark' | 'light' | 'auto'; weekStartsOn: 0 | 1; currency: 'IDR' | 'USD'; locale: 'id-ID' | 'en-US' | 'es-ES' | 'zh-CN'; language: InterfaceLanguage; remindersEnabled: boolean; chimeEnabled: boolean; chimeVolume: number; chimeTone: ChimeTone; browserAlarmNotifications: boolean }
type AuthUser = { id: number; name: string; email: string; email_verified_at: string | null }
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> }
const defaultPreferences: Preferences = { displayName: 'Your workspace', theme: 'dark', weekStartsOn: 1, currency: 'IDR', locale: 'en-US', language: 'en', remindersEnabled: false, chimeEnabled: false, chimeVolume: 65, chimeTone: 'signature', browserAlarmNotifications: false }
const languageLocales: Record<InterfaceLanguage, Preferences['locale']> = { en: 'en-US', id: 'id-ID', es: 'es-ES', zh: 'zh-CN' }
const installCopy: Record<InterfaceLanguage, Record<string, string>> = {
  en: { installed: 'LUMA is installed', ready: 'Take LUMA with you', installedHint: 'Open it from your home screen or app list.', hint: 'Install the app shortcut for a focused, full-screen experience. Your data still syncs through your account.', install: 'Install LUMA', show: 'How to install', hide: 'Hide instructions', android: 'Android', ios: 'iPhone or iPad', computer: 'Computer', androidHow: 'Open this page in Chrome, then choose Install app or Add to Home screen from the menu.', iosHow: 'Open in Safari, tap Share, then Add to Home Screen.', computerHow: 'In Chrome or Edge, use the install icon in the address bar or choose Install LUMA from the browser menu.' },
  id: { installed: 'LUMA sudah terpasang', ready: 'Bawa LUMA ke mana saja', installedHint: 'Buka dari layar utama atau daftar aplikasi.', hint: 'Pasang pintasan aplikasi untuk pengalaman layar penuh. Data tetap disinkronkan melalui akun Anda.', install: 'Pasang LUMA', show: 'Cara memasang', hide: 'Sembunyikan petunjuk', android: 'Android', ios: 'iPhone atau iPad', computer: 'Komputer', androidHow: 'Buka halaman ini di Chrome, lalu pilih Instal aplikasi atau Tambahkan ke layar utama dari menu.', iosHow: 'Buka di Safari, ketuk Bagikan, lalu Tambahkan ke Layar Utama.', computerHow: 'Di Chrome atau Edge, gunakan ikon instal di bilah alamat atau pilih Instal LUMA dari menu browser.' },
  es: { installed: 'LUMA está instalada', ready: 'Lleva LUMA contigo', installedHint: 'Ábrela desde la pantalla de inicio o la lista de aplicaciones.', hint: 'Instala el acceso directo para usarla a pantalla completa. Tus datos seguirán sincronizados con tu cuenta.', install: 'Instalar LUMA', show: 'Cómo instalar', hide: 'Ocultar instrucciones', android: 'Android', ios: 'iPhone o iPad', computer: 'Ordenador', androidHow: 'Abre esta página en Chrome y elige Instalar aplicación o Añadir a pantalla de inicio en el menú.', iosHow: 'Ábrela en Safari, toca Compartir y después Añadir a pantalla de inicio.', computerHow: 'En Chrome o Edge, usa el icono de instalación de la barra de direcciones o el menú del navegador.' },
  zh: { installed: 'LUMA 已安装', ready: '随时使用 LUMA', installedHint: '可从主屏幕或应用列表打开。', hint: '安装应用快捷方式，获得专注的全屏体验。数据仍会通过帐户同步。', install: '安装 LUMA', show: '安装方法', hide: '收起说明', android: 'Android', ios: 'iPhone 或 iPad', computer: '电脑', androidHow: '在 Chrome 中打开此页面，然后从菜单选择安装应用或添加到主屏幕。', iosHow: '在 Safari 中打开，轻点分享，然后选择添加到主屏幕。', computerHow: '在 Chrome 或 Edge 中点击地址栏的安装图标，或从浏览器菜单选择安装 LUMA。' },
}
const installTr = (key: string) => installCopy[readPreferences().language][key] ?? key
const chimeStrings: Record<InterfaceLanguage, Record<string, string>> = {
  en: { title: 'LUMA Chime', description: 'A gentle three-note LUMA sound for task alarms. Free to use, with no external service.', enable: 'Enable LUMA Chime', disable: 'Turn LUMA Chime off', preview: 'Preview sound', volume: 'Volume', tone: 'Sound style', signature: 'LUMA signature', soft: 'Soft', bright: 'Bright', browser: 'Show a browser notification for alarms', browserHint: 'Browser notifications need permission. Keep LUMA open for the in-app alarm; use Push reminders for alerts while it is closed.', taskHint: 'Set a reminder time. LUMA Chime rings while the app is open; Push reminders can reach you while it is closed.', setupHint: 'Want a phone notification when LUMA is closed? Enable Push reminders for this device.', enableOnDevice: 'Enable push on this phone', activeHint: 'Push reminders are on for this device. The reminder above will send a phone notification.', connecting: 'Connecting?', due: 'Your reminder is due', complete: 'Mark task complete', snooze: 'Snooze 10 minutes', dismiss: 'Dismiss alarm', snoozed: 'Reminder snoozed for 10 minutes.', snoozeError: 'Could not snooze this reminder. Please try again.', permission: 'Browser notification permission was not granted.', soundReady: 'LUMA Chime is ready on this device.', soundBlocked: 'Tap Preview sound to enable audio on this device.' },
  id: { title: 'LUMA Chime', description: 'Bunyi khas LUMA tiga nada yang lembut untuk alarm tugas. Gratis tanpa layanan eksternal.', enable: 'Aktifkan LUMA Chime', disable: 'Matikan LUMA Chime', preview: 'Coba bunyi', volume: 'Volume', tone: 'Gaya bunyi', signature: 'Khas LUMA', soft: 'Lembut', bright: 'Jernih', browser: 'Tampilkan notifikasi browser untuk alarm', browserHint: 'Notifikasi browser perlu izin. Biarkan LUMA terbuka agar alarm dalam aplikasi berfungsi; gunakan Pengingat push jika LUMA tertutup.', taskHint: 'Atur waktu pengingat. LUMA Chime berbunyi saat aplikasi terbuka; Pengingat push dapat memberi notifikasi saat aplikasi tertutup.', setupHint: 'Mau notif HP saat LUMA tertutup? Aktifkan Pengingat push di perangkat ini.', enableOnDevice: 'Aktifkan notif di HP ini', activeHint: 'Pengingat push aktif di perangkat ini. Reminder di atas akan mengirim notif ke HP.', connecting: 'Menghubungkan?', due: 'Waktu pengingatmu tiba', complete: 'Tandai tugas selesai', snooze: 'Tunda 10 menit', dismiss: 'Tutup alarm', snoozed: 'Pengingat ditunda 10 menit.', snoozeError: 'Pengingat gagal ditunda. Coba lagi.', permission: 'Izin notifikasi browser belum diberikan.', soundReady: 'LUMA Chime siap di perangkat ini.', soundBlocked: 'Ketuk Coba bunyi untuk mengaktifkan audio di perangkat ini.' },
  es: { title: 'LUMA Chime', description: 'Un sonido LUMA suave de tres notas para las alarmas. Gratis y sin servicios externos.', enable: 'Activar LUMA Chime', disable: 'Desactivar LUMA Chime', preview: 'Probar sonido', volume: 'Volumen', tone: 'Estilo de sonido', signature: 'Firma LUMA', soft: 'Suave', bright: 'Claro', browser: 'Mostrar notificaciones del navegador para las alarmas', browserHint: 'Las notificaciones necesitan permiso. Mantén LUMA abierta para la alarma de la aplicación; usa los recordatorios push si está cerrada.', taskHint: 'Define una hora de recordatorio. LUMA Chime suena con la aplicación abierta; los recordatorios push pueden avisarte si está cerrada.', setupHint: '¿Quieres una notificación cuando LUMA esté cerrada? Activa los recordatorios push en este dispositivo.', enableOnDevice: 'Activar notificaciones en este teléfono', activeHint: 'Los recordatorios push están activos en este dispositivo. El recordatorio enviará una notificación.', connecting: 'Conectando?', due: 'Tu recordatorio ya está aquí', complete: 'Marcar tarea como completada', snooze: 'Posponer 10 minutos', dismiss: 'Cerrar alarma', snoozed: 'Recordatorio pospuesto 10 minutos.', snoozeError: 'No se pudo posponer el recordatorio. Inténtalo de nuevo.', permission: 'No se concedió permiso para las notificaciones del navegador.', soundReady: 'LUMA Chime está listo en este dispositivo.', soundBlocked: 'Toca Probar sonido para activar el audio en este dispositivo.' },
  zh: { title: 'LUMA Chime', description: 'LUMA 专属的轻柔三音任务提醒。免费使用，无需外部服务。', enable: '启用 LUMA Chime', disable: '关闭 LUMA Chime', preview: '试听声音', volume: '音量', tone: '音色', signature: 'LUMA 专属', soft: '柔和', bright: '清亮', browser: '为提醒显示浏览器通知', browserHint: '浏览器通知需要授权。应用内闹铃需保持 LUMA 打开；关闭时可使用推送提醒。', taskHint: '设置提醒时间。LUMA Chime 会在应用打开时响起；应用关闭时可通过推送提醒通知。', setupHint: '想在 LUMA 关闭时收到手机通知？请在此设备启用推送提醒。', enableOnDevice: '在此手机启用推送提醒', activeHint: '此设备的推送提醒已启用。上方的提醒时间到达时会通知手机。', connecting: '正在连接?', due: '提醒时间到了', complete: '标记任务完成', snooze: '延后 10 分钟', dismiss: '关闭提醒', snoozed: '提醒已延后 10 分钟。', snoozeError: '无法延后此提醒，请重试。', permission: '尚未获得浏览器通知权限。', soundReady: 'LUMA Chime 已在此设备上就绪。', soundBlocked: '点击试听声音以启用此设备的音频。' },
}
const chimeText = (key: string, language: InterfaceLanguage = readPreferences().language) => chimeStrings[language][key] ?? key
function readPreferences(): Preferences { try { return { ...defaultPreferences, ...JSON.parse(localStorage.getItem('luma:preferences') || '{}') } } catch { return defaultPreferences } }
const getLocale = () => readPreferences().locale
const languageStrings: Partial<Record<InterfaceLanguage, Record<string, string>>> = {
  id: { Overview: 'Ringkasan', Today: 'Hari ini', Planner: 'Perencana', Habits: 'Kebiasaan', Notes: 'Catatan', Goals: 'Tujuan', Finance: 'Keuangan', Insights: 'Analitik', Settings: 'Pengaturan', 'All tasks': 'Semua tugas', More: 'Lainnya', 'Your workspace': 'Ruang kerja Anda', Appearance: 'Tampilan', 'Calendar rhythm': 'Kalender', Language: 'Bahasa', 'Interface language': 'Bahasa antarmuka', 'Regional format': 'Format regional', 'Currency display': 'Tampilan mata uang', 'Sign in': 'Masuk', 'Create account': 'Buat akun', 'Welcome back.': 'Selamat datang kembali.', 'Create your space.': 'Buat ruang Anda.', 'Email address': 'Alamat email', Password: 'Kata sandi', 'New password': 'Kata sandi baru', 'Find your way back.': 'Pulihkan akses akun.', 'Choose a new password.': 'Buat kata sandi baru.', 'Send reset link': 'Kirim tautan reset', 'Update password': 'Ubah kata sandi', 'MAKE THIS SPACE YOURS': 'ATUR RUANG KERJAMU', 'Settle into your own rhythm.': 'Atur ritmemu sendiri.', 'Preferences are saved in this browser.': 'Preferensi disimpan di browser ini.', 'Display name': 'Nama tampilan', 'Task reminders': 'Pengingat tugas', 'Turn reminders off': 'Matikan pengingat', 'Enable browser reminders': 'Aktifkan pengingat browser', 'Currency': 'Mata uang', 'Your data, in your hands': 'Datamu tetap dalam kendalimu', 'Export data as JSON': 'Ekspor data sebagai JSON' },
  es: { Overview: 'Resumen', Today: 'Hoy', Planner: 'Planificador', Habits: 'Hábitos', Notes: 'Notas', Goals: 'Objetivos', Finance: 'Finanzas', Insights: 'Análisis', Settings: 'Ajustes', 'All tasks': 'Todas las tareas', More: 'Más', 'Your workspace': 'Tu espacio', Appearance: 'Apariencia', 'Calendar rhythm': 'Calendario', Language: 'Idioma', 'Interface language': 'Idioma de la interfaz', 'Regional format': 'Formato regional', 'Currency display': 'Moneda', 'Sign in': 'Iniciar sesión', 'Create account': 'Crear cuenta', 'Welcome back.': 'Qué bueno verte.', 'Create your space.': 'Crea tu espacio.', 'Email address': 'Correo electrónico', Password: 'Contraseña', 'New password': 'Nueva contraseña', 'Find your way back.': 'Recupera el acceso.', 'Choose a new password.': 'Elige una contraseña nueva.', 'Send reset link': 'Enviar enlace', 'Update password': 'Cambiar contraseña', 'MAKE THIS SPACE YOURS': 'PERSONALIZA TU ESPACIO', 'Settle into your own rhythm.': 'Encuentra tu propio ritmo.', 'Preferences are saved in this browser.': 'Las preferencias se guardan en este navegador.', 'Display name': 'Nombre visible', 'Task reminders': 'Recordatorios de tareas', 'Turn reminders off': 'Desactivar recordatorios', 'Enable browser reminders': 'Activar recordatorios', 'Currency': 'Moneda', 'Your data, in your hands': 'Tus datos, bajo tu control', 'Export data as JSON': 'Exportar datos como JSON' },
  zh: {
    Overview: '总览', Today: '今天', Planner: '计划', Habits: '习惯', Notes: '笔记', Goals: '目标', Finance: '财务', Insights: '洞察', Settings: '设置', 'All tasks': '所有任务', More: '更多', WORKSPACE: '工作空间',
    'Your workspace': '你的工作空间', Appearance: '外观', 'Calendar rhythm': '日历设置', Language: '语言', 'Interface language': '界面语言', 'Regional format': '地区格式', 'Currency display': '货币显示', 'Sign in': '登录', 'Create account': '创建账户', 'Welcome back.': '欢迎回来。', 'Create your space.': '创建你的空间。', 'Email address': '电子邮箱', Password: '密码', 'New password': '新密码', 'Find your way back.': '找回账户访问权限。', 'Choose a new password.': '设置新密码。', 'Send reset link': '发送重置链接', 'Update password': '更新密码', 'MAKE THIS SPACE YOURS': '打造你的专属空间', 'Settle into your own rhythm.': '按自己的节奏安排。', 'Preferences are saved in this browser.': '偏好设置保存在此浏览器中。', 'Display name': '显示名称', 'Task reminders': '任务提醒', 'Turn reminders off': '关闭提醒', 'Enable browser reminders': '启用浏览器提醒', Currency: '货币', 'Your data, in your hands': '数据由你掌控', 'Export data as JSON': '导出 JSON 数据',
    'Choose the language used across LUMA.': '选择 LUMA 使用的界面语言。', 'Set how dates and times are displayed.': '设置日期和时间的显示方式。', Format: '格式', 'Allow notifications for this site in your browser settings first.': '请先在浏览器设置中允许此网站发送通知。', 'Receive browser alerts for task reminders while LUMA is open.': 'LUMA 开启时接收任务提醒通知。', 'Set how finance amounts are shown.': '设置金额的显示方式。', 'Changing this label does not convert stored amounts.': '更改此选项不会转换已保存的金额。', 'Download the records currently in your LUMA database.': '下载当前保存在 LUMA 数据库中的记录。', 'These choices stay on this device.': '这些设置保存在此设备上。', 'Search everything': '搜索所有内容', 'Search tasks, notes, goals, transactions…': '搜索任务、笔记、目标和交易…', 'Try again': '重试', 'Nothing pressing today.': '今天没有紧急事项。', 'Leave a little room for yourself.': '也给自己留一点空间。', 'Give something a direction.': '为一件重要的事设定方向。', 'Explore goals': '查看目标', 'A little clarity goes a long way.': '一点清晰，就能带来改变。',
  },
}
const featureStrings: Partial<Record<InterfaceLanguage, Record<string, string>>> = {
  id: {
    'Good morning': 'Selamat pagi', 'Good afternoon': 'Selamat siang', 'Good evening': 'Selamat malam', 'let’s make today count.': 'mari manfaatkan hari ini.', 'A little clarity goes a long way.': 'Sedikit kejelasan bisa membawa perubahan.', 'New task': 'Tugas baru', 'A fresh start.': 'Awal yang baru.', 'task complete today.': 'tugas selesai hari ini.', 'tasks complete today.': 'tugas selesai hari ini.', 'things on your plate today': 'hal yang perlu kamu urus hari ini', 'Today’s focus': 'Fokus hari ini', 'The important things, in one place.': 'Hal penting, di satu tempat.', 'Everything you’re keeping track of.': 'Semua yang sedang kamu catat.', 'Add task': 'Tambah tugas', 'Nothing urgent on your list': 'Tidak ada yang mendesak', 'No matching tasks': 'Tidak ada tugas yang cocok', 'Try another search.': 'Coba kata pencarian lain.', 'Enjoy the space, or add a task for later.': 'Nikmati waktu luang, atau tambahkan tugas nanti.', 'Create a task': 'Buat tugas', 'Getting things ready…': 'Menyiapkan ruang kerjamu…', 'Loading your agenda…': 'Memuat agenda…', 'MAKE SPACE FOR WHAT MATTERS': 'BERI RUANG UNTUK YANG PENTING', 'Your week, with room to breathe.': 'Minggumu, dengan ruang untuk bernapas.', 'Plan gently. Leave a little space between things.': 'Rencanakan dengan tenang. Sisakan jeda di antaranya.', 'Plan a task': 'Jadwalkan tugas', 'DAY PLAN': 'RENCANA HARI INI', 'ANYTIME': 'KAPAN SAJA', 'A clear day is a good plan, too.': 'Hari yang lapang juga rencana yang baik.', 'Add something to this day': 'Tambahkan sesuatu ke hari ini', 'SMALL THINGS, DONE OFTEN': 'HAL KECIL, DILAKUKAN RUTIN', 'Keep a promise': 'Tepati janji', 'to yourself.': 'pada dirimu.', 'Consistency is built one ordinary day at a time.': 'Konsistensi tumbuh dari hari-hari biasa.', 'New habit': 'Kebiasaan baru', 'small wins this week': 'pencapaian kecil minggu ini', 'check-ins is your weekly rhythm': 'cek masuk adalah ritme mingguanmu', 'Create a habit to begin tracking': 'Buat kebiasaan untuk mulai mencatat', 'Loading your habits…': 'Memuat kebiasaan…', 'Make a little room for a good thing.': 'Sisakan ruang untuk hal baik.', 'Create your first habit': 'Buat kebiasaan pertamamu', 'A SMALL PROMISE': 'JANJI KECIL', 'What would you like to repeat?': 'Apa yang ingin kamu lakukan rutin?', 'Habit name': 'Nama kebiasaan', 'Why it matters': 'Mengapa ini penting', 'A gentle weekly target': 'Target mingguan yang realistis', 'Add habit': 'Tambah kebiasaan', 'Save habit': 'Simpan kebiasaan',
    'Workspace': 'Ruang kerja', 'Open planner': 'Buka perencana', 'Today’s agenda': 'Agenda hari ini', 'YOUR NEXT FEW STEPS': 'LANGKAH BERIKUTNYA', 'A LONGER VIEW': 'GAMBARAN JANGKA PANJANG', 'On the horizon': 'Dalam rencana', 'See all →': 'Lihat semua →', 'Give something a direction.': 'Beri arah pada sesuatu yang penting.', 'Explore goals': 'Lihat tujuan', 'Leave a little room for yourself.': 'Sisakan sedikit ruang untuk dirimu.',
    'Your tasks couldn’t be loaded.': 'Tugas tidak dapat dimuat.', 'Your agenda couldn’t be loaded.': 'Agenda tidak dapat dimuat.', 'Your habits couldn’t be loaded.': 'Kebiasaan tidak dapat dimuat.', 'Use Retry above to try again.': 'Pilih Coba lagi di atas untuk mengulangi.',
  },
  es: {
    'Good morning': 'Buenos días', 'Good afternoon': 'Buenas tardes', 'Good evening': 'Buenas noches', 'let’s make today count.': 'hagamos que hoy valga la pena.', 'A little clarity goes a long way.': 'Un poco de claridad ayuda mucho.', 'New task': 'Nueva tarea', 'A fresh start.': 'Un nuevo comienzo.', 'task complete today.': 'tarea completada hoy.', 'tasks complete today.': 'tareas completadas hoy.', 'things on your plate today': 'cosas pendientes para hoy', 'Today’s focus': 'Enfoque de hoy', 'The important things, in one place.': 'Lo importante, en un solo lugar.', 'Everything you’re keeping track of.': 'Todo lo que estás siguiendo.', 'Add task': 'Añadir tarea', 'Nothing urgent on your list': 'No hay nada urgente', 'No matching tasks': 'No hay tareas coincidentes', 'Try another search.': 'Prueba otra búsqueda.', 'Enjoy the space, or add a task for later.': 'Disfruta del espacio o añade una tarea para después.', 'Create a task': 'Crear tarea', 'Getting things ready…': 'Preparando tu espacio…', 'Loading your agenda…': 'Cargando tu agenda…', 'MAKE SPACE FOR WHAT MATTERS': 'HAZ ESPACIO PARA LO IMPORTANTE', 'Your week, with room to breathe.': 'Tu semana, con espacio para respirar.', 'Plan gently. Leave a little space between things.': 'Planifica con calma y deja espacio entre las cosas.', 'Plan a task': 'Planificar tarea', 'DAY PLAN': 'PLAN DEL DÍA', 'ANYTIME': 'EN CUALQUIER MOMENTO', 'A clear day is a good plan, too.': 'Un día despejado también es un buen plan.', 'Add something to this day': 'Añadir algo a este día', 'SMALL THINGS, DONE OFTEN': 'PEQUEÑAS COSAS, CON CONSTANCIA', 'Keep a promise': 'Cumple una promesa', 'to yourself.': 'contigo.', 'Consistency is built one ordinary day at a time.': 'La constancia se construye día a día.', 'New habit': 'Nuevo hábito', 'small wins this week': 'pequeños logros esta semana', 'check-ins is your weekly rhythm': 'registros marcan tu ritmo semanal', 'Create a habit to begin tracking': 'Crea un hábito para empezar a seguirlo', 'Loading your habits…': 'Cargando tus hábitos…', 'Make a little room for a good thing.': 'Haz un poco de espacio para algo bueno.', 'Create your first habit': 'Crear tu primer hábito', 'A SMALL PROMISE': 'UN PEQUEÑO COMPROMISO', 'What would you like to repeat?': '¿Qué te gustaría repetir?', 'Habit name': 'Nombre del hábito', 'Why it matters': 'Por qué importa', 'A gentle weekly target': 'Un objetivo semanal realista', 'Add habit': 'Añadir hábito', 'Save habit': 'Guardar hábito',
    'Workspace': 'Espacio de trabajo', 'Open planner': 'Abrir planificador', 'Today’s agenda': 'Agenda de hoy', 'YOUR NEXT FEW STEPS': 'TUS PRÓXIMOS PASOS', 'A LONGER VIEW': 'UNA MIRADA A LARGO PLAZO', 'On the horizon': 'En el horizonte', 'See all →': 'Ver todo →', 'Give something a direction.': 'Dale rumbo a algo importante.', 'Explore goals': 'Ver objetivos', 'Leave a little room for yourself.': 'Deja un poco de espacio para ti.',
    'Your tasks couldn’t be loaded.': 'No se pudieron cargar tus tareas.', 'Your agenda couldn’t be loaded.': 'No se pudo cargar tu agenda.', 'Your habits couldn’t be loaded.': 'No se pudieron cargar tus hábitos.', 'Use Retry above to try again.': 'Usa Reintentar arriba para volver a intentarlo.',
  },
  zh: {
    'Good morning': '早上好', 'Good afternoon': '下午好', 'Good evening': '晚上好', 'let’s make today count.': '让今天过得更有意义。', 'A little clarity goes a long way.': '一点清晰，便能带来改变。', 'New task': '新建任务', 'A fresh start.': '从新的一天开始。', 'task complete today.': '项任务已于今天完成。', 'tasks complete today.': '项任务已于今天完成。', 'things on your plate today': '项待办事项', 'Today’s focus': '今日重点', 'The important things, in one place.': '把重要的事情放在一起。', 'Everything you’re keeping track of.': '你正在跟进的所有事项。', 'Add task': '添加任务', 'Nothing urgent on your list': '目前没有紧急事项', 'No matching tasks': '没有匹配的任务', 'Try another search.': '试试其他关键词。', 'Enjoy the space, or add a task for later.': '享受这段空闲，或添加稍后要做的任务。', 'Create a task': '创建任务', 'Getting things ready…': '正在准备你的空间…', 'Loading your agenda…': '正在加载日程…', 'MAKE SPACE FOR WHAT MATTERS': '为重要的事情留出空间', 'Your week, with room to breathe.': '给这一周留一些从容的空间。', 'Plan gently. Leave a little space between things.': '从容安排，在事项之间留出空隙。', 'Plan a task': '安排任务', 'DAY PLAN': '每日计划', 'ANYTIME': '不限时间', 'A clear day is a good plan, too.': '留白的一天，也是好计划。', 'Add something to this day': '为今天添加事项', 'SMALL THINGS, DONE OFTEN': '小事常做，习惯自成', 'Keep a promise': '坚持一个约定', 'to yourself.': '给自己。', 'Consistency is built one ordinary day at a time.': '坚持来自每一个平凡的日子。', 'New habit': '新建习惯', 'small wins this week': '本周的小小进展', 'check-ins is your weekly rhythm': '次打卡构成你的每周节奏', 'Create a habit to begin tracking': '创建习惯以开始记录', 'Loading your habits…': '正在加载习惯…', 'Make a little room for a good thing.': '为一件好事留点空间。', 'Create your first habit': '创建第一个习惯', 'A SMALL PROMISE': '一个小小的约定', 'What would you like to repeat?': '你想养成什么习惯？', 'Habit name': '习惯名称', 'Why it matters': '为什么这很重要', 'A gentle weekly target': '轻松可行的每周目标', 'Add habit': '添加习惯', 'Save habit': '保存习惯',
    'Workspace': '工作空间', 'Open planner': '打开计划', 'Today’s agenda': '今日安排', 'YOUR NEXT FEW STEPS': '接下来的几步', 'A LONGER VIEW': '长远规划', 'On the horizon': '未来计划', 'See all →': '查看全部 →', 'Give something a direction.': '为重要的事情设定方向。', 'Explore goals': '查看目标', 'Leave a little room for yourself.': '也给自己留一点空间。',
    'Your tasks couldn’t be loaded.': '无法加载任务。', 'Your agenda couldn’t be loaded.': '无法加载日程。', 'Your habits couldn’t be loaded.': '无法加载习惯。', 'Use Retry above to try again.': '请点击上方“重试”。',
  },
}
const settingsStrings: Partial<Record<InterfaceLanguage, Record<string, string>>> = {
  id: { 'A name for this personal space.': 'Nama untuk ruang pribadimu.', 'Choose a fixed theme or switch automatically at night.': 'Pilih tema tetap atau beralih otomatis saat malam.', Theme: 'Tema', Dark: 'Gelap', Light: 'Terang', 'Auto · dark from 6 PM to 6 AM': 'Otomatis · gelap pukul 18.00–06.00', 'Choose which day begins your week.': 'Pilih hari pertama dalam minggumu.', 'Week starts on': 'Minggu dimulai pada', Monday: 'Senin', Sunday: 'Minggu', 'Receive browser alerts for task reminders while LUMA is open.': 'Terima pengingat tugas melalui browser saat LUMA terbuka.', 'Allow notifications for this site in your browser settings first.': 'Izinkan notifikasi situs ini di pengaturan browser terlebih dahulu.', 'Set how finance amounts are shown.': 'Atur cara menampilkan jumlah keuangan.', 'Indonesian Rupiah (IDR)': 'Rupiah Indonesia (IDR)', 'US Dollar (USD)': 'Dolar AS (USD)', 'Changing this label does not convert stored amounts.': 'Mengubah label ini tidak mengonversi jumlah yang tersimpan.', 'Download the records currently in your LUMA database.': 'Unduh catatan yang tersimpan di database LUMA.', 'QUICK KEYS': 'PINTASAN', 'Search everything': 'Cari semua data', 'Close a dialog': 'Tutup dialog' },
  es: { 'A name for this personal space.': 'Un nombre para este espacio personal.', 'Choose a fixed theme or switch automatically at night.': 'Elige un tema fijo o cambia automáticamente por la noche.', Theme: 'Tema', Dark: 'Oscuro', Light: 'Claro', 'Auto · dark from 6 PM to 6 AM': 'Automático · oscuro de 18:00 a 06:00', 'Choose which day begins your week.': 'Elige qué día comienza la semana.', 'Week starts on': 'La semana comienza el', Monday: 'Lunes', Sunday: 'Domingo', 'Receive browser alerts for task reminders while LUMA is open.': 'Recibe avisos del navegador para tus tareas mientras LUMA está abierto.', 'Allow notifications for this site in your browser settings first.': 'Primero permite las notificaciones de este sitio en el navegador.', 'Set how finance amounts are shown.': 'Elige cómo se muestran las cantidades.', 'Indonesian Rupiah (IDR)': 'Rupia indonesia (IDR)', 'US Dollar (USD)': 'Dólar estadounidense (USD)', 'Changing this label does not convert stored amounts.': 'Cambiar esta etiqueta no convierte los importes guardados.', 'Download the records currently in your LUMA database.': 'Descarga los registros guardados en tu base de datos de LUMA.', 'QUICK KEYS': 'ATAJOS', 'Search everything': 'Buscar en todo', 'Close a dialog': 'Cerrar un diálogo' },
  zh: { 'A name for this personal space.': '为你的个人空间命名。', 'Choose a fixed theme or switch automatically at night.': '选择固定主题，或在夜间自动切换。', Theme: '主题', Dark: '深色', Light: '浅色', 'Auto · dark from 6 PM to 6 AM': '自动 · 18:00 至 06:00 使用深色', 'Choose which day begins your week.': '选择每周的开始日期。', 'Week starts on': '每周开始于', Monday: '星期一', Sunday: '星期日', 'Receive browser alerts for task reminders while LUMA is open.': 'LUMA 开启时，通过浏览器接收任务提醒。', 'Allow notifications for this site in your browser settings first.': '请先在浏览器设置中允许此网站发送通知。', 'Set how finance amounts are shown.': '设置金额的显示方式。', 'Indonesian Rupiah (IDR)': '印度尼西亚卢比（IDR）', 'US Dollar (USD)': '美元（USD）', 'Changing this label does not convert stored amounts.': '更改此选项不会转换已保存的金额。', 'Download the records currently in your LUMA database.': '下载当前保存在 LUMA 数据库中的记录。', 'QUICK KEYS': '快捷键', 'Search everything': '搜索所有内容', 'Close a dialog': '关闭对话框' },
}
const overviewStrings: Partial<Record<InterfaceLanguage, Record<string, string>>> = {
  id: { 'let’s make today count.': 'mari manfaatkan hari ini.', 'Open planner': 'Buka perencana', 'TODAY’S OPEN TASKS': 'TUGAS TERBUKA HARI INI', 'HABITS CHECKED IN': 'KEBIASAAN DICENTANG', 'ACTIVE GOALS': 'TUJUAN AKTIF', 'SPENT THIS MONTH': 'PENGELUARAN BULAN INI', 'completed today': 'selesai hari ini', 'Keep your own rhythm': 'Jaga ritmemu sendiri', 'Growing at your pace': 'Berkembang sesuai ritmemu', 'From your recorded expenses': 'Dari pengeluaran yang kamu catat', 'YOUR NEXT FEW STEPS': 'LANGKAH BERIKUTNYA', 'A LONGER VIEW': 'GAMBARAN JANGKA PANJANG', 'Today’s details couldn’t be loaded.': 'Agenda hari ini tidak dapat dimuat.', 'Your goals couldn’t be loaded.': 'Tujuanmu tidak dapat dimuat.', 'Loading your overview…': 'Memuat ringkasan…', 'completed today.': 'selesai hari ini.', 'task completed today.': 'tugas selesai hari ini.' },
  es: { 'let’s make today count.': 'hagamos que hoy valga la pena.', 'Open planner': 'Abrir planificador', 'TODAY’S OPEN TASKS': 'TAREAS ABIERTAS DE HOY', 'HABITS CHECKED IN': 'HÁBITOS REGISTRADOS', 'ACTIVE GOALS': 'OBJETIVOS ACTIVOS', 'SPENT THIS MONTH': 'GASTOS DE ESTE MES', 'completed today': 'completadas hoy', 'Keep your own rhythm': 'Mantén tu propio ritmo', 'Growing at your pace': 'Crece a tu ritmo', 'From your recorded expenses': 'Según tus gastos registrados', 'YOUR NEXT FEW STEPS': 'TUS PRÓXIMOS PASOS', 'A LONGER VIEW': 'UNA MIRADA A LARGO PLAZO', 'Today’s details couldn’t be loaded.': 'No se pudieron cargar los detalles de hoy.', 'Your goals couldn’t be loaded.': 'No se pudieron cargar tus objetivos.', 'Loading your overview…': 'Cargando el resumen…', 'completed today.': 'completadas hoy.', 'task completed today.': 'tarea completada hoy.' },
  zh: { 'let’s make today count.': '让今天过得更有意义。', 'Open planner': '打开计划', 'TODAY’S OPEN TASKS': '今日未完成任务', 'HABITS CHECKED IN': '已打卡习惯', 'ACTIVE GOALS': '进行中的目标', 'SPENT THIS MONTH': '本月支出', 'completed today': '今天已完成', 'Keep your own rhythm': '保持自己的节奏', 'Growing at your pace': '按自己的节奏成长', 'From your recorded expenses': '根据你记录的支出', 'YOUR NEXT FEW STEPS': '接下来的几步', 'A LONGER VIEW': '长远规划', 'Today’s details couldn’t be loaded.': '无法加载今日安排。', 'Your goals couldn’t be loaded.': '无法加载目标。', 'Loading your overview…': '正在加载总览…', 'completed today.': '项任务已于今天完成。', 'task completed today.': '项任务已于今天完成。', Workspace: '工作空间', Tasks: '任务', 'All tasks': '所有任务', 'Sign out': '退出登录', 'TODAY’S FOCUS': '今日重点', 'Today’s focus': '今日重点', 'The important things, in one place.': '把重要的事情放在一起。', 'Everything you’re keeping track of.': '你正在跟进的所有事项。', 'Add task': '添加任务', 'COMPLETED': '已完成', 'Make room for what matters.': '为重要的事情留出空间。', 'Search everything': '搜索所有内容' },
}
const additionalStrings: Partial<Record<InterfaceLanguage, Record<string, string>>> = {
  id: { 'Your week,': 'Minggumu,', 'with room to breathe.': 'dengan ruang untuk bernapas.', 'Previous week': 'Minggu sebelumnya', 'Next week': 'Minggu berikutnya', 'Today’s agenda': 'Agenda hari ini', 'See all →': 'Lihat semua →', Target: 'Target', 'No target date': 'Tanpa tanggal target', 'Habit data is temporarily unavailable': 'Data kebiasaan sementara tidak tersedia', 'Start with one habit you’d like to make part of your week.': 'Mulai dari satu kebiasaan yang ingin kamu lakukan setiap minggu.', 'Habits checked in': 'Kebiasaan dicentang', 'Try again': 'Coba lagi' },
  es: { 'Your week,': 'Tu semana,', 'with room to breathe.': 'con espacio para respirar.', 'Previous week': 'Semana anterior', 'Next week': 'Semana siguiente', 'Today’s agenda': 'Agenda de hoy', 'See all →': 'Ver todo →', Target: 'Objetivo', 'No target date': 'Sin fecha objetivo', 'Habit data is temporarily unavailable': 'Los datos de hábitos no están disponibles temporalmente', 'Start with one habit you’d like to make part of your week.': 'Empieza con un hábito que quieras incorporar a tu semana.', 'Habits checked in': 'Hábitos registrados', 'Try again': 'Reintentar' },
  zh: { 'Your week,': '这一周，', 'with room to breathe.': '从容一些。', 'Previous week': '上一周', 'Next week': '下一周', 'Today’s agenda': '今日安排', 'See all →': '查看全部 →', Target: '目标日期', 'No target date': '未设置目标日期', 'Habit data is temporarily unavailable': '暂时无法获取习惯数据', 'Start with one habit you’d like to make part of your week.': '从一个你想融入每周生活的习惯开始。', 'Habits checked in': '已打卡习惯', 'Try again': '重试' },
}
const greetingStrings: Record<InterfaceLanguage, Record<string, string>> = {
  en: { 'Good night': 'Good night' },
  id: { 'Good night': 'Selamat malam' },
  es: { 'Good night': 'Buenas noches' },
  zh: { 'Good night': '晚安' },
}
const accountStrings: Record<InterfaceLanguage, Record<string, string>> = {
  en: { 'Account and data': 'Account and data', 'Permanently delete your account and workspace data. This cannot be undone.': 'Permanently delete your account and workspace data. This cannot be undone.', 'Delete account': 'Delete account', 'Confirm account deletion': 'Confirm account deletion', 'Enter your current password to permanently delete your account.': 'Enter your current password to permanently delete your account.', 'Current password': 'Current password', 'Your current password': 'Your current password', 'Delete my account': 'Delete my account', 'Deleting account…': 'Deleting account…', 'The password was incorrect. Your account was not deleted.': 'The password was incorrect. Your account was not deleted.', 'We could not delete your account. Please try again.': 'We could not delete your account. Please try again.', Cancel: 'Cancel' },
  id: { 'Account and data': 'Akun dan data', 'Permanently delete your account and workspace data. This cannot be undone.': 'Hapus akun dan seluruh data ruang kerjamu secara permanen. Tindakan ini tidak dapat dibatalkan.', 'Delete account': 'Hapus akun', 'Confirm account deletion': 'Konfirmasi penghapusan akun', 'Enter your current password to permanently delete your account.': 'Masukkan kata sandi saat ini untuk menghapus akun secara permanen.', 'Current password': 'Kata sandi saat ini', 'Your current password': 'Kata sandi saat ini', 'Delete my account': 'Hapus akun saya', 'Deleting account…': 'Menghapus akun…', 'The password was incorrect. Your account was not deleted.': 'Kata sandi salah. Akun tidak dihapus.', 'We could not delete your account. Please try again.': 'Akun tidak dapat dihapus. Silakan coba lagi.', Cancel: 'Batal' },
  es: { 'Account and data': 'Cuenta y datos', 'Permanently delete your account and workspace data. This cannot be undone.': 'Elimina permanentemente tu cuenta y los datos del espacio. Esta acción no se puede deshacer.', 'Delete account': 'Eliminar cuenta', 'Confirm account deletion': 'Confirmar eliminación de la cuenta', 'Enter your current password to permanently delete your account.': 'Introduce tu contraseña actual para eliminar la cuenta permanentemente.', 'Current password': 'Contraseña actual', 'Your current password': 'Tu contraseña actual', 'Delete my account': 'Eliminar mi cuenta', 'Deleting account…': 'Eliminando cuenta…', 'The password was incorrect. Your account was not deleted.': 'La contraseña es incorrecta. No se eliminó la cuenta.', 'We could not delete your account. Please try again.': 'No se pudo eliminar la cuenta. Inténtalo de nuevo.', Cancel: 'Cancelar' },
  zh: { 'Account and data': '账户与数据', 'Permanently delete your account and workspace data. This cannot be undone.': '永久删除账户及工作区数据。此操作无法撤销。', 'Delete account': '删除账户', 'Confirm account deletion': '确认删除账户', 'Enter your current password to permanently delete your account.': '输入当前密码以永久删除账户。', 'Current password': '当前密码', 'Your current password': '当前密码', 'Delete my account': '删除我的账户', 'Deleting account…': '正在删除账户…', 'The password was incorrect. Your account was not deleted.': '密码不正确，账户未删除。', 'We could not delete your account. Please try again.': '无法删除账户，请重试。', Cancel: '取消' },
}
const workflowStrings: Partial<Record<InterfaceLanguage, Record<string, string>>> = {
  id: {
    'Task title': 'Judul tugas', 'A little context': 'Sedikit konteks', 'e.g. Prepare the project brief': 'mis. Siapkan ringkasan proyek', 'Add a note (optional)': 'Tambahkan catatan (opsional)',
    'Due date': 'Tenggat', Priority: 'Prioritas', Low: 'Rendah', Medium: 'Sedang', High: 'Tinggi', Goal: 'Tujuan', 'Reminder (optional)': 'Pengingat (opsional)',
    'Enable push reminders in Settings to receive it while LUMA is closed.': 'Aktifkan pengingat push di Pengaturan agar tetap diterima saat LUMA tertutup.',
    'Schedule date': 'Tanggal jadwal', 'Start time': 'Waktu mulai', Duration: 'Durasi', '30 min': '30 menit', '1 hour': '1 jam', '1.5 hours': '1,5 jam', '2 hours': '2 jam', '3 hours': '3 jam',
    'Saved to your workspace': 'Tersimpan di ruang kerjamu', 'Save changes': 'Simpan perubahan', 'No matching items yet.': 'Belum ada item yang cocok.',
    'Create a new task': 'Buat tugas baru', 'No due date': 'Tanpa tenggat', 'Esc to close': 'Tekan Esc untuk menutup',
    'Task schedule': 'Jadwal tugas', 'Move task to date': 'Pindahkan tugas ke tanggal', 'Daily': 'Harian', 'Weekly': 'Mingguan', 'Monthly': 'Bulanan',
    'Calendar view': 'Tampilan kalender', Week: 'Minggu', Month: 'Bulan', item: 'agenda', items: 'agenda',
    'Loading your agenda…': 'Memuat agenda…', 'Your agenda couldn’t be loaded.': 'Agenda tidak dapat dimuat.',
    'Previous month': 'Bulan sebelumnya', 'Next month': 'Bulan berikutnya', 'Move task': 'Pindahkan tugas',
    'New schedule date': 'Tanggal jadwal baru', 'Save date': 'Simpan tanggal', 'Task schedule updated.': 'Jadwal tugas diperbarui.',
    'Could not move that task. Please try again.': 'Tugas tidak dapat dipindahkan. Coba lagi.',
    'A PLACE TO PUT IT DOWN': 'TEMPAT UNTUK MENUANGKAN PIKIRAN', 'Notes for': 'Catatan untuk', 'the in-between.': 'momen di antaranya.',
    'Thoughts, lists, and little things worth remembering.': 'Pikiran, daftar, dan hal kecil yang ingin diingat.', 'New note': 'Catatan baru',
    Active: 'Aktif', Archive: 'Arsip', 'Loading notes…': 'Memuat catatan…', 'Notes couldn’t be loaded. Use Retry above.': 'Catatan tidak dapat dimuat. Tekan Coba lagi di atas.',
    'No archived notes.': 'Belum ada catatan yang diarsipkan.', 'Your notes will live here.': 'Catatanmu akan tersimpan di sini.',
    'No additional text': 'Tidak ada teks tambahan', Personal: 'Pribadi', 'Unsaved changes': 'Perubahan belum disimpan', Saved: 'Tersimpan',
    Format: 'Format', 'Note format': 'Format catatan', 'Plain text': 'Teks biasa', 'Note editor mode': 'Mode editor catatan', Write: 'Tulis', Preview: 'Pratinjau',
    'Pin note': 'Sematkan catatan', 'Favorite note': 'Favoritkan catatan', 'Restore note': 'Pulihkan catatan', 'Archive note': 'Arsipkan catatan',
    'Delete note': 'Hapus catatan', 'Saving…': 'Menyimpan…', 'Save note': 'Simpan catatan', 'Untitled note': 'Catatan tanpa judul',
    Category: 'Kategori', 'Tags, separated by commas': 'Tag, pisahkan dengan koma', 'Start wherever you are…': 'Mulai dari mana saja…', words: 'kata',
    'Choose a note to settle into it.': 'Pilih catatan untuk mulai menulis.', 'Start a new note': 'Buat catatan baru', 'Let your thoughts land somewhere.': 'Simpan pikiranmu di suatu tempat.',
    'Linked tasks': 'Tugas terkait', Completed: 'Selesai', Open: 'Belum selesai', Subtask: 'Subtugas', Repeats: 'Berulang:', daily: 'setiap hari', weekly: 'setiap minggu', monthly: 'setiap bulan',
    'Edit task': 'Edit tugas', 'Delete task': 'Hapus tugas', priority: 'prioritas', 'No linked goal': 'Tanpa tujuan terkait', 'Subtask of': 'Subtugas dari',
    'No parent task': 'Tanpa tugas induk', Repeat: 'Pengulangan', 'Does not repeat': 'Tidak berulang', 'Time zone': 'Zona waktu',
    'Add task at': 'Tambahkan tugas pukul', 'Choose the language used across LUMA.': 'Pilih bahasa yang digunakan di seluruh LUMA.',
    'Give your plans a little breathing room.': 'Sisakan sedikit ruang di dalam rencanamu.',
    'Nothing pressing today.': 'Tidak ada yang mendesak hari ini.', 'Please wait…': 'Tunggu sebentar…', Retry: 'Coba lagi',
    'Set how dates and times are displayed.': 'Atur tampilan tanggal dan waktu.', 'Sign out': 'Keluar',
    'Complete task': 'Selesaikan tugas', 'Mark incomplete': 'Tandai belum selesai', Tasks: 'Tugas',
    overview: 'ringkasan', today: 'hari ini', planner: 'perencana', habits: 'kebiasaan', notes: 'catatan', goals: 'tujuan', finance: 'keuangan', insights: 'analitik', settings: 'pengaturan', reset: 'atur ulang', week: 'minggu',
  },
  es: {
    'Task title': 'Título de la tarea', 'A little context': 'Un poco de contexto', 'e.g. Prepare the project brief': 'p. ej. Preparar el resumen del proyecto', 'Add a note (optional)': 'Añade una nota (opcional)',
    'Due date': 'Fecha límite', Priority: 'Prioridad', Low: 'Baja', Medium: 'Media', High: 'Alta', Goal: 'Objetivo', 'Reminder (optional)': 'Recordatorio (opcional)',
    'Enable push reminders in Settings to receive it while LUMA is closed.': 'Activa los avisos push en Ajustes para recibirlos con LUMA cerrada.',
    'Schedule date': 'Fecha programada', 'Start time': 'Hora de inicio', Duration: 'Duración', '30 min': '30 min', '1 hour': '1 hora', '1.5 hours': '1,5 horas', '2 hours': '2 horas', '3 hours': '3 horas',
    'Saved to your workspace': 'Guardado en tu espacio', 'Save changes': 'Guardar cambios', 'No matching items yet.': 'Aún no hay elementos que coincidan.',
    'Create a new task': 'Crear una tarea', 'No due date': 'Sin fecha límite', 'Esc to close': 'Pulsa Esc para cerrar',
    'Task schedule': 'Horario de la tarea', 'Move task to date': 'Mover tarea a la fecha', Daily: 'Diaria', Weekly: 'Semanal', Monthly: 'Mensual',
    'Calendar view': 'Vista de calendario', Week: 'Semana', Month: 'Mes', item: 'elemento', items: 'elementos',
    'Loading your agenda…': 'Cargando tu agenda…', 'Your agenda couldn’t be loaded.': 'No se pudo cargar la agenda.',
    'Previous month': 'Mes anterior', 'Next month': 'Mes siguiente', 'Move task': 'Mover tarea', 'New schedule date': 'Nueva fecha programada',
    'Save date': 'Guardar fecha', 'Task schedule updated.': 'Se actualizó la fecha de la tarea.', 'Could not move that task. Please try again.': 'No se pudo mover la tarea. Inténtalo de nuevo.',
    'A PLACE TO PUT IT DOWN': 'UN LUGAR PARA DEJARLO POR ESCRITO', 'Notes for': 'Notas para', 'the in-between.': 'los momentos intermedios.',
    'Thoughts, lists, and little things worth remembering.': 'Ideas, listas y pequeños detalles que merece la pena recordar.', 'New note': 'Nota nueva',
    Active: 'Activas', Archive: 'Archivo', 'Loading notes…': 'Cargando notas…', 'Notes couldn’t be loaded. Use Retry above.': 'No se pudieron cargar las notas. Pulsa Reintentar arriba.',
    'No archived notes.': 'No hay notas archivadas.', 'Your notes will live here.': 'Tus notas aparecerán aquí.', 'No additional text': 'Sin texto adicional',
    Personal: 'Personal', 'Unsaved changes': 'Cambios sin guardar', Saved: 'Guardado', Format: 'Formato', 'Note format': 'Formato de nota',
    'Plain text': 'Texto sin formato', 'Note editor mode': 'Modo del editor', Write: 'Escribir', Preview: 'Vista previa', 'Pin note': 'Fijar nota',
    'Favorite note': 'Añadir a favoritos', 'Restore note': 'Restaurar nota', 'Archive note': 'Archivar nota', 'Delete note': 'Eliminar nota',
    'Saving…': 'Guardando…', 'Save note': 'Guardar nota', 'Untitled note': 'Nota sin título', Category: 'Categoría',
    'Tags, separated by commas': 'Etiquetas separadas por comas', 'Start wherever you are…': 'Empieza por donde quieras…', words: 'palabras',
    'Choose a note to settle into it.': 'Elige una nota para empezar.', 'Start a new note': 'Crear una nota', 'Let your thoughts land somewhere.': 'Deja que tus ideas encuentren su lugar.',
    'Linked tasks': 'Tareas vinculadas', Completed: 'Completada', Open: 'Pendiente', Subtask: 'Subtarea', Repeats: 'Se repite:', daily: 'cada día', weekly: 'cada semana', monthly: 'cada mes',
    'Edit task': 'Editar tarea', 'Delete task': 'Eliminar tarea', priority: 'prioridad', 'No linked goal': 'Sin objetivo vinculado', 'Subtask of': 'Subtarea de',
    'No parent task': 'Sin tarea principal', Repeat: 'Repetición', 'Does not repeat': 'No se repite', 'Time zone': 'Zona horaria',
    'Add task at': 'Añadir tarea a las', 'Choose the language used across LUMA.': 'Elige el idioma de toda la aplicación LUMA.',
    'Give your plans a little breathing room.': 'Deja un poco de espacio en tus planes.',
    'Nothing pressing today.': 'Hoy no hay nada urgente.', 'Please wait…': 'Espera un momento…', Retry: 'Reintentar',
    'Set how dates and times are displayed.': 'Configura cómo se muestran las fechas y horas.', 'Sign out': 'Cerrar sesión',
    'Complete task': 'Completar tarea', 'Mark incomplete': 'Marcar como pendiente', Tasks: 'Tareas',
    overview: 'resumen', today: 'hoy', planner: 'planificador', habits: 'hábitos', notes: 'notas', goals: 'objetivos', finance: 'finanzas', insights: 'análisis', settings: 'ajustes', reset: 'restablecer', week: 'semana',
  },
  zh: {
    'Task title': '任务标题', 'A little context': '补充说明', 'e.g. Prepare the project brief': '例如：准备项目简介', 'Add a note (optional)': '添加备注（可选）',
    'Due date': '截止日期', Priority: '优先级', Low: '低', Medium: '中', High: '高', Goal: '目标', 'Reminder (optional)': '提醒（可选）',
    'Enable push reminders in Settings to receive it while LUMA is closed.': '在设置中启用推送提醒，即使 LUMA 关闭也能接收。',
    'Schedule date': '计划日期', 'Start time': '开始时间', Duration: '时长', '30 min': '30 分钟', '1 hour': '1 小时', '1.5 hours': '1.5 小时', '2 hours': '2 小时', '3 hours': '3 小时',
    'Saved to your workspace': '已保存到工作空间', 'Save changes': '保存更改', 'No matching items yet.': '没有匹配的项目。',
    'Create a new task': '创建新任务', 'No due date': '无截止日期', 'Esc to close': '? Esc ??',
    'Task schedule': '任务计划', 'Move task to date': '将任务移至日期', Daily: '每天', Weekly: '每周', Monthly: '每月',
    'Calendar view': '日历视图', Week: '周', Month: '月', item: '项', items: '项', 'Loading your agenda…': '正在加载日程…',
    'Your agenda couldn’t be loaded.': '无法加载日程。', 'Previous month': '上个月', 'Next month': '下个月', 'Move task': '移动任务',
    'New schedule date': '新的计划日期', 'Save date': '保存日期', 'Task schedule updated.': '任务安排已更新。', 'Could not move that task. Please try again.': '无法移动任务，请重试。',
    'A PLACE TO PUT IT DOWN': '安放思绪的地方', 'Notes for': '写给', 'the in-between.': '生活间隙。',
    'Thoughts, lists, and little things worth remembering.': '记录想法、清单和值得记住的小事。', 'New note': '新建笔记', Active: '进行中', Archive: '归档',
    'Loading notes…': '正在加载笔记…', 'Notes couldn’t be loaded. Use Retry above.': '无法加载笔记，请点击上方重试。', 'No archived notes.': '没有归档笔记。',
    'Your notes will live here.': '笔记会显示在这里。', 'No additional text': '没有更多内容', Personal: '个人', 'Unsaved changes': '有未保存的更改', Saved: '已保存',
    Format: '格式', 'Note format': '笔记格式', 'Plain text': '纯文本', 'Note editor mode': '笔记编辑模式', Write: '编辑', Preview: '预览',
    'Pin note': '置顶笔记', 'Favorite note': '收藏笔记', 'Restore note': '恢复笔记', 'Archive note': '归档笔记', 'Delete note': '删除笔记',
    'Saving…': '正在保存…', 'Save note': '保存笔记', 'Untitled note': '无标题笔记', Category: '分类', 'Tags, separated by commas': '标签，以逗号分隔',
    'Start wherever you are…': '从此刻开始记录…', words: '字', 'Choose a note to settle into it.': '选择一篇笔记开始记录。', 'Start a new note': '新建笔记',
    'Let your thoughts land somewhere.': '让思绪在这里安顿下来。', 'Linked tasks': '关联任务', Completed: '已完成', Open: '未完成', Subtask: '子任务',
    Repeats: '重复：', daily: '每天', weekly: '每周', monthly: '每月', 'Edit task': '编辑任务', 'Delete task': '删除任务', priority: '优先级',
    'No linked goal': '无关联目标', 'Subtask of': '所属主任务', 'No parent task': '无主任务', Repeat: '重复', 'Does not repeat': '不重复', 'Time zone': '时区',
    'Add task at': '添加任务于', 'Choose the language used across LUMA.': '选择 LUMA 全站界面语言。', 'Give your plans a little breathing room.': '为计划留出一点余地。',
    'Nothing pressing today.': '今天没有紧急事项。', 'Please wait…': '请稍候…', Retry: '重试',
    'Set how dates and times are displayed.': '设置日期和时间的显示方式。', 'Sign out': '退出登录',
    'Complete task': '完成任务', 'Mark incomplete': '标记为未完成', Tasks: '任务',
    overview: '总览', today: '今天', planner: '计划', habits: '习惯', notes: '笔记', goals: '目标', finance: '财务', insights: '洞察', settings: '设置', reset: '重置', week: '周',
  },
}
const missingTranslationWarnings = new Set<string>()
const tr = (label: string) => {
  const language = readPreferences().language
  const translated = workflowStrings[language]?.[label] ?? greetingStrings[language]?.[label] ?? accountStrings[language]?.[label] ?? languageStrings[language]?.[label] ?? featureStrings[language]?.[label] ?? settingsStrings[language]?.[label] ?? overviewStrings[language]?.[label] ?? additionalStrings[language]?.[label]
  if (!translated && language !== 'en' && !missingTranslationWarnings.has(`${language}:${label}`)) {
    missingTranslationWarnings.add(`${language}:${label}`)
    console.warn(`[LUMA i18n] Missing ${language} translation: ${label}`)
  }
  return translated ?? label
}
const getTimeGreeting = (hour: number) =>
  hour < 5 || hour >= 21 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
function getAutomaticTheme(): 'dark' | 'light' { const hour = new Date().getHours(); return hour >= 18 || hour < 6 ? 'dark' : 'light' }
let csrfToken = ''
async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())) {
    headers.set('X-CSRF-TOKEN', csrfToken)
  }
  return fetch(input, { ...init, headers, credentials: 'same-origin' })
}
const blank: Draft = { title: '', description: '', due_date: '', schedule_date: '', schedule_time: '', reminder_at: '', duration_minutes: 60, priority: 'medium', parent_task_id: null, goal_id: null, recurrence_frequency: null, recurrence_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }
const initialClientTime = new Date()
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const today = () => dateKey(new Date())
const isInTodayFocus = (task: Task, todayKey = today()) =>
  Boolean((task.due_date && task.due_date <= todayKey) ||
    (task.schedule_date && task.schedule_date <= todayKey) ||
    (!task.due_date && !task.schedule_date))
const fromDateKey = (key: string) => new Date(`${key}T12:00:00`)
const moveDate = (key: string, amount: number) => { const date = fromDateKey(key); date.setDate(date.getDate() + amount); return dateKey(date) }
const weekStart = (key: string, startsOn: 0 | 1 = 1) => { const date = fromDateKey(key); date.setDate(date.getDate() - ((date.getDay() - startsOn + 7) % 7)); return dateKey(date) }
const weekDays = (key: string, startsOn: 0 | 1 = 1) => Array.from({ length: 7 }, (_, index) => moveDate(weekStart(key, startsOn), index))
const longDate = (key: string) => fromDateKey(key).toLocaleDateString(getLocale(), { weekday: 'long', month: 'long', day: 'numeric' })
const dayNumber = (key: string) => fromDateKey(key).getDate()
const fmt = (date: string | null) => date ? new Date(`${date}T00:00:00`).toLocaleDateString(getLocale(), { month: 'short', day: 'numeric' }) : 'No date'
const localDateTimeValue = (value: string | null) => { if (!value) { return '' } const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }
function decodeVapidKey(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
  const key = new Uint8Array(new ArrayBuffer(binary.length))
  for (let index = 0; index < binary.length; index++) key[index] = binary.charCodeAt(index)
  return key
}

function App() {
  const [currentTime, setCurrentTime] = useState(initialClientTime)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [appInstalled, setAppInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)))
  const [authState, setAuthState] = useState<'checking' | 'guest' | 'unverified' | 'authenticated'>('checking')
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushMessage, setPushMessage] = useState('')
  const [pushError, setPushError] = useState('')
  const [activeAlarm, setActiveAlarm] = useState<Task | null>(null)
  const [alarmBusy, setAlarmBusy] = useState(false)
  const [alarmError, setAlarmError] = useState('')
  const [verificationEmail, setVerificationEmail] = useState('')
  const [mailDebug, setMailDebug] = useState(false)
  const [verificationUrl, setVerificationUrl] = useState('')
  const [authError, setAuthError] = useState('')
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [transactions, setTransactions] = useState<MoneyTransaction[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)
  const [habitLoading, setHabitLoading] = useState(true)
  const [noteLoading, setNoteLoading] = useState(true)
  const [goalLoading, setGoalLoading] = useState(true)
  const [financeLoading, setFinanceLoading] = useState(true)
  const [error, setError] = useState('')
  const [habitError, setHabitError] = useState('')
  const [noteError, setNoteError] = useState('')
  const [goalError, setGoalError] = useState('')
  const [financeError, setFinanceError] = useState('')
  const [successToast, setSuccessToast] = useState<{ id: number; message: string } | null>(null)
  const toastSequence = useRef(0)
  useEffect(() => {
    const capturePrompt = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent) }
    const markInstalled = () => { setAppInstalled(true); setInstallPrompt(null) }
    window.addEventListener('beforeinstallprompt', capturePrompt)
    window.addEventListener('appinstalled', markInstalled)
    return () => { window.removeEventListener('beforeinstallprompt', capturePrompt); window.removeEventListener('appinstalled', markInstalled) }
  }, [])
  async function installApp() {
    if (!installPrompt) return
    await installPrompt.prompt()
    const result = await installPrompt.userChoice
    if (result.outcome === 'accepted') setAppInstalled(true)
    setInstallPrompt(null)
  }
  const [query, setQuery] = useState('')
  const [preferences, setPreferences] = useState<Preferences>(readPreferences)
  const [automaticTheme, setAutomaticTheme] = useState<'dark' | 'light'>(getAutomaticTheme)
  const resolvedTheme = preferences.theme === 'auto' ? automaticTheme : preferences.theme
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const [searchIndex, setSearchIndex] = useState(0)
  const [view, setViewState] = useState<'overview' | 'today' | 'planner' | 'habits' | 'notes' | 'goals' | 'finance' | 'insights' | 'settings' | 'all'>('overview')
  const [selectedDate, setSelectedDate] = useState(today)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [draft, setDraft] = useState<Draft>(blank)
  const [saving, setSaving] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const dialogTriggerRef = useRef<HTMLElement | null>(null)
  const mobileNavRef = useRef<HTMLElement>(null)
  const mobileMoreRef = useRef<HTMLElement>(null)
  const moreViews: Array<typeof view> = ['goals', 'finance', 'insights', 'settings', 'all']
  const moreViewActive = moreViews.includes(view)
  function setView(nextView: typeof view) { setViewState(nextView); setMobileMoreOpen(false) }
  const primaryNavigation = [
    { view: 'overview', label: tr('Overview'), icon: '⌂' },
    { view: 'today', label: tr('Today'), icon: '◷' },
    { view: 'planner', label: tr('Planner'), icon: '▦' },
    { view: 'habits', label: tr('Habits'), icon: '✳' },
    { view: 'notes', label: tr('Notes'), icon: '▤' },
    { view: 'goals', label: tr('Goals'), icon: '↗' },
    { view: 'finance', label: tr('Finance'), icon: 'Rp' },
    { view: 'insights', label: tr('Insights'), icon: '▥' },
    { view: 'settings', label: tr('Settings'), icon: '⚙' },
    { view: 'all', label: tr('All tasks'), icon: '☷' },
  ] as const

  function announceSuccess(message: string) {
    toastSequence.current += 1
    setSuccessToast({ id: toastSequence.current, message })
  }

  useEffect(() => {
    if (!successToast) { return }
    const timeout = window.setTimeout(() => setSuccessToast(null), 3600)
    return () => window.clearTimeout(timeout)
  }, [successToast])

  async function initializeAuthentication() {
    try {
      const csrfResponse = await fetch('/api/auth/csrf', { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      if (!csrfResponse.ok) { throw new Error('Could not start a secure session.') }
      csrfToken = (await csrfResponse.json()).csrf_token
      const response = await apiFetch('/api/auth/user')
      if (response.status === 401) { setAuthState('guest'); return }
      if (!response.ok) { throw new Error('Could not verify your session.') }
      const data: { user: AuthUser; mail_debug?: boolean; errors?: Record<string, string[]>; message?: string } = await response.json()
      setAuthUser(data.user)
      setVerificationEmail(data.user.email)
      setMailDebug(Boolean(data.mail_debug))
      setShowOnboarding(!localStorage.getItem(`luma:onboarding:${data.user.id}`))
      setPreferences(current => ({ ...current, displayName: data.user.name }))
      setAuthState(data.user.email_verified_at ? 'authenticated' : 'unverified')
    } catch {
      setAuthError('LUMA could not connect. Check that the server and database are running, then try again.')
      setAuthState('guest')
    }
  }

  async function submitAuthentication(mode: 'login' | 'register' | 'forgot' | 'reset', values: { name?: string; email: string; password?: string; password_confirmation?: string; token?: string }): Promise<boolean> {
    setAuthError('')
    try {
      const endpoint = mode === 'forgot' ? 'forgot-password' : mode === 'reset' ? 'reset-password' : mode
      const response = await apiFetch(`/api/auth/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) })
      const data: { user: AuthUser; mail_debug?: boolean; errors?: Record<string, string[]>; message?: string } = await response.json()
      if (!response.ok) {
        const validationMessage = data.errors ? Object.values(data.errors).flat()[0] : null
        throw new Error(validationMessage || data.message || 'Could not sign in. Please try again.')
      }
      if (mode === 'forgot' || mode === 'reset') { return true }
      setAuthUser(data.user)
      setVerificationEmail(data.user.email)
      setMailDebug(Boolean(data.mail_debug))
      setShowOnboarding(!localStorage.getItem(`luma:onboarding:${data.user.id}`))
      setPreferences(current => ({ ...current, displayName: data.user.name }))
      setAuthState(data.user.email_verified_at ? 'authenticated' : 'unverified')
      return true
    } catch (reason) {
      setAuthError(reason instanceof Error ? reason.message : 'Could not sign in. Please try again.')
      return false
    }
  }

  async function resendVerification(): Promise<boolean> {
    setAuthError('')
    try {
      const response = await apiFetch('/api/auth/email/verification-notification', { method: 'POST' })
      if (!response.ok) { throw new Error('Could not send the verification email. Please try again.') }
      const data: { mail_debug?: boolean; verification_url?: string | null } = await response.json()
      setMailDebug(Boolean(data.mail_debug))
      setVerificationUrl(data.verification_url || '')
      return true
    } catch { setAuthError('Could not send the verification email. Please try again.'); return false }
  }

  async function signOut() {
    if (pushEnabled) await disablePushReminders()
    try { await apiFetch('/api/auth/logout', { method: 'POST' }) } catch { /* Clear local state even if the connection drops. */ }
    csrfToken = ''
    setAuthUser(null)
    setPushEnabled(false)
    setShowOnboarding(false)
    setAuthState('checking')
    setTasks([]); setHabits([]); setNotes([]); setGoals([]); setTransactions([]); setBudgets([])
    await initializeAuthentication()
  }

  async function deleteAccount(password: string): Promise<string | null> {
    try {
      const response = await apiFetch('/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (response.status === 422) return tr('The password was incorrect. Your account was not deleted.')
      if (!response.ok) return tr('We could not delete your account. Please try again.')

      csrfToken = ''
      window.location.replace('/')
      return null
    } catch {
      return tr('We could not delete your account. Please try again.')
    }
  }

  useEffect(() => { void initializeAuthentication() }, [])
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date()
      setCurrentTime(now)
      setAutomaticTheme(now.getHours() >= 18 || now.getHours() < 6 ? 'dark' : 'light')
    }, 60_000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (authState !== 'authenticated' || !authUser?.id || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      return
    }

    let cancelled = false
    void navigator.serviceWorker.ready.then(async registration => {
      const subscription = await registration.pushManager.getSubscription()
      if (!subscription || cancelled) {
        return
      }

      const response = await apiFetch('/api/push/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      })
      if (!response.ok) throw new Error('Could not reconnect push reminders to this account.')
      if (!cancelled) setPushEnabled(true)
    }).catch(reason => {
      if (!cancelled) {
        setPushEnabled(false)
        setPushError(reason instanceof Error ? reason.message : 'Could not check push reminders.')
      }
    })

    return () => { cancelled = true }
  }, [authState, authUser?.id])

  useEffect(() => {
    if (!preferences.chimeEnabled) return
    const unlockOnInteraction = () => { void unlockLumaChime().then(() => activeAlarm ? playLumaChime(preferences.chimeVolume, preferences.chimeTone) : undefined).catch(() => undefined) }
    window.addEventListener('pointerdown', unlockOnInteraction, { once: true })
    window.addEventListener('keydown', unlockOnInteraction, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlockOnInteraction)
      window.removeEventListener('keydown', unlockOnInteraction)
    }
  }, [preferences.chimeEnabled, preferences.chimeVolume, preferences.chimeTone, activeAlarm?.id])

  useEffect(() => {
    if (authState !== 'authenticated' || (!preferences.chimeEnabled && !preferences.browserAlarmNotifications)) return
    const checkForAlarm = () => {
      if (activeAlarm) return
      const now = Date.now()
      const dueTask = tasks.find(task => {
        if (task.completed || !task.reminder_at) return false
        const reminderTime = Date.parse(task.reminder_at)
        if (!Number.isFinite(reminderTime) || reminderTime > now || now - reminderTime > 5 * 60_000) return false
        const key = 'luma:alarm-fired:' + (authUser?.id ?? 'local') + ':' + task.id + ':' + task.reminder_at
        return localStorage.getItem(key) !== 'fired'
      })
      if (!dueTask?.reminder_at) return
      const key = 'luma:alarm-fired:' + (authUser?.id ?? 'local') + ':' + dueTask.id + ':' + dueTask.reminder_at
      localStorage.setItem(key, 'fired')
      setAlarmError('')
      setActiveAlarm(dueTask)
      if (preferences.browserAlarmNotifications && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          const notification = new Notification('LUMA', { body: dueTask.title, icon: '/luma-icon.svg', tag: 'luma-alarm-' + dueTask.id })
          notification.onclick = () => { window.focus(); notification.close() }
        } catch {
          // The in-app alarm remains available when this browser blocks page notifications.
        }
      }
    }
    checkForAlarm()
    const timer = window.setInterval(checkForAlarm, 1000)
    const onFocus = () => checkForAlarm()
    window.addEventListener('focus', onFocus)
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus) }
  }, [authState, authUser?.id, tasks, activeAlarm, preferences.chimeEnabled, preferences.browserAlarmNotifications])

  useEffect(() => {
    if (!activeAlarm || !preferences.chimeEnabled) return
    const ring = () => { void playLumaChime(preferences.chimeVolume, preferences.chimeTone).catch(() => undefined) }
    ring()
    const timer = window.setInterval(ring, 15_000)
    return () => window.clearInterval(timer)
  }, [activeAlarm?.id, preferences.chimeEnabled, preferences.chimeVolume, preferences.chimeTone])

  function updatePreferences(next: Preferences) {
    setPreferences(next)
    localStorage.setItem('luma:preferences', JSON.stringify(next))
  }

  useEffect(() => {
    if (preferences.theme !== 'auto') { return }
    const syncAutomaticTheme = () => setAutomaticTheme(getAutomaticTheme())
    syncAutomaticTheme()
    const interval = window.setInterval(syncAutomaticTheme, 60_000)
    window.addEventListener('focus', syncAutomaticTheme)
    return () => { window.clearInterval(interval); window.removeEventListener('focus', syncAutomaticTheme) }
  }, [preferences.theme])

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    document.documentElement.lang = preferences.locale
    localStorage.setItem('luma:preferences', JSON.stringify(preferences))
  }, [preferences, resolvedTheme])

  async function enablePushReminders(): Promise<void> {
    setPushBusy(true)
    setPushMessage('')
    setPushError('')

    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
        throw new Error('Push notifications are not supported by this browser.')
      }
      if (Notification.permission === 'denied') {
        throw new Error('Notifications are blocked for this site. Allow them in your browser settings, then try again.')
      }

      const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
      if (permission !== 'granted') throw new Error('Allow notifications to turn on task reminders.')

      const keyResponse = await apiFetch('/api/push/vapid-public-key')
      const keyData: { public_key?: string; message?: string } = await keyResponse.json()
      if (!keyResponse.ok || !keyData.public_key) throw new Error(keyData.message || 'Push keys are not configured on the server.')

      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidKey(keyData.public_key),
      })
      const response = await apiFetch('/api/push/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      })
      const data: { message?: string } = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Could not save this device for push reminders.')

      setPushEnabled(true)
      setPushMessage('Push reminders are enabled for this device. Send a test notification to check your device sound settings.')
      updatePreferences({ ...preferences, remindersEnabled: true })
    } catch (reason) {
      setPushError(reason instanceof Error ? reason.message : 'Could not enable push reminders.')
    } finally {
      setPushBusy(false)
    }
  }

  async function disablePushReminders(): Promise<void> {
    setPushBusy(true)
    setPushMessage('')
    setPushError('')

    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        const response = await apiFetch('/api/push/subscriptions', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
        if (!response.ok) throw new Error('Could not remove this device from push reminders.')
        await subscription.unsubscribe()
      }
      setPushEnabled(false)
      updatePreferences({ ...preferences, remindersEnabled: false })
      setPushMessage('Push reminders are off for this device.')
    } catch (reason) {
      setPushError(reason instanceof Error ? reason.message : 'Could not turn off push reminders.')
    } finally {
      setPushBusy(false)
    }
  }

  async function sendPushTest(): Promise<void> {
    setPushBusy(true)
    setPushMessage('')
    setPushError('')
    try {
      const response = await apiFetch('/api/push/test', { method: 'POST' })
      const data: { message?: string } = await response.json()
      if (!response.ok) throw new Error(data.message || 'Test notification could not be sent.')
      setPushMessage(data.message || 'Test notification sent.')
    } catch (reason) {
      setPushError(reason instanceof Error ? reason.message : 'Test notification could not be sent.')
    } finally {
      setPushBusy(false)
    }
  }

  async function loadTasks() {
    setLoading(true); setError('')
    try {
      const response = await apiFetch('/api/tasks')
      if (!response.ok) throw new Error('Could not connect to LUMA API.')
      setTasks(await response.json())
    } catch { setError('The API is not connected yet. Start the Laravel server and check your MySQL connection.') }
    finally { setLoading(false) }
  }
  async function loadHabits() {
    setHabitLoading(true); setHabitError('')
    try {
      const response = await apiFetch('/api/habits')
      if (!response.ok) throw new Error()
      setHabits(await response.json())
    } catch { setHabitError('Could not load habits. Start the Laravel server and check your MySQL connection.') }
    finally { setHabitLoading(false) }
  }
  async function loadNotes() {
    setNoteLoading(true); setNoteError('')
    try {
      const response = await apiFetch('/api/notes')
      if (!response.ok) throw new Error()
      setNotes(await response.json())
    } catch { setNoteError('Could not load notes. Start the Laravel server and check your MySQL connection.') }
    finally { setNoteLoading(false) }
  }
  async function loadGoals() {
    setGoalLoading(true); setGoalError('')
    try {
      const response = await apiFetch('/api/goals')
      if (!response.ok) throw new Error()
      setGoals(await response.json())
    } catch { setGoalError('Could not load goals. Start the Laravel server and check your MySQL connection.') }
    finally { setGoalLoading(false) }
  }
  async function loadFinance() {
    setFinanceLoading(true); setFinanceError('')
    try {
      const [transactionResponse, budgetResponse] = await Promise.all([apiFetch('/api/transactions'), apiFetch('/api/budgets')])
      if (!transactionResponse.ok || !budgetResponse.ok) throw new Error()
      setTransactions(await transactionResponse.json()); setBudgets(await budgetResponse.json())
    } catch { setFinanceError('Could not load finance data. Start the Laravel server and check your MySQL connection.') }
    finally { setFinanceLoading(false) }
  }
  async function retryOverview() {
    await Promise.all([loadTasks(), loadHabits(), loadGoals(), loadFinance()])
  }
  useEffect(() => {
    if (authState === 'authenticated') { void loadTasks(); void loadHabits(); void loadNotes(); void loadGoals(); void loadFinance() }
  }, [authState])
  const searchResults = useMemo<SearchResult[]>(() => {
    const term = query.trim().toLowerCase()
    const results: SearchResult[] = []
    if (!term || /^(add|new|create|task)/.test(term)) results.push({ title: 'Create a new task', detail: tr('Tasks'), view: 'today', action: 'task' })
    results.push(...tasks.filter(item => `${item.title} ${item.description || ''}`.toLowerCase().includes(term)).slice(0, 5).map(item => ({ title: item.title, detail: `Task · ${item.due_date ? fmt(item.due_date) : tr('No due date')}`, view: 'all' as const })))
    results.push(...notes.filter(item => `${item.title} ${item.content || ''} ${item.category || ''} ${(item.tags || []).join(' ')}`.toLowerCase().includes(term)).slice(0, 5).map(item => ({ title: item.title, detail: `Note · ${item.category || 'Personal'}`, view: 'notes' as const })))
    results.push(...goals.filter(item => `${item.title} ${item.description || ''} ${item.category || ''}`.toLowerCase().includes(term)).slice(0, 4).map(item => ({ title: item.title, detail: `Goal · ${item.status}`, view: 'goals' as const })))
    results.push(...transactions.filter(item => `${item.category} ${item.description || ''}`.toLowerCase().includes(term)).slice(0, 5).map(item => ({ title: item.description || item.category, detail: `${item.type === 'income' ? 'Income' : 'Expense'} · ${idr(item.amount, preferences.currency)}`, view: 'finance' as const })))
    if (term) results.splice(0, results.length, ...results.filter(result => result.action || `${result.title} ${result.detail}`.toLowerCase().includes(term)))
    return results.slice(0, 12)
  }, [query, tasks, notes, goals, transactions, preferences.currency])
  const startCreate = useCallback((time = '') => { const target = view === 'planner' ? selectedDate : today(); setEditing(null); setDraft({ ...blank, due_date: view === 'planner' ? target : today(), schedule_date: view === 'planner' ? target : '', schedule_time: time }); setShowForm(true) }, [view, selectedDate])
  const selectSearchResult = useCallback((result: SearchResult) => {
    setSearchOpen(false)
    if (result.action === 'task') { setView('today'); startCreate(); return }
    setView(result.view)
  }, [startCreate])
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (document.querySelector('.modal-backdrop .task-modal')) { return }
        event.preventDefault(); setSearchOpen(true); setSearchIndex(0)
      }
      if (event.key === 'Escape') {
        const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]')
        const closeButton = dialog?.querySelector<HTMLButtonElement>('.close-button')
        if (closeButton) { event.preventDefault(); closeButton.click() }
        setShowForm(false); setSearchOpen(false); setMobileMoreOpen(false)
      }
      if (event.key === 'Tab') {
        const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]')
        if (!dialog) { return }
        const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')).filter(element => element.getClientRects().length > 0)
        if (focusable.length === 0) { event.preventDefault(); dialog.focus(); return }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])
  useEffect(() => {
    const dialogSelector = '.modal-backdrop .task-modal, .command-backdrop .command-palette'
    let dialogWasOpen = false
    const applyDialogSemantics = () => {
      const dialogs = document.querySelectorAll<HTMLElement>(dialogSelector)
      dialogs.forEach(dialog => {
        dialog.setAttribute('role', 'dialog')
        dialog.setAttribute('aria-modal', 'true')
        const title = dialog.querySelector('h2')?.textContent?.trim()
        dialog.setAttribute('aria-label', title || 'LUMA dialog')
        if (!dialog.hasAttribute('tabindex')) { dialog.setAttribute('tabindex', '-1') }
      })
      const isOpen = dialogs.length > 0
      if (!dialogWasOpen && isOpen) {
        const initialFocus = dialogs[0].querySelector<HTMLElement>('[autofocus], input:not(:disabled), select:not(:disabled), button:not(:disabled)')
        initialFocus?.focus()
      }
      if (dialogWasOpen && !isOpen) {
        const trigger = dialogTriggerRef.current
        if (trigger?.isConnected && trigger.getClientRects().length > 0) { trigger.focus() }
        dialogTriggerRef.current = null
      }
      dialogWasOpen = isOpen
    }
    const rememberTrigger = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || event.target.closest(dialogSelector)) { return }
      const trigger = event.target.closest<HTMLElement>('button, a[href]')
      if (trigger) { dialogTriggerRef.current = trigger }
    }
    const rememberFocusedTrigger = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement && !event.target.closest(dialogSelector)) { dialogTriggerRef.current = event.target }
    }
    const observer = new MutationObserver(applyDialogSemantics)
    observer.observe(document.body, { childList: true, subtree: true })
    document.addEventListener('click', rememberTrigger, true)
    document.addEventListener('focusin', rememberFocusedTrigger, true)
    applyDialogSemantics()
    return () => { observer.disconnect(); document.removeEventListener('click', rememberTrigger, true); document.removeEventListener('focusin', rememberFocusedTrigger, true) }
  }, [])
  useEffect(() => {
    if (!mobileMoreOpen) { return }
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !mobileNavRef.current?.contains(event.target) && !mobileMoreRef.current?.contains(event.target)) {
        setMobileMoreOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer)
  }, [mobileMoreOpen])
  useEffect(() => {
    const closeOnDesktop = () => { if (window.innerWidth > 760) { setMobileMoreOpen(false) } }
    window.addEventListener('resize', closeOnDesktop)
    return () => window.removeEventListener('resize', closeOnDesktop)
  }, [])
  useEffect(() => {
    if (!searchOpen) return
    const handleNavigation = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') { event.preventDefault(); setSearchIndex(index => Math.min(index + 1, searchResults.length - 1)) }
      if (event.key === 'ArrowUp') { event.preventDefault(); setSearchIndex(index => Math.max(0, index - 1)) }
      if (event.key === 'Enter' && searchResults[searchIndex]) { event.preventDefault(); selectSearchResult(searchResults[searchIndex]) }
    }
    window.addEventListener('keydown', handleNavigation)
    return () => window.removeEventListener('keydown', handleNavigation)
  }, [searchOpen, searchResults, searchIndex, selectSearchResult])

  const visible = useMemo(() => tasks.filter(task => {
    const matchesView = view !== 'today' || isInTodayFocus(task)
    return matchesView && `${task.title} ${task.description || ''}`.toLowerCase().includes(query.toLowerCase())
  }), [tasks, view, query])
  const openTasks = visible.filter(task => !task.completed)
  const doneTasks = visible.filter(task => task.completed)
  const completeCount = tasks.filter(task => task.completed && task.due_date === today()).length

  function startEdit(task: Task) { setEditing(task); setDraft({ title: task.title, description: task.description || '', due_date: task.due_date || '', schedule_date: task.schedule_date || '', schedule_time: task.schedule_time?.slice(0, 5) || '', reminder_at: localDateTimeValue(task.reminder_at), duration_minutes: task.duration_minutes || 60, priority: task.priority, parent_task_id: task.parent_task_id, goal_id: task.goal_id, recurrence_frequency: task.recurrence_frequency, recurrence_timezone: task.recurrence_timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }); setShowForm(true) }
  async function snoozeAlarm(task: Task) {
    setAlarmBusy(true)
    setAlarmError('')
    try {
      const response = await apiFetch('/api/tasks/' + task.id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          title: task.title, description: task.description, due_date: task.due_date,
          schedule_date: task.schedule_date, schedule_time: task.schedule_time?.slice(0, 5) || null,
          reminder_at: new Date(Date.now() + 10 * 60_000).toISOString(),
          duration_minutes: task.duration_minutes, priority: task.priority,
          parent_task_id: task.parent_task_id, goal_id: task.goal_id,
          recurrence_frequency: task.recurrence_frequency, recurrence_timezone: task.recurrence_timezone,
          completed: task.completed,
        }),
      })
      if (!response.ok) throw new Error()
      const saved: Task = await response.json()
      setTasks(current => current.map(item => item.id === saved.id ? saved : item))
      setActiveAlarm(null)
      announceSuccess(chimeText('snoozed', preferences.language))
    } catch {
      setAlarmError(chimeText('snoozeError', preferences.language))
    } finally {
      setAlarmBusy(false)
    }
  }

  async function saveTask(event: FormEvent) {
    event.preventDefault(); if (!draft.title.trim()) return
    setSaving(true); setError('')
    try {
      const response = await apiFetch(editing ? `/api/tasks/${editing.id}` : '/api/tasks', { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...draft, title: draft.title.trim(), due_date: draft.due_date || null, schedule_date: draft.schedule_date || null, schedule_time: draft.schedule_time || null, reminder_at: draft.reminder_at ? new Date(draft.reminder_at).toISOString() : null, recurrence_timezone: draft.recurrence_frequency ? draft.recurrence_timezone : null }) })
      if (!response.ok) throw new Error('Unable to save task.')
      const saved: Task = await response.json()
      setTasks(current => editing ? current.map(task => task.id === saved.id ? saved : task) : [saved, ...current])
      setShowForm(false)
      announceSuccess(editing ? 'Task updated.' : 'Task added.')
    } catch { setError('Could not save your task. Please check the API and try again.') }
    finally { setSaving(false) }
  }
  async function toggleTask(task: Task): Promise<boolean> {
    try {
      const response = await apiFetch(`/api/tasks/${task.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ title: task.title, description: task.description, due_date: task.due_date, schedule_date: task.schedule_date, schedule_time: task.schedule_time?.slice(0, 5) || null, reminder_at: task.reminder_at, duration_minutes: task.duration_minutes, priority: task.priority, parent_task_id: task.parent_task_id, goal_id: task.goal_id, recurrence_frequency: task.recurrence_frequency, recurrence_timezone: task.recurrence_timezone, completed: !task.completed }) })
      if (!response.ok) throw new Error()
      const updated: Task = await response.json(); setTasks(current => { const next = updated.next_occurrence; const currentTasks = current.map(item => item.id === task.id ? updated : item); return next && !currentTasks.some(item => item.id === next.id) ? [next, ...currentTasks] : currentTasks }); announceSuccess(updated.completed ? 'Task completed.' : 'Task reopened.')
    } catch { setError('Could not update that task.'); return false }
    return true
  }
  async function moveTaskSchedule(task: Task, scheduleDate: string) {
    try {
      const response = await apiFetch(`/api/tasks/${task.id}/schedule`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ schedule_date: scheduleDate }) })
      if (!response.ok) throw new Error()
      const saved: Task = await response.json()
      setTasks(current => current.map(item => item.id === saved.id ? { ...item, schedule_date: saved.schedule_date } : item))
      announceSuccess('Task schedule updated.')
    } catch { setError('Could not move that task. Please try again.') }
  }
  async function deleteTask(task: Task) {
    try { const response = await apiFetch(`/api/tasks/${task.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error(); setTasks(current => current.filter(item => item.id !== task.id)); announceSuccess('Task deleted.') }
    catch { setError('Could not delete that task.') }
  }
  async function saveHabit(draft: HabitDraft, habit: Habit | null): Promise<boolean> {
    setHabitError('')
    try {
      const response = await apiFetch(habit ? `/api/habits/${habit.id}` : '/api/habits', { method: habit ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(draft) })
      if (!response.ok) throw new Error()
      const saved: Habit = await response.json()
      setHabits(current => habit ? current.map(item => item.id === saved.id ? saved : item) : [...current, saved])
      announceSuccess(habit ? 'Habit updated.' : 'Habit added.')
      return true
    } catch { setHabitError('Could not save that habit. Please try again.'); return false }
  }
  async function deleteHabit(habit: Habit) {
    if (!window.confirm(`Delete “${habit.title}” and its check-in history?`)) return
    try {
      const response = await apiFetch(`/api/habits/${habit.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error()
      setHabits(current => current.filter(item => item.id !== habit.id))
      announceSuccess('Habit deleted.')
    } catch { setHabitError('Could not delete that habit.') }
  }
  async function toggleHabit(habit: Habit, date: string) {
    const existing = habit.check_ins.find(entry => entry.completed_on === date)
    try {
      const response = await apiFetch(existing ? `/api/habits/${habit.id}/check-ins/${date}` : `/api/habits/${habit.id}/check-ins`, {
        method: existing ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        ...(existing ? {} : { body: JSON.stringify({ completed_on: date }) }),
      })
      if (!response.ok) throw new Error()
      const checkIn: HabitCheckIn | null = existing ? null : await response.json()
      setHabits(current => current.map(item => item.id !== habit.id ? item : { ...item, check_ins: existing ? item.check_ins.filter(entry => entry.completed_on !== date) : [...item.check_ins, checkIn!] }))
      announceSuccess(existing ? 'Habit check-in removed.' : 'Habit checked in.')
    } catch { setHabitError('Could not update that check-in.') }
  }
  async function saveNote(draft: NoteDraft, note: Note | null): Promise<Note | null> {
    setNoteError('')
    try {
      const response = await apiFetch(note ? `/api/notes/${note.id}` : '/api/notes', { method: note ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...draft, title: draft.title.trim() }) })
      if (!response.ok) throw new Error()
      const saved: Note = await response.json()
      setNotes(current => note ? current.map(item => item.id === saved.id ? saved : item) : [saved, ...current])
      announceSuccess(note ? 'Note saved.' : 'Note created.')
      return saved
    } catch { setNoteError('Could not save that note. Please try again.'); return null }
  }
  async function updateNote(note: Note, changes: Partial<NoteDraft>) {
    await saveNote({ title: note.title, content: note.content || '', content_format: note.content_format || 'plain', category: note.category || '', tags: note.tags || [], pinned: note.pinned, favorite: note.favorite, archived: note.archived, ...changes }, note)
  }
  async function deleteNote(note: Note) {
    if (!window.confirm(`Delete “${note.title}”?`)) return
    try {
      const response = await apiFetch(`/api/notes/${note.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error()
      setNotes(current => current.filter(item => item.id !== note.id))
      announceSuccess('Note deleted.')
    } catch { setNoteError('Could not delete that note.') }
  }
  async function saveGoal(draft: GoalDraft, goal: Goal | null): Promise<Goal | null> {
    setGoalError('')
    try {
      const response = await apiFetch(goal ? `/api/goals/${goal.id}` : '/api/goals', { method: goal ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...draft, deadline: draft.deadline || null }) })
      if (!response.ok) throw new Error()
      const saved: Goal = await response.json()
      setGoals(current => goal ? current.map(item => item.id === saved.id ? saved : item) : [saved, ...current])
      announceSuccess(goal ? 'Goal updated.' : 'Goal created.')
      return saved
    } catch { setGoalError('Could not save that goal. Check the date fields and try again.'); return null }
  }
  async function deleteGoal(goal: Goal) {
    if (!window.confirm(`Delete “${goal.title}” and its milestones?`)) return
    try {
      const response = await apiFetch(`/api/goals/${goal.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error()
      setGoals(current => current.filter(item => item.id !== goal.id))
      announceSuccess('Goal deleted.')
    } catch { setGoalError('Could not delete that goal.') }
  }
  async function saveMilestone(goal: Goal, title: string): Promise<boolean> {
    try {
      const response = await apiFetch(`/api/goals/${goal.id}/milestones`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ title }) })
      if (!response.ok) throw new Error()
      const milestone: Milestone = await response.json()
      setGoals(current => current.map(item => item.id === goal.id ? { ...item, milestones: [...item.milestones, milestone] } : item))
      announceSuccess('Milestone added.')
      return true
    } catch { setGoalError('Could not add that milestone.'); return false }
  }
  async function toggleMilestone(goal: Goal, milestone: Milestone) {
    try {
      const response = await apiFetch(`/api/goals/${goal.id}/milestones/${milestone.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ title: milestone.title, completed: !milestone.completed }) })
      if (!response.ok) throw new Error()
      const updated: Milestone = await response.json()
      setGoals(current => current.map(item => item.id === goal.id ? { ...item, milestones: item.milestones.map(entry => entry.id === updated.id ? updated : entry) } : item))
      announceSuccess(updated.completed ? 'Milestone completed.' : 'Milestone reopened.')
    } catch { setGoalError('Could not update that milestone.') }
  }
  async function deleteMilestone(goal: Goal, milestone: Milestone) {
    try {
      const response = await apiFetch(`/api/goals/${goal.id}/milestones/${milestone.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error()
      setGoals(current => current.map(item => item.id === goal.id ? { ...item, milestones: item.milestones.filter(entry => entry.id !== milestone.id) } : item))
      announceSuccess('Milestone removed.')
    } catch { setGoalError('Could not remove that milestone.') }
  }
  async function saveTransaction(draft: TransactionDraft, transaction: MoneyTransaction | null): Promise<MoneyTransaction | null> {
    setFinanceError('')
    try {
      const response = await apiFetch(transaction ? `/api/transactions/${transaction.id}` : '/api/transactions', { method: transaction ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...draft, amount: Number(draft.amount), description: draft.description || null }) })
      if (!response.ok) throw new Error()
      const saved: MoneyTransaction = await response.json()
      setTransactions(current => transaction ? current.map(item => item.id === saved.id ? saved : item) : [saved, ...current])
      announceSuccess(transaction ? 'Transaction updated.' : 'Transaction recorded.')
      return saved
    } catch { setFinanceError('Could not save that transaction. Check the amount and try again.'); return null }
  }
  async function deleteTransaction(transaction: MoneyTransaction) {
    if (!window.confirm(`Delete this ${transaction.type}?`)) return
    try { const response = await apiFetch(`/api/transactions/${transaction.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error(); setTransactions(current => current.filter(item => item.id !== transaction.id)); announceSuccess('Transaction deleted.') }
    catch { setFinanceError('Could not delete that transaction.') }
  }
  async function saveBudget(draft: BudgetDraft, budget: Budget | null): Promise<Budget | null> {
    setFinanceError('')
    try {
      const response = await apiFetch(budget ? `/api/budgets/${budget.id}` : '/api/budgets', { method: budget ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...draft, amount: Number(draft.amount) }) })
      if (!response.ok) throw new Error()
      const saved: Budget = await response.json()
      setBudgets(current => current.some(item => item.id === saved.id) ? current.map(item => item.id === saved.id ? saved : item) : [saved, ...current])
      announceSuccess(budget ? 'Budget updated.' : 'Budget added.')
      return saved
    } catch { setFinanceError('Could not save that budget. Check the amount and try again.'); return null }
  }
  async function deleteBudget(budget: Budget) {
    if (!window.confirm(`Delete the ${budget.category} budget?`)) return
    try { const response = await apiFetch(`/api/budgets/${budget.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error(); setBudgets(current => current.filter(item => item.id !== budget.id)); announceSuccess('Budget deleted.') }
    catch { setFinanceError('Could not delete that budget.') }
  }

  const greeting = tr(getTimeGreeting(currentTime.getHours()))
  const dateLabel = currentTime.toLocaleDateString(getLocale(), { weekday: 'long', month: 'long', day: 'numeric' })
  const overviewError = [error, habitError, goalError, financeError].filter(Boolean).join(' ')
  const overviewLoading = loading || habitLoading || goalLoading || financeLoading

  if (authState !== 'authenticated') {
    return <AuthPage checking={authState === 'checking'} unverified={authState === 'unverified'} email={verificationEmail} mailDebug={mailDebug} verificationUrl={verificationUrl} error={authError} onSubmit={submitAuthentication} onResend={resendVerification} onSignOut={() => void signOut()} canInstall={Boolean(installPrompt)} appInstalled={appInstalled} onInstall={() => void installApp()} />
  }

  return <div className={`shell ${resolvedTheme === 'light' ? 'theme-light' : ''}`}>
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="LUMA home"><span className="brand-mark"><LumaMark /></span><span className="brand-lockup"><strong>LUMA</strong><small>PERSONAL LIFE OS</small></span></a>
      <div className="workspace-label">{tr('Workspace')}</div>
      <nav ref={mobileNavRef} className="nav" aria-label="Primary navigation">
        {primaryNavigation.map(item => <button key={item.view} className={`nav-item ${view === item.view ? 'active' : ''} ${moreViews.includes(item.view) ? 'mobile-overflow-item' : ''}`} aria-current={view === item.view ? 'page' : undefined} onClick={() => setView(item.view)}><span className="nav-icon">{item.icon}</span>{item.label}{item.view === 'today' && <span className="nav-count">{tasks.filter(task => !task.completed && isInTodayFocus(task)).length}</span>}</button>)}
        <button className={`nav-item mobile-more-toggle ${mobileMoreOpen || moreViewActive ? 'active' : ''}`} onClick={() => setMobileMoreOpen(open => !open)} aria-expanded={mobileMoreOpen} aria-controls="mobile-more-menu" aria-current={moreViewActive ? 'page' : undefined}><span className="nav-icon">···</span>{tr('More')}</button>
      </nav>
      {mobileMoreOpen && createPortal(<nav ref={mobileMoreRef} id="mobile-more-menu" className={`mobile-more-menu ${resolvedTheme === 'light' ? 'mobile-more-menu-light' : ''}`} aria-label={tr('More')}>
        <button aria-current={view === 'goals' ? 'page' : undefined} onClick={() => setView('goals')}><span>↗</span>{tr('Goals')}</button>
        <button aria-current={view === 'finance' ? 'page' : undefined} onClick={() => setView('finance')}><span>Rp</span>{tr('Finance')}</button>
        <button aria-current={view === 'insights' ? 'page' : undefined} onClick={() => setView('insights')}><span>▥</span>{tr('Insights')}</button>
        <button aria-current={view === 'settings' ? 'page' : undefined} onClick={() => setView('settings')}><span>⚙</span>{tr('Settings')}</button>
        <button aria-current={view === 'all' ? 'page' : undefined} onClick={() => setView('all')}><span>☷</span>{tr('All tasks')}</button>
      </nav>, document.body)}
      <div className="sidebar-bottom"><div className="avatar">{preferences.displayName.trim().charAt(0).toUpperCase() || 'L'}</div><div className="profile-copy"><strong>{preferences.displayName}</strong><span>{authUser?.email}</span></div><button className="profile-more logout-button" onClick={() => void signOut()} aria-label="Sign out" title="Sign out">↗</button></div>
    </aside>

    <main className="main">
      <header className="topbar"><div className="crumb">{tr('Workspace')} <span>/</span> {tr(view === 'overview' ? 'Overview' : view === 'today' ? 'Today' : view === 'planner' ? 'Planner' : view === 'habits' ? 'Habits' : view === 'notes' ? 'Notes' : view === 'goals' ? 'Goals' : view === 'finance' ? 'Finance' : view === 'insights' ? 'Insights' : view === 'settings' ? 'Settings' : 'Tasks')}</div><div className="mobile-brand"><span className="brand-mark"><LumaMark /></span><span className="brand-lockup"><strong>LUMA</strong><small>PERSONAL LIFE OS</small></span></div><div className="top-actions"><label className="search"><span>⌕</span><input ref={searchRef} value={query} onFocus={() => setSearchOpen(true)} onChange={e => { setQuery(e.target.value); setSearchOpen(true); setSearchIndex(0) }} placeholder={tr('Search everything')}/><kbd>⌘ K</kbd></label><button className="avatar small account-button" onClick={() => void signOut()} aria-label={tr('Sign out')} title={tr('Sign out')}>{preferences.displayName.trim().charAt(0).toUpperCase() || 'L'}</button></div></header>
      <div className="content">
        {error && view !== 'overview' && view !== 'planner' && <div className="error-banner" role="alert"><span>{error}</span><button onClick={() => void loadTasks()}>Retry</button></div>}
        {view === 'overview' && overviewError && <div className="error-banner" role="alert"><span>{overviewError}</span><button onClick={() => void retryOverview()}>Retry</button></div>}
        {view === 'overview' && showOnboarding && authUser && <OnboardingCard tasks={tasks} habits={habits} goals={goals} onCreateTask={startCreate} onNavigate={setView} onDismiss={() => { localStorage.setItem(`luma:onboarding:${authUser.id}`, 'done'); setShowOnboarding(false) }} />}
        {view === 'overview' ? <OverviewView tasks={tasks} habits={habits} goals={goals} transactions={transactions} currency={preferences.currency} greeting={greeting} dateLabel={dateLabel} loading={overviewLoading} dataError={Boolean(overviewError)} onRetry={retryOverview} onCreate={startCreate} onToggle={toggleTask} onEdit={startEdit} onDelete={deleteTask} onNavigate={setView} /> : view === 'planner' ? <PlannerView tasks={tasks} loading={loading} error={error} onRetry={loadTasks} selectedDate={selectedDate} query={query} weekStartsOn={preferences.weekStartsOn} onSelectDate={setSelectedDate} onMoveWeek={amount => setSelectedDate(date => moveDate(date, amount * 7))} onMoveMonth={amount => setSelectedDate(date => moveCalendarMonth(date, amount))} onMoveSchedule={moveTaskSchedule} onCreate={startCreate} onCreateAt={startCreate} onToggle={toggleTask} onEdit={startEdit} onDelete={deleteTask} /> : view === 'habits' ? <HabitsView habits={habits.filter(habit => habit.title.toLowerCase().includes(query.toLowerCase()))} loading={habitLoading} error={habitError} onRetry={loadHabits} onSave={saveHabit} onToggle={toggleHabit} onDelete={deleteHabit} weekStartsOn={preferences.weekStartsOn} /> : view === 'notes' ? <NotesView notes={notes.filter(note => `${note.title} ${note.content || ''} ${note.category || ''} ${(note.tags || []).join(' ')}`.toLowerCase().includes(query.toLowerCase()))} loading={noteLoading} error={noteError} onRetry={loadNotes} onSave={saveNote} onUpdate={updateNote} onDelete={deleteNote} /> : view === 'goals' ? <GoalsView goals={goals.filter(goal => `${goal.title} ${goal.description || ''} ${goal.category || ''}`.toLowerCase().includes(query.toLowerCase()))} loading={goalLoading} error={goalError} onRetry={loadGoals} onSave={saveGoal} onDelete={deleteGoal} onSaveMilestone={saveMilestone} onToggleMilestone={toggleMilestone} onDeleteMilestone={deleteMilestone} onEditTask={startEdit} /> : view === 'finance' ? <FinanceView transactions={transactions} budgets={budgets} query={query} loading={financeLoading} error={financeError} onRetry={loadFinance} onSaveTransaction={saveTransaction} onDeleteTransaction={deleteTransaction} onSaveBudget={saveBudget} onDeleteBudget={deleteBudget} /> : view === 'insights' ? <InsightsView tasks={tasks} habits={habits} goals={goals} transactions={transactions} budgets={budgets} weekStartsOn={preferences.weekStartsOn} /> : view === 'settings' ? <SettingsView preferences={preferences} onChange={updatePreferences} data={{ tasks, habits, notes, goals, transactions, budgets }} canInstall={Boolean(installPrompt)} appInstalled={appInstalled} onInstall={() => void installApp()} pushEnabled={pushEnabled} pushBusy={pushBusy} pushMessage={pushMessage} pushError={pushError} onEnablePush={() => void enablePushReminders()} onDisablePush={() => void disablePushReminders()} onTestPush={() => void sendPushTest()} onDeleteAccount={deleteAccount} /> : <>
        <section className="welcome"><div><div className="eyebrow">{dateLabel}</div><h1>{greeting}, <span>{tr('let’s make today count.')}</span></h1><p>{tr('A little clarity goes a long way.')}</p></div><button className="primary-button" onClick={() => startCreate()}><span>＋</span> {tr('New task')}</button></section>
        <section className="day-summary"><div className="summary-copy"><span className="summary-icon">✳</span><div><strong>{completeCount === 0 ? 'A fresh start.' : `${completeCount} ${completeCount === 1 ? 'task' : 'tasks'} complete today.`}</strong><span>{tasks.filter(t => !t.completed && (!t.due_date || t.due_date <= today())).length} things on your plate today</span></div></div><div className="progress-wrap"><div className="progress-track"><span style={{ width: `${tasks.filter(t => t.due_date === today()).length ? Math.round(completeCount / tasks.filter(t => t.due_date === today()).length * 100) : 0}%` }} /></div><span>{tasks.filter(t => t.due_date === today()).length ? Math.round(completeCount / tasks.filter(t => t.due_date === today()).length * 100) : 0}%</span></div></section>
        <section className="task-section"><div className="section-heading"><div><h2>{view === 'today' ? 'Today’s focus' : 'All tasks'} <span className="count-pill">{openTasks.length}</span></h2><p>{view === 'today' ? 'The important things, in one place.' : 'Everything you’re keeping track of.'}</p></div><button className="text-button" onClick={() => startCreate()}>＋ Add task</button></div>
          {loading ? <div className="empty-state"><div className="loader"/><span>Getting things ready…</span></div> : error ? <DataUnavailable message="Your tasks couldn’t be loaded."/> : <>
            <div className="task-list">{openTasks.map(task => <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={startEdit} onDelete={deleteTask}/>)}</div>
            {!openTasks.length && <div className="empty-state"><span className="empty-spark">✳</span><strong>{query ? 'No matching tasks' : 'Nothing urgent on your list'}</strong><span>{query ? 'Try another search.' : 'Enjoy the space, or add a task for later.'}</span>{!query && <button className="text-button" onClick={() => startCreate()}>＋ Create a task</button>}</div>}
            {doneTasks.length > 0 && <div className="completed-section"><div className="completed-heading">COMPLETED <span>{doneTasks.length}</span></div>{doneTasks.map(task => <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={startEdit} onDelete={deleteTask}/>)}</div>}
          </>}
        </section>
        <div className="bottom-note"><span>✦</span> Make room for what matters.</div>
        </>}
      </div>
    </main>
    {successToast && <div key={successToast.id} className="success-toast" role="status" aria-live="polite" aria-atomic="true"><span aria-hidden="true">✓</span>{successToast.message}<button onClick={() => setSuccessToast(null)} aria-label="Dismiss notification">×</button></div>}
    {activeAlarm && <div className="modal-backdrop luma-alarm-backdrop"><section className="task-modal luma-alarm-modal" role="dialog" aria-modal="true" aria-labelledby="luma-alarm-title"><span className="luma-alarm-mark" aria-hidden="true">*</span><div className="eyebrow">{chimeText('due', preferences.language)}</div><h2 id="luma-alarm-title">{activeAlarm.title}</h2>{activeAlarm.description && <p>{activeAlarm.description}</p>}{alarmError && <p className="auth-error" role="alert">{alarmError}</p>}<div className="luma-alarm-actions"><button className="primary-button" disabled={alarmBusy} onClick={() => { void toggleTask(activeAlarm).then(completed => { if (completed) setActiveAlarm(null) }) }}>{chimeText('complete', preferences.language)}</button><button className="secondary-button" disabled={alarmBusy} onClick={() => void snoozeAlarm(activeAlarm)}>{chimeText('snooze', preferences.language)}</button><button className="text-button" disabled={alarmBusy} onClick={() => setActiveAlarm(null)}>{chimeText('dismiss', preferences.language)}</button></div></section></div>}
    {showForm && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowForm(false) }}><form className="task-modal" onSubmit={saveTask}><div className="modal-top"><div><span className="eyebrow">{editing ? 'UPDATE TASK' : 'QUICK CAPTURE'}</span><h2>{editing ? 'Edit task' : "What's on your mind?"}</h2></div><button type="button" className="close-button" onClick={() => setShowForm(false)} aria-label="Close">x</button></div><label className="field-label">{tr('Task title')}<input autoFocus required maxLength={180} placeholder={tr('e.g. Prepare the project brief')} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })}/></label><label className="field-label">{tr('A little context')}<textarea rows={3} placeholder={tr('Add a note (optional)')} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })}/></label><div className="field-row"><label className="field-label">{tr('Due date')}<input type="date" value={draft.due_date} onChange={e => setDraft({ ...draft, due_date: e.target.value })}/></label><label className="field-label">{tr('Priority')}<select value={draft.priority} onChange={e => setDraft({ ...draft, priority: e.target.value as Task['priority'] })}><option value="low">{tr('Low')}</option><option value="medium">{tr('Medium')}</option><option value="high">{tr('High')}</option></select></label></div><label className="field-label">{tr('Goal')}<select value={draft.goal_id ?? ''} onChange={e => setDraft({ ...draft, goal_id: e.target.value ? Number(e.target.value) : null })}><option value="">{tr('No linked goal')}</option>{goals.map(goal => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></label><label className="field-label">{tr('Subtask of')}<select value={draft.parent_task_id ?? ''} onChange={e => setDraft({ ...draft, parent_task_id: e.target.value ? Number(e.target.value) : null })}><option value="">{tr('No parent task')}</option>{tasks.filter(task => task.parent_task_id === null && task.id !== editing?.id && !task.subtasks?.length).map(task => <option key={task.id} value={task.id}>{task.title}</option>)}</select></label><div className="field-row"><label className="field-label">{tr('Repeat')}<select value={draft.recurrence_frequency ?? ''} onChange={e => setDraft({ ...draft, recurrence_frequency: (e.target.value || null) as Draft['recurrence_frequency'] })}><option value="">{tr('Does not repeat')}</option><option value="daily">{tr('Daily')}</option><option value="weekly">{tr('Weekly')}</option><option value="monthly">{tr('Monthly')}</option></select></label>{draft.recurrence_frequency && <label className="field-label">{tr('Time zone')}<input readOnly value={draft.recurrence_timezone}/></label>}</div><label className="field-label">{tr('Reminder (optional)')}<input type="datetime-local" value={draft.reminder_at} onChange={e => setDraft({ ...draft, reminder_at: e.target.value })}/><div className={pushEnabled ? "reminder-push-guidance is-enabled" : "reminder-push-guidance"}><small>{chimeText(pushEnabled ? 'activeHint' : 'setupHint', preferences.language)}</small>{!pushEnabled && <button type="button" className="reminder-push-button" disabled={pushBusy} onClick={() => void enablePushReminders()}>{chimeText(pushBusy ? 'connecting' : 'enableOnDevice', preferences.language)}</button>}{pushError && <small className="push-error" role="alert">{pushError}</small>}</div></label><div className="field-row schedule-row"><label className="field-label">{tr('Schedule date')}<input type="date" value={draft.schedule_date} onChange={e => setDraft({ ...draft, schedule_date: e.target.value })}/></label><label className="field-label">{tr('Start time')}<input type="time" value={draft.schedule_time} onChange={e => setDraft({ ...draft, schedule_time: e.target.value })}/></label><label className="field-label">{tr('Duration')}<select value={draft.duration_minutes} onChange={e => setDraft({ ...draft, duration_minutes: Number(e.target.value) })}><option value={30}>{tr('30 min')}</option><option value={60}>{tr('1 hour')}</option><option value={90}>{tr('1.5 hours')}</option><option value={120}>{tr('2 hours')}</option><option value={180}>{tr('3 hours')}</option></select></label></div><div className="modal-footer"><span>{tr('Saved to your workspace')}</span><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add task'}</button></div></form></div>}
        {searchOpen && <div className="command-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSearchOpen(false) }}><section className="command-palette"><div className="command-search"><span>⌕</span><input autoFocus value={query} onChange={event => { setQuery(event.target.value); setSearchIndex(0) }} placeholder="Search tasks, notes, goals, transactions…"/><kbd>ESC</kbd></div><div className="command-results">{searchResults.length ? searchResults.map((result, index) => <button className={`command-result ${searchIndex === index ? 'active' : ''}`} key={`${result.view}-${result.title}-${index}`} onMouseEnter={() => setSearchIndex(index)} onClick={() => selectSearchResult(result)}><span className="command-result-icon">{result.action ? '＋' : result.view === 'today' || result.view === 'all' ? '☷' : result.view === 'notes' ? '▤' : result.view === 'goals' ? '↗' : 'Rp'}</span><span><strong>{result.title}</strong><small>{result.detail}</small></span><span className="command-enter">↵</span></button>) : <div className="command-empty">{tr('No matching items yet.')}</div>}</div><div className="command-footer"><span>↑↓ Navigate</span><span>↵ Open</span><span>{tr('Esc to close')}</span></div></section></div>}
  </div>
}

function OnboardingCard({ tasks, habits, goals, onCreateTask, onNavigate, onDismiss }: { tasks: Task[]; habits: Habit[]; goals: Goal[]; onCreateTask: () => void; onNavigate: (view: 'today' | 'planner' | 'habits' | 'notes' | 'goals' | 'finance' | 'insights' | 'settings' | 'all') => void; onDismiss: () => void }) {
  const steps = [
    { title: 'Capture a task', description: 'Get your first thought out of your head.', complete: tasks.length > 0, action: onCreateTask, label: 'Create task' },
    { title: 'Choose a rhythm', description: 'Start with one habit you can keep.', complete: habits.length > 0, action: () => onNavigate('habits'), label: 'Explore habits' },
    { title: 'Set a direction', description: 'Turn a bigger idea into a goal.', complete: goals.length > 0, action: () => onNavigate('goals'), label: 'Explore goals' },
  ]
  const completedSteps = steps.filter(step => step.complete).length
  return <section className="onboarding-card" aria-labelledby="onboarding-title">
    <div className="onboarding-top"><div><span className="eyebrow">A GENTLE START</span><h2 id="onboarding-title">{completedSteps === steps.length ? 'Your foundation is set.' : 'Make LUMA yours.'}</h2><p>{completedSteps === steps.length ? 'You can always add more as life changes.' : 'Start with one small step. Your progress saves as you go.'}</p></div><button className="onboarding-dismiss" onClick={onDismiss} aria-label="Dismiss getting started guide">×</button></div>
    <div className="onboarding-progress" role="progressbar" aria-label="Getting started progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={completedSteps}><span style={{ width: `${completedSteps / steps.length * 100}%` }}/></div>
    <div className="onboarding-steps">{steps.map((step, index) => <button key={step.title} className={step.complete ? 'complete' : ''} onClick={step.action} aria-label={`${step.label}${step.complete ? ', complete' : ''}`}><span>{step.complete ? '✓' : `0${index + 1}`}</span><strong>{step.title}</strong><small>{step.complete ? 'You have started this.' : step.description}</small><i>{step.complete ? 'Done' : '→'}</i></button>)}</div>
  </section>
}

function InstallAppCard({ canInstall, appInstalled, onInstall }: { canInstall: boolean; appInstalled: boolean; onInstall: () => void }) {
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  return <section className="install-card" aria-label="Install LUMA">
    <div className="install-card-copy"><span className="install-glyph" aria-hidden="true"><LumaMark /></span><div><strong>{installTr(appInstalled ? 'installed' : 'ready')}</strong><p>{installTr(appInstalled ? 'installedHint' : 'hint')}</p></div></div>
    <div className="install-card-actions">{canInstall && <button className="secondary-button install-button" onClick={onInstall}>{installTr('install')}</button>}<button className="install-help-button" aria-expanded={instructionsOpen} onClick={() => setInstructionsOpen(value => !value)}>{installTr(instructionsOpen ? 'hide' : 'show')}</button></div>
    {instructionsOpen && <div className="install-instructions"><p><strong>{installTr('android')}:</strong> {installTr('androidHow')}</p><p><strong>{installTr('ios')}:</strong> {installTr('iosHow')}</p><p><strong>{installTr('computer')}:</strong> {installTr('computerHow')}</p></div>}
  </section>
}

function AuthPage({ checking, unverified, email, mailDebug, verificationUrl, error, onSubmit, onResend, onSignOut, canInstall, appInstalled, onInstall }: { checking: boolean; unverified: boolean; email: string; mailDebug: boolean; verificationUrl: string; error: string; onSubmit: (mode: 'login' | 'register' | 'forgot' | 'reset', values: { name?: string; email: string; password?: string; password_confirmation?: string; token?: string }) => Promise<boolean>; onResend: () => Promise<boolean>; onSignOut: () => void; canInstall: boolean; appInstalled: boolean; onInstall: () => void }) {
  const resetToken = decodeURIComponent(window.location.pathname.match(/\/reset-password\/([^/]+)/)?.[1] || '')
  const verificationComplete = new URLSearchParams(window.location.search).get('verified') === '1'
  const verificationInvalid = new URLSearchParams(window.location.search).get('verification') === 'invalid'
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(() => resetToken ? 'reset' : 'login')
  const [name, setName] = useState('')
  const [emailAddress, setEmailAddress] = useState(new URLSearchParams(window.location.search).get('email') || email)
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState('')
  const [resending, setResending] = useState(false)

  if (unverified) {
    return <main className="auth-screen"><section className="auth-card verification-card"><div className="auth-story"><a className="auth-brand" href="/"><span className="brand-mark"><LumaMark /></span><span><strong>LUMA</strong><small>PERSONAL LIFE OS</small></span></a><div className="auth-story-copy"><span className="eyebrow">ONE LAST STEP</span><h1>Make it <em>official.</em></h1><p>Verify your email so your LUMA workspace stays yours.</p></div></div><div className="auth-form-wrap"><div className="auth-form-heading"><span className="eyebrow">CHECK YOUR INBOX</span><h2>Verify your email.</h2><p>We sent a secure link to <strong>{email}</strong>. Open it in this browser to unlock your private workspace.</p></div>{verificationInvalid && <p className="auth-error" role="alert">That verification link has expired or is invalid. Request a fresh link below.</p>}{mailDebug && <p className="auth-success" role="status">Local development mail is enabled. Email is not delivered to Gmail yet; use the local link below or find the latest message in <code>storage/logs/laravel.log</code>.</p>}{error && <p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" disabled={resending} onClick={async () => { setResending(true); const sent = await onResend(); setSuccess(sent ? mailDebug ? 'A fresh link is ready for this account.' : 'A fresh verification link is on its way.' : ''); setResending(false) }}>{resending ? 'Sending…' : 'Resend verification email'}<span>→</span></button>{success && <p className="auth-success" role="status">{success}{verificationUrl && <> <a href={verificationUrl}>Verify this account</a></>}</p>}<button className="auth-text-button" onClick={onSignOut}>Sign out and use another account</button><div className="auth-footnote"><span className="auth-lock">⌑</span><span>Keep this page open, then return after verifying.</span></div><InstallAppCard canInstall={canInstall} appInstalled={appInstalled} onInstall={onInstall}/></div></section></main>
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    const values = { name, email: emailAddress, ...(mode === 'forgot' ? {} : { password }), ...(mode === 'register' || mode === 'reset' ? { password_confirmation: passwordConfirmation } : {}), ...(mode === 'reset' ? { token: resetToken } : {}) }
    const succeeded = await onSubmit(mode, values)
    if (succeeded && mode === 'forgot') { setSuccess('If an account matches, a reset link will be sent shortly.') }
    if (succeeded && mode === 'reset') { setSuccess('Your password has been updated. You can sign in now.'); setMode('login'); window.history.replaceState({}, '', '/') }
    setSubmitting(false)
  }

  const isPasswordMode = mode === 'login' || mode === 'register' || mode === 'reset'
  const heading = mode === 'login' ? 'Welcome back.' : mode === 'register' ? 'Create your space.' : mode === 'forgot' ? 'Find your way back.' : 'Choose a new password.'
  const submitLabel = mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Update password'

  return <main className="auth-screen">
    <section className="auth-card">
      <div className="auth-story">
        <a className="auth-brand" href="/" aria-label="LUMA home"><span className="brand-mark"><LumaMark /></span><span><strong>LUMA</strong><small>PERSONAL LIFE OS</small></span></a>
        <svg className="auth-brand-art" viewBox="0 0 360 280" fill="none" aria-hidden="true" focusable="false">
          <defs><radialGradient id="auth-art-glow"><stop stopColor="#C9B99C" stopOpacity=".24"/><stop offset="1" stopColor="#C9B99C" stopOpacity="0"/></radialGradient></defs>
          <ellipse cx="182" cy="139" rx="159" ry="74" transform="rotate(-27 182 139)" fill="url(#auth-art-glow)"/>
          <ellipse cx="182" cy="139" rx="145" ry="63" transform="rotate(-27 182 139)" stroke="currentColor" strokeOpacity=".24"/>
          <ellipse cx="182" cy="139" rx="108" ry="47" transform="rotate(27 182 139)" stroke="currentColor" strokeOpacity=".14"/>
          <image href="/luma-symbol.svg" x="125" y="82" width="114" height="114"/>
          <circle cx="311" cy="64" r="3" fill="currentColor" fillOpacity=".72"/>
          <circle cx="67" cy="217" r="1.8" fill="currentColor" fillOpacity=".48"/>
        </svg>
        <div className="auth-story-copy"><span className="eyebrow">A LITTLE MORE ROOM TO LIVE</span><h1>Know what matters <em>today.</em></h1><p>Plan tasks, build routines, keep goals in view, and track everyday spending in one calmer workspace.</p></div>
        <div className="auth-privacy"><span>✦</span> Your personal space, made yours.</div>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-form-heading"><span className="eyebrow">{mode === 'login' ? 'YOUR SPACE IS READY' : mode === 'register' ? 'START WITH A CLEARER DAY' : 'ACCOUNT ACCESS'}</span><h2>{checking ? 'Just a moment.' : tr(heading)}</h2><p>{checking ? 'Opening your private workspace…' : mode === 'login' ? 'Sign in to pick up where you left off.' : mode === 'register' ? 'A few details and your personal workspace is ready.' : mode === 'forgot' ? 'We’ll send a secure password reset link if the address is registered.' : 'Use at least 10 characters for your new password.'}</p></div>
        {!checking && verificationInvalid && mode === 'login' && <p className="auth-error" role="alert">That verification link has expired or is invalid. Sign in, then request a fresh link.</p>}
        {!checking && verificationComplete && mode === 'login' && <p className="auth-success" role="status">Your email is verified. Sign in to continue.</p>}
        {checking ? <div className="auth-loading"><span className="loader"/></div> : <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && <label className="auth-field">Your name<input autoComplete="name" maxLength={60} required value={name} onChange={event => setName(event.target.value)} placeholder="How should we call you?"/></label>}
          <label className="auth-field">{tr('Email address')}<input autoComplete="email" type="email" maxLength={255} required value={emailAddress} onChange={event => setEmailAddress(event.target.value)} placeholder="you@example.com"/></label>
          {isPasswordMode && <label className="auth-field">{tr(mode === 'reset' ? 'New password' : 'Password')}<input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type="password" minLength={mode === 'register' || mode === 'reset' ? 10 : undefined} required value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === 'register' || mode === 'reset' ? 'At least 10 characters' : 'Your password'}/></label>}
          {(mode === 'register' || mode === 'reset') && <label className="auth-field">Confirm password<input autoComplete="new-password" type="password" minLength={10} required value={passwordConfirmation} onChange={event => setPasswordConfirmation(event.target.value)} placeholder="Enter your password again"/></label>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {success && <p className="auth-success" role="status">{success}</p>}
          <button className="auth-submit" disabled={submitting}>{submitting ? 'Please wait…' : tr(submitLabel)}<span>→</span></button>
        </form>}
        {!checking && <div className="auth-switch">{mode === 'login' ? <><button onClick={() => { setMode('forgot'); setSuccess(''); }}>Forgot password?</button><br/>New to LUMA? <button onClick={() => { setMode('register'); setSuccess(''); }}>Create an account</button></> : mode === 'register' ? <>Already have an account? <button onClick={() => { setMode('login'); setSuccess(''); }}>Sign in</button></> : <button onClick={() => { setMode('login'); setSuccess(''); }}>Back to sign in</button>}</div>}
        {!checking && <InstallAppCard canInstall={canInstall} appInstalled={appInstalled} onInstall={onInstall}/>}
        <div className="auth-footnote">
          <svg className="auth-lock" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.2 16.2 4.5v4.6c0 4.1-2.6 7-6.2 8.7-3.6-1.7-6.2-4.6-6.2-8.7V4.5L10 2.2Z" stroke="currentColor" strokeWidth="1.2"/><path d="m7.4 9.9 1.7 1.7 3.6-3.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          <div className="auth-footnote-copy"><span>Your account stays private.</span><nav aria-label="Legal information"><a href="/privacy">Privacy</a><span aria-hidden="true">·</span><a href="/terms">Terms</a></nav></div>
        </div>
      </div>
    </section>
  </main>
}

function TaskRow({ task, onToggle, onEdit, onDelete }: { task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void }) {
  return <div className="task-tree"><article className={`task-row ${task.completed ? 'is-complete' : ''} ${task.parent_task_id ? 'is-subtask' : ''}`}><button className="check-button" onClick={() => onToggle(task)} aria-label={tr(task.completed ? 'Mark incomplete' : 'Complete task')}>{task.completed && 'x'}</button><button className="task-title-button" onClick={() => onEdit(task)}><span className="task-title">{task.title}</span>{task.description && <span className="task-description">{task.description}</span>}{task.recurrence_frequency && <span className="task-description">{tr('Repeats')} {tr(task.recurrence_frequency)}</span>}</button><span className={`priority-dot ${task.priority}`} title={`${tr(task.priority)} ${tr('priority')}`}/><span className="task-date">{fmt(task.due_date)}</span><div className="row-actions"><button onClick={() => onEdit(task)} aria-label={`${tr('Edit task')} ${task.title}`}>Edit</button><button onClick={() => onDelete(task)} aria-label={`${tr('Delete task')} ${task.title}`}>x</button></div></article>{task.subtasks?.map(subtask => <article className={`task-row task-subrow ${subtask.completed ? 'is-complete' : ''}`} key={subtask.id}><span className="subtask-branch" aria-hidden="true">-</span><button className="check-button" onClick={() => onToggle(subtask)} aria-label={tr(subtask.completed ? 'Mark incomplete' : 'Complete task')}>{subtask.completed && 'x'}</button><button className="task-title-button" onClick={() => onEdit(subtask)}><span className="task-title">{subtask.title}</span><span className="task-description">{tr(subtask.completed ? 'Completed' : 'Subtask')}</span></button><span className={`priority-dot ${subtask.priority}`} title={`${tr(subtask.priority)} ${tr('priority')}`}/><span className="task-date">{fmt(subtask.due_date)}</span><div className="row-actions"><button onClick={() => onEdit(subtask)} aria-label={`${tr('Edit task')} ${subtask.title}`}>Edit</button><button onClick={() => onDelete(subtask)} aria-label={`${tr('Delete task')} ${subtask.title}`}>x</button></div></article>)}</div>
}

function PlannerView({ tasks, loading, error, onRetry, selectedDate, query, weekStartsOn, onSelectDate, onMoveWeek, onMoveMonth, onCreate, onCreateAt, onToggle, onEdit, onDelete, onMoveSchedule }: { tasks: Task[]; loading: boolean; error: string; onRetry: () => void; selectedDate: string; query: string; weekStartsOn: 0 | 1; onSelectDate: (date: string) => void; onMoveWeek: (amount: number) => void; onMoveMonth: (amount: number) => void; onCreate: () => void; onCreateAt: (time: string) => void; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onMoveSchedule: (task: Task, date: string) => void }) {
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week')
  const [movingTask, setMovingTask] = useState<Task | null>(null)
  const [moveDateDraft, setMoveDateDraft] = useState('')
  const days = weekDays(selectedDate, weekStartsOn)
  const start = fromDateKey(days[0])
  const end = fromDateKey(days[6])
  const weekLabel = start.getMonth() === end.getMonth()
    ? `${start.toLocaleDateString(getLocale(), { month: 'long' })} ${start.getDate()} ? ${end.getDate()}, ${end.getFullYear()}`
    : `${start.toLocaleDateString(getLocale(), { month: 'short', day: 'numeric' })} ? ${end.toLocaleDateString(getLocale(), { month: 'short', day: 'numeric', year: 'numeric' })}`
  const monthStart = `${selectedDate.slice(0, 7)}-01`
  const monthDays = calendarMonthGrid(selectedDate, weekStartsOn)
  const monthLabel = fromDateKey(monthStart).toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' })
  const countFor = (date: string) => tasks.filter(task => !task.completed && (task.schedule_date || task.due_date) === date).length
  function dropTask(event: DragEvent<HTMLElement>, date: string) {
    event.preventDefault()
    const id = Number(event.dataTransfer.getData('text/plain'))
    const task = tasks.find(item => item.id === id)
    if (task) onMoveSchedule(task, date)
  }
  function taskForDate(date: string) {
    return tasks.filter(task => (task.schedule_date || task.due_date) === date && task.title.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => Number(a.completed) - Number(b.completed))
  }
  const dayTasks = taskForDate(selectedDate)
  const anytime = dayTasks.filter(task => !task.schedule_time).sort((a, b) => Number(a.completed) - Number(b.completed))
  const timed = dayTasks.filter(task => task.schedule_time).sort((a, b) => (a.schedule_time || '').localeCompare(b.schedule_time || ''))
  const hours = Array.from({ length: 24 }, (_, index) => index)
  return <>
    <section className="planner-heading"><div><div className="eyebrow">{tr('MAKE SPACE FOR WHAT MATTERS')}</div><h1>{tr('Your week,')} <span>{tr('with room to breathe.')}</span></h1><p>{tr('Plan gently. Leave a little space between things.')}</p></div><button className="primary-button" onClick={onCreate}><span>+</span> {tr('Plan a task')}</button></section>
    <section className={`planner-panel ${calendarMode === 'month' ? 'planner-panel-month' : ''}`}>
      <div className="planner-toolbar"><div className="week-controls"><button onClick={() => calendarMode === 'week' ? onMoveWeek(-1) : onMoveMonth(-1)} aria-label={tr(calendarMode === 'week' ? 'Previous week' : 'Previous month')}>&lt;</button><button onClick={() => calendarMode === 'week' ? onMoveWeek(1) : onMoveMonth(1)} aria-label={tr(calendarMode === 'week' ? 'Next week' : 'Next month')}>&gt;</button><strong>{calendarMode === 'week' ? weekLabel : monthLabel}</strong></div><div className="planner-toolbar-actions"><div className="planner-view-toggle" role="group" aria-label={tr('Calendar view')}><button className={calendarMode === 'week' ? 'selected' : ''} aria-pressed={calendarMode === 'week'} onClick={() => setCalendarMode('week')}>{tr('Week')}</button><button className={calendarMode === 'month' ? 'selected' : ''} aria-pressed={calendarMode === 'month'} onClick={() => setCalendarMode('month')}>{tr('Month')}</button></div><button className="today-button" onClick={() => onSelectDate(today())}>{tr('Today')}</button></div></div>
      {calendarMode === 'month' ? <>
        <div className="month-calendar" role="grid" aria-label={monthLabel}>
          <div className="month-weekdays" role="row">{monthDays.slice(0, 7).map(date => <span role="columnheader" key={date}>{fromDateKey(date).toLocaleDateString(getLocale(), { weekday: 'short' })}</span>)}</div>
          <div className="month-grid">{monthDays.map(date => <section key={date} role="gridcell" aria-label={longDate(date)} className={`month-day ${date.slice(0, 7) !== selectedDate.slice(0, 7) ? 'outside-month' : ''} ${date === selectedDate ? 'selected-day' : ''} ${date === today() ? 'is-today' : ''}`} onDragOver={event => event.preventDefault()} onDrop={event => dropTask(event, date)}><button className="month-day-number" onClick={() => onSelectDate(date)} aria-label={longDate(date)}>{dayNumber(date)}</button><div className="month-day-tasks">{taskForDate(date).slice(0, 3).map(task => <div className={`month-task ${task.completed ? 'is-complete' : ''}`} key={task.id} draggable onDragStart={event => { event.dataTransfer.setData('text/plain', String(task.id)); event.dataTransfer.effectAllowed = 'move' }}><button className="month-task-title" onClick={() => onEdit(task)} title={task.title}>{task.title}</button><button className="month-task-move" onClick={() => { setMovingTask(task); setMoveDateDraft(task.schedule_date || task.due_date || date) }} aria-label={`${tr('Move task')} ${task.title}`}>&#x2194;</button></div>)}{taskForDate(date).length > 3 && <span className="month-task-overflow">+{taskForDate(date).length - 3}</span>}</div></section>)}</div>
        </div>
        {movingTask && <form className="calendar-move-form" onSubmit={event => { event.preventDefault(); if (moveDateDraft) onMoveSchedule(movingTask, moveDateDraft); setMovingTask(null) }}><strong>{tr('Move task')}: {movingTask.title}</strong><label>{tr('New schedule date')}<input type="date" required value={moveDateDraft} onChange={event => setMoveDateDraft(event.target.value)}/></label><button className="primary-button">{tr('Save date')}</button><button type="button" className="text-button" onClick={() => setMovingTask(null)}>{tr('Cancel')}</button></form>}
      </> : <>
        <div className="week-strip">{days.map(date => <button key={date} className={`week-day ${date === selectedDate ? 'selected' : ''} ${date === today() ? 'is-today' : ''}`} onClick={() => onSelectDate(date)}><span>{fromDateKey(date).toLocaleDateString(getLocale(), { weekday: 'short' })}</span><strong>{dayNumber(date)}</strong><i>{countFor(date) > 0 ? countFor(date) : ''}</i></button>)}</div>
        <div className="agenda-heading"><div><span className="eyebrow">DAY PLAN</span><h2>{longDate(selectedDate)}</h2></div><span className="agenda-count">{dayTasks.length} {dayTasks.length === 1 ? tr('item') : tr('items')}</span></div>
        {loading ? <div className="empty-state"><div className="loader"/><span>{tr('Loading your agenda…')}</span></div> : error ? <DataUnavailable message={tr('Your agenda couldn’t be loaded.')} onRetry={onRetry}/> : <>
          {anytime.length > 0 && <div className="anytime-group"><div className="anytime-label">{tr('ANYTIME')}</div>{anytime.map(task => <PlannerTask key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}/>)}</div>}
          <div className="timeline">{hours.map(hour => { const hourTasks = timed.filter(task => Number(task.schedule_time?.slice(0, 2)) === hour); return <div className="time-slot" key={hour}><div className="time-label">{new Date(2000, 0, 1, hour).toLocaleTimeString(getLocale(), { hour: 'numeric', hour12: true })}</div><div className="slot-content">{hourTasks.map(task => <PlannerTask key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}/>)}<button className="slot-add" onClick={() => onCreateAt(`${String(hour).padStart(2, '0')}:00`)} aria-label={`${tr('Add task at')} ${hour}:00`}>&#x2B;</button></div></div> })}</div>
          {dayTasks.length === 0 && <div className="planner-empty"><span aria-hidden="true">&#x2733;</span><strong>{tr('A clear day is a good plan, too.')}</strong><button className="text-button" onClick={onCreate}>{tr('Add something to this day')}</button></div>}
        </>}
      </>}
    </section>
    <div className="bottom-note"><span aria-hidden="true">&#x2726;</span> {tr('Give your plans a little breathing room.')}</div>
  </>
}

function PlannerTask({ task, onToggle, onEdit, onDelete }: { task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void }) {
  return <article className={`planner-task ${task.completed ? 'is-complete' : ''}`}><button className="check-button" onClick={() => onToggle(task)} aria-label={task.completed ? 'Mark incomplete' : 'Complete task'}>{task.completed && '✓'}</button><button className="planner-task-main" onClick={() => onEdit(task)}><strong>{task.title}</strong><span>{task.schedule_time ? `${task.schedule_time.slice(0, 5)} · ${task.duration_minutes || 60} min` : task.description || 'Due this day'}</span></button><span className={`priority-dot ${task.priority}`} title={`${task.priority} priority`}/><div className="row-actions"><button onClick={() => onEdit(task)} aria-label="Edit task">✎</button><button onClick={() => onDelete(task)} aria-label="Delete task">×</button></div></article>
}

function HabitsView({ habits, loading, error, onRetry, onSave, onToggle, onDelete, weekStartsOn }: { habits: Habit[]; loading: boolean; error: string; onRetry: () => void; onSave: (draft: HabitDraft, habit: Habit | null) => Promise<boolean>; onToggle: (habit: Habit, date: string) => void; onDelete: (habit: Habit) => void; weekStartsOn: 0 | 1 }) {
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [draft, setDraft] = useState<HabitDraft>({ title: '', description: '', target_per_week: 7 })
  const [saving, setSaving] = useState(false)
  const days = weekDays(today(), weekStartsOn)
  const completions = habits.reduce((sum, habit) => sum + habit.check_ins.filter(entry => entry.completed_on >= days[0] && entry.completed_on <= days[6]).length, 0)
  const weeklyTarget = habits.reduce((sum, habit) => sum + habit.target_per_week, 0)
  const weekProgress = weeklyTarget ? Math.min(100, Math.round(completions / weeklyTarget * 100)) : 0
  function createHabit() { setEditing(null); setDraft({ title: '', description: '', target_per_week: 7 }); setShowForm(true) }
  function editHabit(habit: Habit) { setEditing(habit); setDraft({ title: habit.title, description: habit.description || '', target_per_week: habit.target_per_week }); setShowForm(true) }
  async function submit(event: FormEvent) { event.preventDefault(); setSaving(true); const saved = await onSave({ ...draft, title: draft.title.trim() }, editing); setSaving(false); if (saved) setShowForm(false) }
  return <>
    <section className="habits-heading"><div><div className="eyebrow">{tr('SMALL THINGS, DONE OFTEN')}</div><h1>{tr('Keep a promise')} <span>{tr('to yourself.')}</span></h1><p>{tr('Consistency is built one ordinary day at a time.')}</p></div><button className="primary-button" onClick={createHabit}><span>＋</span> {tr('New habit')}</button></section>
    <section className="habit-summary"><div><span className="summary-icon">✳</span><div><strong>{loading || error ? '—' : `${completions} ${tr('small wins this week')}`}</strong><span>{error ? tr('Habit data is temporarily unavailable') : habits.length ? `${weeklyTarget} ${tr('check-ins is your weekly rhythm')}` : tr('Create a habit to begin tracking')}</span></div></div><div className="habit-progress"><div className="progress-track"><span style={{ width: `${loading || error ? 0 : weekProgress}%` }}/></div><span>{loading || error ? '—' : `${weekProgress}%`}</span></div></section>
    {error && <div className="error-banner"><span>{error}</span><button onClick={onRetry}>Retry</button></div>}
    {loading ? <div className="empty-state"><div className="loader"/><span>{tr('Loading your habits…')}</span></div> : error && habits.length === 0 ? <DataUnavailable message={tr('Your habits couldn’t be loaded.')}/> : habits.length === 0 ? <div className="empty-state habits-empty"><span className="empty-spark">✳</span><strong>{tr('Make a little room for a good thing.')}</strong><span>{tr('Start with one habit you’d like to make part of your week.')}</span><button className="text-button" onClick={createHabit}>＋ {tr('Create your first habit')}</button></div> : <div className="habit-grid">{habits.map(habit => <HabitCard key={habit.id} habit={habit} days={days} onToggle={onToggle} onEdit={editHabit} onDelete={onDelete}/>)}</div>}
    <div className="bottom-note"><span>✦</span> Progress is a practice, not a performance.</div>
    {showForm && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowForm(false) }}><form className="task-modal" onSubmit={submit}><div className="modal-top"><div><span className="eyebrow">A SMALL PROMISE</span><h2>{editing ? 'Shape your habit' : 'What would you like to repeat?'}</h2></div><button type="button" className="close-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div><label className="field-label">Habit name<input autoFocus required maxLength={120} placeholder="e.g. Read for ten minutes" value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })}/></label><label className="field-label">Why it matters <textarea rows={3} maxLength={1000} placeholder="A short note for future you (optional)" value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })}/></label><label className="field-label">A gentle weekly target<select value={draft.target_per_week} onChange={event => setDraft({ ...draft, target_per_week: Number(event.target.value) })}>{[1, 2, 3, 4, 5, 6, 7].map(number => <option value={number} key={number}>{number} {number === 1 ? 'time' : 'times'} per week</option>)}</select></label><div className="modal-footer"><span>Your check-ins stay on this device’s database.</span><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save habit' : 'Add habit'}</button></div></form></div>}
  </>
}

function HabitCard({ habit, days, onToggle, onEdit, onDelete }: { habit: Habit; days: string[]; onToggle: (habit: Habit, date: string) => void; onEdit: (habit: Habit) => void; onDelete: (habit: Habit) => void }) {
  const checked = new Set(habit.check_ins.map(entry => entry.completed_on))
  const weeklyCount = days.filter(date => checked.has(date)).length
  let streakDate = checked.has(today()) ? today() : moveDate(today(), -1)
  let streak = 0
  while (checked.has(streakDate)) { streak += 1; streakDate = moveDate(streakDate, -1) }
  const percent = Math.min(100, Math.round(weeklyCount / habit.target_per_week * 100))
  return <article className="habit-card"><div className="habit-card-top"><div className="habit-symbol">✳</div><div className="habit-actions"><button onClick={() => onEdit(habit)} aria-label={`Edit ${habit.title}`}>✎</button><button onClick={() => onDelete(habit)} aria-label={`Delete ${habit.title}`}>×</button></div></div><h2>{habit.title}</h2>{habit.description && <p>{habit.description}</p>}<div className="habit-stats"><span><strong>{streak}</strong> day streak</span><span><strong>{weeklyCount}/{habit.target_per_week}</strong> this week</span></div><div className="habit-week">{days.map(date => { const isChecked = checked.has(date); const future = date > today(); return <button key={date} className={`habit-day ${isChecked ? 'checked' : ''} ${future ? 'future' : ''}`} disabled={future} onClick={() => onToggle(habit, date)} aria-label={`${longDate(date)}${isChecked ? ', completed' : ', not completed'}`} title={longDate(date)}><span>{fromDateKey(date).toLocaleDateString(getLocale(), { weekday: 'narrow' })}</span><i>{isChecked ? '✓' : dayNumber(date)}</i></button> })}</div><div className="habit-meter"><div className="progress-track"><span style={{ width: `${percent}%` }}/></div><span>{percent}%</span></div></article>
}

function NotesView({ notes, loading, error, onRetry, onSave, onUpdate, onDelete }: { notes: Note[]; loading: boolean; error: string; onRetry: () => void; onSave: (draft: NoteDraft, note: Note | null) => Promise<Note | null>; onUpdate: (note: Note, changes: Partial<NoteDraft>) => Promise<void>; onDelete: (note: Note) => void }) {
  const [showArchived, setShowArchived] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [draft, setDraft] = useState<NoteDraft>({ title: '', content: '', content_format: 'plain', category: '', tags: [], pinned: false, favorite: false, archived: false })
  const [tagsText, setTagsText] = useState('')
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)
  const visible = notes.filter(note => note.archived === showArchived)
  const selected = notes.find(note => note.id === selectedId) || null
  useEffect(() => {
    if (selected) {
      setDraft({ title: selected.title, content: selected.content || '', content_format: selected.content_format || 'plain', category: selected.category || '', tags: selected.tags || [], pinned: selected.pinned, favorite: selected.favorite, archived: selected.archived })
      setTagsText((selected.tags || []).join(', '))
    } else if (selectedId === null) {
      setDraft({ title: '', content: '', content_format: 'plain', category: '', tags: [], pinned: false, favorite: false, archived: false })
      setTagsText('')
    }
    setPreview(false)
  }, [selectedId, selected])
  function createNote() {
    setSelectedId(null)
    setDraft({ title: '', content: '', content_format: 'plain', category: '', tags: [], pinned: false, favorite: false, archived: false })
    setTagsText('')
    setPreview(false)
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!draft.title.trim()) return
    setSaving(true)
    const saved = await onSave(draft, selected)
    setSaving(false)
    if (saved) setSelectedId(saved.id)
  }
  async function flag(changes: Partial<NoteDraft>) {
    if (!selected) { setDraft(current => ({ ...current, ...changes })); return }
    const saved = await onSave(draft, selected)
    if (saved) await onUpdate(saved, changes)
  }
  const dirty = selected ? draft.title !== selected.title || draft.content !== (selected.content || '') || draft.content_format !== selected.content_format || draft.category !== (selected.category || '') || JSON.stringify(draft.tags) !== JSON.stringify(selected.tags || []) : Boolean(draft.title || draft.content || draft.category)
  return <>
    <section className="notes-heading"><div><div className="eyebrow">{tr('A PLACE TO PUT IT DOWN')}</div><h1>{tr('Notes for')} <span>{tr('the in-between.')}</span></h1><p>{tr('Thoughts, lists, and little things worth remembering.')}</p></div><button className="primary-button" onClick={createNote}><span>+</span> {tr('New note')}</button></section>
    {error && <div className="error-banner"><span>{error}</span><button onClick={onRetry}>{tr('Retry')}</button></div>}
    <section className="notes-layout"><aside className="notes-list-panel"><div className="notes-list-toolbar"><div className="notes-filters"><button className={!showArchived ? 'selected' : ''} onClick={() => { setShowArchived(false); setSelectedId(null) }}>{tr('Active')}</button><button className={showArchived ? 'selected' : ''} onClick={() => { setShowArchived(true); setSelectedId(null) }}>{tr('Archive')}</button></div><span>{visible.length}</span></div>{loading ? <div className="notes-list-empty">{tr('Loading notes…')}</div> : error && visible.length === 0 ? <div className="notes-list-empty">{tr('Notes couldn’t be loaded. Use Retry above.')}</div> : visible.length === 0 ? <div className="notes-list-empty">{showArchived ? tr('No archived notes.') : tr('Your notes will live here.')}</div> : <div className="notes-list">{visible.map(note => <button key={note.id} className={`note-list-item ${selectedId === note.id ? 'selected' : ''}`} onClick={() => setSelectedId(note.id)}><div className="note-list-top"><strong>{note.title}</strong><span>{note.pinned ? '?' : ''}{note.favorite ? '?' : ''}</span></div><span className="note-snippet">{note.content || tr('No additional text')}</span><div className="note-list-meta"><span>{note.category || tr('Personal')}</span><span>{fmt(note.updated_at.slice(0, 10))}</span></div></button>)}</div>}</aside>
      <form className="note-editor" onSubmit={save}>{selected || draft.title || draft.content || draft.category || selectedId === null ? <>
        <div className="note-editor-toolbar"><span className="note-save-status">{dirty ? tr('Unsaved changes') : selected ? `${tr('Saved')} ${fmt(selected.updated_at.slice(0, 10))}` : tr('New note')}</span><div className="note-editor-actions"><label className="note-format-select"><span>{tr('Format')}</span><select aria-label={tr('Note format')} value={draft.content_format} onChange={event => { setDraft({ ...draft, content_format: event.target.value as NoteDraft['content_format'] }); setPreview(false) }}><option value="plain">{tr('Plain text')}</option><option value="markdown">Markdown</option></select></label><div className="note-mode-toggle" role="group" aria-label={tr('Note editor mode')}><button type="button" aria-pressed={!preview} className={!preview ? 'selected' : ''} onClick={() => setPreview(false)}>{tr('Write')}</button><button type="button" disabled={draft.content_format !== 'markdown'} aria-pressed={preview} className={preview ? 'selected' : ''} onClick={() => setPreview(true)}>{tr('Preview')}</button></div>{selected && <><button type="button" className={selected.pinned ? 'enabled' : ''} onClick={() => void flag({ pinned: !selected.pinned })} aria-label={tr('Pin note')}>&#x25C6;</button><button type="button" className={selected.favorite ? 'enabled' : ''} onClick={() => void flag({ favorite: !selected.favorite })} aria-label={tr('Favorite note')}>&#x2605;</button><button type="button" onClick={() => { void flag({ archived: !selected.archived }); setSelectedId(null) }} aria-label={tr(selected.archived ? 'Restore note' : 'Archive note')}>{selected.archived ? 'R' : 'A'}</button><button type="button" className="note-delete" onClick={() => { onDelete(selected); setSelectedId(null) }} aria-label={tr('Delete note')}>x</button></>}<button className="note-save-button" disabled={saving || !draft.title.trim()}>{saving ? tr('Saving…') : tr('Save note')}</button></div></div>
        <input className="note-title-input" required maxLength={180} placeholder={tr('Untitled note')} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })}/><div className="note-meta-inputs"><input placeholder={tr('Category')} maxLength={60} value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value })}/><input placeholder={tr('Tags, separated by commas')} value={tagsText} onChange={event => { setTagsText(event.target.value); setDraft({ ...draft, tags: event.target.value.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 12) }) }}/></div>{preview && draft.content_format === 'markdown' ? <SafeMarkdown content={draft.content}/> : <textarea className="note-content-input" placeholder={tr('Start wherever you are…')} value={draft.content} onChange={event => setDraft({ ...draft, content: event.target.value })}/>}<div className="note-editor-footer">{draft.tags.map(tag => <span key={tag}>#{tag}</span>)}<span className="note-word-count">{draft.content.trim() ? `${draft.content.trim().split(/\s+/).length} ${tr('words')}` : `0 ${tr('words')}`}</span></div>
      </> : <div className="note-blank"><span>NOTE</span><strong>{tr('Choose a note to settle into it.')}</strong><button type="button" className="text-button" onClick={createNote}>? {tr('Start a new note')}</button></div>}</form>
    </section>
    <div className="bottom-note"><span>L</span> {tr('Let your thoughts land somewhere.')}</div>
  </>
}

function GoalsView({ goals, loading, error, onRetry, onSave, onDelete, onSaveMilestone, onToggleMilestone, onDeleteMilestone, onEditTask }: { goals: Goal[]; loading: boolean; error: string; onRetry: () => void; onSave: (draft: GoalDraft, goal: Goal | null) => Promise<Goal | null>; onDelete: (goal: Goal) => void; onSaveMilestone: (goal: Goal, title: string) => Promise<boolean>; onToggleMilestone: (goal: Goal, milestone: Milestone) => void; onDeleteMilestone: (goal: Goal, milestone: Milestone) => void; onEditTask: (task: Task) => void }) {
  const [statusFilter, setStatusFilter] = useState<'all' | Goal['status']>('active')
  const [editing, setEditing] = useState<Goal | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<GoalDraft>({ title: '', description: '', category: '', start_date: today(), deadline: '', status: 'active' })
  const [addingMilestone, setAddingMilestone] = useState<number | null>(null)
  const [milestoneTitle, setMilestoneTitle] = useState('')
  const visible = goals.filter(goal => statusFilter === 'all' || goal.status === statusFilter)
  const activeGoals = goals.filter(goal => goal.status === 'active').length
  function createGoal() { setEditing(null); setDraft({ title: '', description: '', category: '', start_date: today(), deadline: '', status: 'active' }); setShowForm(true) }
  function editGoal(goal: Goal) { setEditing(goal); setDraft({ title: goal.title, description: goal.description || '', category: goal.category || '', start_date: goal.start_date, deadline: goal.deadline || '', status: goal.status }); setShowForm(true) }
  async function submit(event: FormEvent) { event.preventDefault(); setSaving(true); const goal = await onSave({ ...draft, title: draft.title.trim(), category: draft.category.trim() }, editing); setSaving(false); if (goal) setShowForm(false) }
  async function addMilestone(event: FormEvent, goal: Goal) { event.preventDefault(); if (!milestoneTitle.trim()) return; const saved = await onSaveMilestone(goal, milestoneTitle.trim()); if (saved) { setMilestoneTitle(''); setAddingMilestone(null) } }
  return <>
    <section className="goals-heading"><div><div className="eyebrow">A DIRECTION, NOT A DEADLINE</div><h1>Things you’re <span>growing toward.</span></h1><p>Make the big things feel a little more reachable.</p></div><button className="primary-button" onClick={createGoal}><span>＋</span> New goal</button></section>
    <section className="goals-summary"><div><span className="summary-icon">↗</span><div><strong>{activeGoals} active {activeGoals === 1 ? 'goal' : 'goals'}</strong><span>Progress comes from the steps you finish.</span></div></div><div className="goal-filters">{(['active', 'paused', 'completed', 'all'] as const).map(status => <button key={status} className={statusFilter === status ? 'selected' : ''} onClick={() => setStatusFilter(status)}>{status === 'all' ? 'All' : status}</button>)}</div></section>
    {error && <div className="error-banner"><span>{error}</span><button onClick={onRetry}>Retry</button></div>}
    {loading ? <div className="empty-state"><div className="loader"/><span>Loading your goals…</span></div> : error && visible.length === 0 ? <DataUnavailable message="Your goals couldn’t be loaded."/> : visible.length === 0 ? <div className="empty-state goals-empty"><span className="empty-spark">↗</span><strong>{statusFilter === 'active' ? 'Start with something you care about.' : `No ${statusFilter} goals.`}</strong><span>Set a direction, then break it into smaller steps.</span>{statusFilter === 'active' && <button className="text-button" onClick={createGoal}>＋ Create your first goal</button>}</div> : <div className="goals-grid">{visible.map(goal => <article className="goal-card" key={goal.id}><div className="goal-card-top"><span className="goal-category">{goal.category || 'PERSONAL'}</span><div className="goal-card-actions"><button onClick={() => editGoal(goal)} aria-label={`Edit ${goal.title}`}>✎</button><button onClick={() => onDelete(goal)} aria-label={`Delete ${goal.title}`}>×</button></div></div><h2>{goal.title}</h2>{goal.description && <p className="goal-description">{goal.description}</p>}<div className="goal-progress-copy"><strong>{goal.milestones.length ? Math.round(goal.milestones.filter(item => item.completed).length / goal.milestones.length * 100) : 0}%</strong><span>{goal.milestones.filter(item => item.completed).length} of {goal.milestones.length} milestones</span></div><div className="goal-progress-track"><span style={{ width: `${goal.milestones.length ? Math.round(goal.milestones.filter(item => item.completed).length / goal.milestones.length * 100) : 0}%` }}/></div><div className="goal-meta"><span>{goal.deadline ? `Due ${fmt(goal.deadline)}` : `Started ${fmt(goal.start_date)}`}</span><select aria-label={`Status for ${goal.title}`} value={goal.status} onChange={event => void onSave({ title: goal.title, description: goal.description || '', category: goal.category || '', start_date: goal.start_date, deadline: goal.deadline || '', status: event.target.value as Goal['status'] }, goal)}><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option></select></div><div className="milestone-section"><div className="milestone-heading"><span>MILESTONES</span><button onClick={() => { setAddingMilestone(addingMilestone === goal.id ? null : goal.id); setMilestoneTitle('') }}>＋ Add</button></div>{goal.milestones.map(milestone => <div className="milestone-row" key={milestone.id}><button className={`milestone-check ${milestone.completed ? 'checked' : ''}`} onClick={() => onToggleMilestone(goal, milestone)} aria-label={milestone.completed ? 'Reopen milestone' : 'Complete milestone'}>{milestone.completed && '✓'}</button><span className={milestone.completed ? 'done' : ''}>{milestone.title}</span><button className="milestone-delete" onClick={() => onDeleteMilestone(goal, milestone)} aria-label={`Delete milestone ${milestone.title}`}>×</button></div>)}{addingMilestone === goal.id && <form className="milestone-form" onSubmit={event => void addMilestone(event, goal)}><input autoFocus maxLength={140} placeholder="A small next step…" value={milestoneTitle} onChange={event => setMilestoneTitle(event.target.value)}/><button disabled={!milestoneTitle.trim()}>Add</button></form>}{goal.milestones.length === 0 && addingMilestone !== goal.id && <span className="milestone-hint">Break this goal into a first step.</span>}</div>{goal.tasks?.length ? <div className="goal-linked-tasks"><strong>{tr('Linked tasks')}</strong>{goal.tasks.map(task => <button type="button" key={task.id} onClick={() => onEditTask(task)}><span>{task.completed ? '?' : '?'}</span>{task.title}<small>{tr(task.completed ? 'Completed' : 'Open')}</small></button>)}</div> : null}</article>)}</div>}
    <div className="bottom-note"><span>✦</span> Small steps still take you somewhere.</div>
    {showForm && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowForm(false) }}><form className="task-modal" onSubmit={submit}><div className="modal-top"><div><span className="eyebrow">A DIRECTION TO GROW TOWARD</span><h2>{editing ? 'Refine your goal' : 'What matters to you?'}</h2></div><button type="button" className="close-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div><label className="field-label">Goal<input autoFocus required maxLength={180} placeholder="e.g. Build a calmer morning routine" value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })}/></label><label className="field-label">Why it matters<textarea rows={3} maxLength={3000} placeholder="Keep the reason close (optional)" value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })}/></label><div className="field-row"><label className="field-label">Category<input maxLength={60} placeholder="Personal, health…" value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value })}/></label><label className="field-label">Status<select value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value as Goal['status'] })}><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option></select></label></div><div className="field-row"><label className="field-label">Start date<input type="date" required value={draft.start_date} onChange={event => setDraft({ ...draft, start_date: event.target.value })}/></label><label className="field-label">Target date<input type="date" min={draft.start_date} value={draft.deadline} onChange={event => setDraft({ ...draft, deadline: event.target.value })}/></label></div><div className="modal-footer"><span>Milestones make progress visible.</span><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save goal' : 'Create goal'}</button></div></form></div>}
  </>
}

const idr = (amount: number | string, currency: Preferences['currency'] = readPreferences().currency) => new Intl.NumberFormat(currency === 'IDR' ? 'id-ID' : 'en-US', { style: 'currency', currency, maximumFractionDigits: currency === 'IDR' ? 0 : 2 }).format(Number(amount) || 0)
const transactionCategories = ['Food', 'Transport', 'Housing', 'Bills', 'Health', 'Shopping', 'Education', 'Income', 'Other']

function FinanceView({ transactions, budgets, query, loading, error, onRetry, onSaveTransaction, onDeleteTransaction, onSaveBudget, onDeleteBudget }: { transactions: MoneyTransaction[]; budgets: Budget[]; query: string; loading: boolean; error: string; onRetry: () => void; onSaveTransaction: (draft: TransactionDraft, transaction: MoneyTransaction | null) => Promise<MoneyTransaction | null>; onDeleteTransaction: (transaction: MoneyTransaction) => void; onSaveBudget: (draft: BudgetDraft, budget: Budget | null) => Promise<Budget | null>; onDeleteBudget: (budget: Budget) => void }) {
  const [month, setMonth] = useState(today().slice(0, 7))
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [transactionOpen, setTransactionOpen] = useState(false)
  const [budgetOpen, setBudgetOpen] = useState(false)
  const [editing, setEditing] = useState<MoneyTransaction | null>(null)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [saving, setSaving] = useState(false)
  const [transactionDraft, setTransactionDraft] = useState<TransactionDraft>({ type: 'expense', amount: '', category: 'Food', description: '', transaction_date: today() })
  const [budgetDraft, setBudgetDraft] = useState<BudgetDraft>({ category: 'Food', period: `${month}-01`, amount: '' })
  const monthTransactions = transactions.filter(item => item.transaction_date.slice(0, 7) === month)
  const monthBudgets = budgets.filter(item => item.period.slice(0, 7) === month)
  const income = monthTransactions.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount), 0)
  const expenses = monthTransactions.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0)
  const spending = Object.entries(monthTransactions.filter(item => item.type === 'expense').reduce<Record<string, number>>((result, item) => { result[item.category] = (result[item.category] || 0) + Number(item.amount); return result }, {})).sort((a, b) => b[1] - a[1])
  const filteredTransactions = monthTransactions.filter(item => (filter === 'all' || item.type === filter) && `${item.category} ${item.description || ''}`.toLowerCase().includes(query.toLowerCase()))
  const maxSpend = Math.max(1, ...spending.map(([, amount]) => amount))
  function openNewTransaction() { setEditing(null); setTransactionDraft({ type: 'expense', amount: '', category: 'Food', description: '', transaction_date: today() }); setTransactionOpen(true) }
  function editTransaction(item: MoneyTransaction) { setEditing(item); setTransactionDraft({ type: item.type, amount: item.amount, category: item.category, description: item.description || '', transaction_date: item.transaction_date }); setTransactionOpen(true) }
  async function submitTransaction(event: FormEvent) { event.preventDefault(); setSaving(true); const saved = await onSaveTransaction(transactionDraft, editing); setSaving(false); if (saved) setTransactionOpen(false) }
  function openBudget(item: Budget | null = null) { setEditingBudget(item); setBudgetDraft(item ? { category: item.category, period: item.period.slice(0, 10), amount: item.amount } : { category: 'Food', period: `${month}-01`, amount: '' }); setBudgetOpen(true) }
  async function submitBudget(event: FormEvent) { event.preventDefault(); setSaving(true); const saved = await onSaveBudget(budgetDraft, editingBudget); setSaving(false); if (saved) setBudgetOpen(false) }
  const displayMonth = new Date(`${month}-01T12:00:00`).toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' })
  const currency = readPreferences().currency
  return <>
    <section className="finance-heading"><div><div className="eyebrow">A CLEARER PICTURE, ONE CHOICE AT A TIME</div><h1>Your money, <span>with a little more clarity.</span></h1><p>Just the numbers you choose to keep.</p></div><button className="primary-button" onClick={openNewTransaction}><span>＋</span> Add transaction</button></section>
    <div className="finance-toolbar"><div><span className="eyebrow">MONTHLY VIEW</span><strong>{displayMonth}</strong></div><input type="month" value={month} onChange={event => setMonth(event.target.value)} aria-label="Select month"/></div>
    {error && <div className="error-banner"><span>{error}</span><button onClick={onRetry}>Retry</button></div>}
    {loading ? <div className="empty-state"><div className="loader"/><span>Loading your numbers…</span></div> : error ? <DataUnavailable message="Your finance data couldn’t be loaded."/> : <>
      <section className="finance-summary"><article><span>INCOME</span><strong>{idr(income)}</strong><small>{monthTransactions.filter(item => item.type === 'income').length} entries</small></article><article><span>SPENDING</span><strong>{idr(expenses)}</strong><small>{monthTransactions.filter(item => item.type === 'expense').length} entries</small></article><article><span>NET THIS MONTH</span><strong className={income - expenses < 0 ? 'negative' : ''}>{idr(income - expenses)}</strong><small>Income minus spending</small></article></section>
      <section className="finance-columns"><article className="finance-panel"><div className="finance-panel-heading"><div><span className="eyebrow">SPENDING BREAKDOWN</span><h2>Where it went</h2></div></div>{spending.length ? <div className="spend-bars">{spending.map(([category, amount]) => <div className="spend-bar-row" key={category}><div><span>{category}</span><strong>{idr(amount)}</strong></div><div className="spend-track"><i style={{ width: `${Math.max(3, amount / maxSpend * 100)}%` }}/></div></div>)}</div> : <div className="finance-empty">Your spending categories will appear here.</div>}</article>
        <article className="finance-panel"><div className="finance-panel-heading"><div><span className="eyebrow">A SOFT LIMIT, NOT A RULE</span><h2>Monthly budgets</h2></div><button className="text-button" onClick={() => openBudget()}>＋ Add budget</button></div>{monthBudgets.length ? <div className="budget-list">{monthBudgets.map(budget => { const spent = spending.find(([category]) => category === budget.category)?.[1] || 0; const progress = Math.min(100, Math.round(spent / Number(budget.amount) * 100)); return <div className="budget-row" key={budget.id}><div className="budget-row-head"><button onClick={() => openBudget(budget)}>{budget.category}</button><div><strong>{idr(spent)}</strong><span> of {idr(budget.amount)}</span><button className="budget-delete" onClick={() => onDeleteBudget(budget)} aria-label={`Delete ${budget.category} budget`}>×</button></div></div><div className="spend-track"><i className={progress >= 100 ? 'over' : ''} style={{ width: `${progress}%` }}/></div><small>{progress >= 100 ? 'Budget reached' : `${progress}% of monthly budget`}</small></div> })}</div> : <div className="finance-empty">Add a category budget when you’re ready.</div>}</article></section>
      <section className="transactions-panel"><div className="finance-panel-heading"><div><span className="eyebrow">YOUR RECORD</span><h2>Transactions <span className="count-pill">{filteredTransactions.length}</span></h2></div><div className="transaction-filters">{(['all', 'income', 'expense'] as const).map(item => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div></div>{filteredTransactions.length ? <div className="transaction-list">{filteredTransactions.map(item => <article className="transaction-row" key={item.id}><span className={`transaction-symbol ${item.type}`}>{item.type === 'income' ? '↙' : '↗'}</span><div className="transaction-name"><strong>{item.description || item.category}</strong><span>{item.category} · {fmt(item.transaction_date)}</span></div><strong className={`transaction-amount ${item.type}`}>{item.type === 'income' ? '+' : '−'}{idr(item.amount)}</strong><div className="row-actions"><button onClick={() => editTransaction(item)} aria-label="Edit transaction">✎</button><button onClick={() => onDeleteTransaction(item)} aria-label="Delete transaction">×</button></div></article>)}</div> : <div className="finance-empty transaction-empty">No transactions in {displayMonth}.</div>}</section>
    </>}
    <div className="bottom-note"><span>✦</span> Awareness is a good place to begin.</div>
    {transactionOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setTransactionOpen(false) }}><form className="task-modal" onSubmit={submitTransaction}><div className="modal-top"><div><span className="eyebrow">MANUAL ENTRY</span><h2>{editing ? 'Edit transaction' : 'Where did it go?'}</h2></div><button type="button" className="close-button" onClick={() => setTransactionOpen(false)} aria-label="Close">×</button></div><div className="finance-type-toggle"><button type="button" className={transactionDraft.type === 'expense' ? 'selected expense' : ''} onClick={() => setTransactionDraft({ ...transactionDraft, type: 'expense' })}>Expense</button><button type="button" className={transactionDraft.type === 'income' ? 'selected income' : ''} onClick={() => setTransactionDraft({ ...transactionDraft, type: 'income' })}>Income</button></div><label className="field-label">Amount ({currency})<input required type="number" min="0.01" step="0.01" placeholder="0" value={transactionDraft.amount} onChange={event => setTransactionDraft({ ...transactionDraft, amount: event.target.value })}/></label><div className="field-row"><label className="field-label">Category<select value={transactionDraft.category} onChange={event => setTransactionDraft({ ...transactionDraft, category: event.target.value })}>{transactionCategories.map(category => <option key={category}>{category}</option>)}</select></label><label className="field-label">Date<input required type="date" value={transactionDraft.transaction_date} onChange={event => setTransactionDraft({ ...transactionDraft, transaction_date: event.target.value })}/></label></div><label className="field-label">Note <input maxLength={180} placeholder="Optional detail" value={transactionDraft.description} onChange={event => setTransactionDraft({ ...transactionDraft, description: event.target.value })}/></label><div className="modal-footer"><span>Stored in your local database.</span><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save transaction'}</button></div></form></div>}
    {budgetOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setBudgetOpen(false) }}><form className="task-modal" onSubmit={submitBudget}><div className="modal-top"><div><span className="eyebrow">MONTHLY BUDGET</span><h2>{editingBudget ? 'Adjust a budget' : 'Make a little plan'}</h2></div><button type="button" className="close-button" onClick={() => setBudgetOpen(false)} aria-label="Close">×</button></div><label className="field-label">Category<select value={budgetDraft.category} onChange={event => setBudgetDraft({ ...budgetDraft, category: event.target.value })}>{transactionCategories.filter(category => category !== 'Income').map(category => <option key={category}>{category}</option>)}</select></label><div className="field-row"><label className="field-label">Month<input required type="month" value={budgetDraft.period.slice(0, 7)} onChange={event => setBudgetDraft({ ...budgetDraft, period: `${event.target.value}-01` })}/></label><label className="field-label">Limit ({currency})<input required type="number" min="0.01" step="0.01" value={budgetDraft.amount} onChange={event => setBudgetDraft({ ...budgetDraft, amount: event.target.value })}/></label></div><div className="modal-footer"><span>Set one budget per category and month.</span><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editingBudget ? 'Save budget' : 'Save budget'}</button></div></form></div>}
  </>
}

function InsightsView({ tasks, habits, goals, transactions, budgets, weekStartsOn }: { tasks: Task[]; habits: Habit[]; goals: Goal[]; transactions: MoneyTransaction[]; budgets: Budget[]; weekStartsOn: 0 | 1 }) {
  const days = weekDays(today(), weekStartsOn)
  const completedByDay = days.map(date => tasks.filter(task => task.completed_at && dateKey(new Date(task.completed_at)) === date).length)
  const maxCompleted = Math.max(1, ...completedByDay)
  const weekTasks = completedByDay.reduce((sum, count) => sum + count, 0)
  const habitEntries = habits.flatMap(habit => habit.check_ins.filter(entry => entry.completed_on >= days[0] && entry.completed_on <= days[6])).length
  const habitTarget = habits.reduce((sum, habit) => sum + habit.target_per_week, 0)
  const habitScore = habitTarget ? Math.min(100, Math.round(habitEntries / habitTarget * 100)) : 0
  const activeGoals = goals.filter(goal => goal.status === 'active')
  const goalProgress = activeGoals.length ? Math.round(activeGoals.reduce((sum, goal) => sum + (goal.milestones.length ? goal.milestones.filter(item => item.completed).length / goal.milestones.length * 100 : 0), 0) / activeGoals.length) : 0
  const month = today().slice(0, 7)
  const monthExpenses = transactions.filter(item => item.type === 'expense' && item.transaction_date.slice(0, 7) === month).reduce((sum, item) => sum + Number(item.amount), 0)
  const monthBudget = budgets.filter(item => item.period.slice(0, 7) === month).reduce((sum, item) => sum + Number(item.amount), 0)
  return <>
    <section className="insights-heading"><div><div className="eyebrow">A LOOK BACK, WITHOUT THE SCORECARD</div><h1>Notice what’s <span>moving forward.</span></h1><p>Only your recorded activity, gathered in one quiet place.</p></div></section>
    <section className="insight-cards"><article><span>COMPLETED THIS WEEK</span><strong>{weekTasks}</strong><small>{weekTasks === 1 ? 'task finished' : 'tasks finished'}</small></article><article><span>HABIT RHYTHM</span><strong>{habitScore}%</strong><small>{habitEntries} of {habitTarget} weekly check-ins</small></article><article><span>ACTIVE GOALS</span><strong>{activeGoals.length}</strong><small>{activeGoals.length ? `${goalProgress}% average milestone progress` : 'No active goals yet'}</small></article><article><span>SPENDING THIS MONTH</span><strong>{idr(monthExpenses)}</strong><small>{monthBudget ? `${Math.round(monthExpenses / monthBudget * 100)}% of budgets` : 'No monthly budgets set'}</small></article></section>
    <section className="insight-panels"><article className="finance-panel"><div className="finance-panel-heading"><div><span className="eyebrow">TASKS FINISHED</span><h2>This week</h2></div><span className="insight-period">{fmt(days[0])} – {fmt(days[6])}</span></div><div className="weekly-bars">{days.map((date, index) => <div className="weekly-bar" key={date}><span>{completedByDay[index]}</span><div><i style={{ height: `${Math.max(3, completedByDay[index] / maxCompleted * 100)}%` }}/></div><small>{fromDateKey(date).toLocaleDateString(getLocale(), { weekday: 'narrow' })}</small></div>)}</div></article><article className="finance-panel"><div className="finance-panel-heading"><div><span className="eyebrow">BUDGET PICTURE</span><h2>This month</h2></div><span className="insight-period">{new Date(`${month}-01T12:00:00`).toLocaleDateString(getLocale(), { month: 'short', year: 'numeric' })}</span></div>{budgets.filter(item => item.period.slice(0, 7) === month).length ? <div className="insight-budget-list">{budgets.filter(item => item.period.slice(0, 7) === month).map(budget => { const spent = transactions.filter(item => item.type === 'expense' && item.category === budget.category && item.transaction_date.slice(0, 7) === month).reduce((sum, item) => sum + Number(item.amount), 0); const progress = Math.min(100, Math.round(spent / Number(budget.amount) * 100)); return <div className="budget-row" key={budget.id}><div className="budget-row-head"><span>{budget.category}</span><strong>{idr(spent)} <small> / {idr(budget.amount)}</small></strong></div><div className="spend-track"><i className={progress >= 100 ? 'over' : ''} style={{ width: `${progress}%` }}/></div></div> })}</div> : <div className="finance-empty">Set a monthly budget to see how it’s tracking.</div>}</article></section>
    <div className="bottom-note"><span>✦</span> A pattern is information, not a verdict.</div>
  </>
}

function OverviewView({ tasks, habits, goals, transactions, currency, greeting, dateLabel, loading, dataError, onRetry, onCreate, onToggle, onEdit, onDelete, onNavigate }: { tasks: Task[]; habits: Habit[]; goals: Goal[]; transactions: MoneyTransaction[]; currency: Preferences['currency']; greeting: string; dateLabel: string; loading: boolean; dataError: boolean; onRetry: () => void; onCreate: () => void; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onNavigate: (view: 'today' | 'planner' | 'habits' | 'notes' | 'goals' | 'finance' | 'insights' | 'settings' | 'all') => void }) {
  const dueToday = tasks.filter(task => !task.completed && isInTodayFocus(task))
  const completedToday = tasks.filter(task => task.completed_at && dateKey(new Date(task.completed_at)) === today()).length
  const habitDoneToday = habits.filter(habit => habit.check_ins.some(entry => entry.completed_on === today())).length
  const activeGoals = goals.filter(goal => goal.status === 'active')
  const month = today().slice(0, 7)
  const monthlySpending = transactions.filter(transaction => transaction.type === 'expense' && transaction.transaction_date.slice(0, 7) === month).reduce((sum, transaction) => sum + Number(transaction.amount), 0)
  const soonGoals = activeGoals.filter(goal => goal.deadline).sort((a, b) => (a.deadline || '').localeCompare(b.deadline || '')).slice(0, 3)
  return <>
    <section className="overview-welcome"><div><div className="eyebrow">{dateLabel}</div><h1>{greeting}, <span>{tr('let’s make today count.')}</span></h1><p>{tr('A little clarity goes a long way.')}</p></div><div className="overview-actions"><button className="secondary-button" onClick={() => onNavigate('planner')}>{tr('Open planner')}</button><button className="primary-button" onClick={onCreate}><span>＋</span> {tr('New task')}</button></div></section>
    <section className="overview-stats"><button onClick={() => onNavigate('today')}><span>{tr('TODAY’S OPEN TASKS')}</span><strong>{loading || dataError ? '—' : dueToday.length}</strong><small>{loading || dataError ? ' ' : `${completedToday} ${tr('completed today')}`}</small></button><button onClick={() => onNavigate('habits')}><span>{tr('HABITS CHECKED IN')}</span><strong>{loading || dataError ? '—' : <>{habitDoneToday}<i> / {habits.length}</i></>}</strong><small>{tr('Keep your own rhythm')}</small></button><button onClick={() => onNavigate('goals')}><span>{tr('ACTIVE GOALS')}</span><strong>{loading || dataError ? '—' : activeGoals.length}</strong><small>{tr('Growing at your pace')}</small></button><button onClick={() => onNavigate('finance')}><span>{tr('SPENT THIS MONTH')}</span><strong>{loading || dataError ? '—' : idr(monthlySpending, currency)}</strong><small>{tr('From your recorded expenses')}</small></button></section>
    <section className="overview-columns"><article className="overview-panel"><div className="overview-panel-heading"><div><span className="eyebrow">{tr('YOUR NEXT FEW STEPS')}</span><h2>{tr('Today’s agenda')}</h2></div><button className="text-button" onClick={() => onNavigate('today')}>{tr('See all →')}</button></div>{loading ? <div className="empty-state"><div className="loader"/><span>{tr('Loading your overview…')}</span></div> : dataError ? <div className="overview-empty"><strong>{tr('Today’s details couldn’t be loaded.')}</strong><button className="text-button" onClick={onRetry}>{tr('Try again')}</button></div> : dueToday.length ? <div className="overview-task-list">{dueToday.slice(0, 5).map(task => <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete}/>)}</div> : <div className="overview-empty"><span>✳</span><strong>{tr('Nothing pressing today.')}</strong><small>{tr('Leave a little room for yourself.')}</small></div>}</article><article className="overview-panel"><div className="overview-panel-heading"><div><span className="eyebrow">{tr('A LONGER VIEW')}</span><h2>{tr('On the horizon')}</h2></div><button className="text-button" onClick={() => onNavigate('goals')}>{tr('Goals')} →</button></div>{loading ? <div className="overview-empty"><span className="loader"/></div> : dataError ? <div className="overview-empty"><strong>{tr('Your goals couldn’t be loaded.')}</strong><button className="text-button" onClick={onRetry}>{tr('Try again')}</button></div> : soonGoals.length ? <div className="horizon-list">{soonGoals.map(goal => { const progress = goal.milestones.length ? Math.round(goal.milestones.filter(item => item.completed).length / goal.milestones.length * 100) : 0; return <button className="horizon-item" key={goal.id} onClick={() => onNavigate('goals')}><div><strong>{goal.title}</strong><span>{goal.deadline ? `${tr('Target')} ${fmt(goal.deadline)}` : tr('No target date')}</span></div><div className="horizon-progress"><i><b style={{ width: `${progress}%` }}/></i><small>{progress}%</small></div></button> })}</div> : <div className="overview-empty"><span>↗</span><strong>{tr('Give something a direction.')}</strong><button className="text-button" onClick={() => onNavigate('goals')}>{tr('Explore goals')}</button></div>}</article></section>
    <div className="bottom-note"><span>✦</span> You don’t have to do it all today.</div>
  </>
}

const pushStrings: Record<InterfaceLanguage, Record<string, string>> = {
  en: { description: 'Get task reminders even while LUMA is closed. Sound follows your device notification settings.', enable: 'Enable push reminders', disable: 'Turn off push reminders', test: 'Send test notification', unsupported: 'This browser does not support background push notifications.', installFirst: 'On iPhone or iPad, add LUMA to your Home Screen and open it there before enabling notifications.', denied: 'Notifications are blocked. Allow them in your browser or device settings, then try again.', connected: 'Push reminders are enabled for this device.', sent: 'Test notification sent. Check this device’s notification sound and volume settings.' },
  id: { description: 'Terima pengingat tugas meskipun LUMA tertutup. Bunyi mengikuti pengaturan notifikasi perangkatmu.', enable: 'Aktifkan pengingat push', disable: 'Matikan pengingat push', test: 'Kirim notifikasi percobaan', unsupported: 'Browser ini tidak mendukung notifikasi push di latar belakang.', installFirst: 'Di iPhone atau iPad, tambahkan LUMA ke Layar Utama dan buka dari sana sebelum mengaktifkan notifikasi.', denied: 'Notifikasi diblokir. Izinkan melalui pengaturan browser atau perangkat, lalu coba lagi.', connected: 'Pengingat push aktif di perangkat ini.', sent: 'Notifikasi percobaan dikirim. Periksa suara dan volume notifikasi perangkat ini.' },
  es: { description: 'Recibe recordatorios aunque LUMA esté cerrada. El sonido depende de los ajustes del dispositivo.', enable: 'Activar recordatorios push', disable: 'Desactivar recordatorios push', test: 'Enviar notificación de prueba', unsupported: 'Este navegador no admite notificaciones push en segundo plano.', installFirst: 'En iPhone o iPad, añade LUMA a la pantalla de inicio y ábrela desde allí antes de activar las notificaciones.', denied: 'Las notificaciones están bloqueadas. Permítelas en los ajustes del navegador o del dispositivo.', connected: 'Los recordatorios push están activos en este dispositivo.', sent: 'Notificación de prueba enviada. Revisa el sonido y el volumen de este dispositivo.' },
  zh: { description: '即使 LUMA 已关闭，也能收到任务提醒。声音由设备通知设置控制。', enable: '开启推送提醒', disable: '关闭推送提醒', test: '发送测试通知', unsupported: '此浏览器不支持后台推送通知。', installFirst: '在 iPhone 或 iPad 上，请先将 LUMA 添加到主屏幕并从图标打开，再启用通知。', denied: '通知权限已被阻止。请在浏览器或设备设置中允许通知后重试。', connected: '此设备已启用推送提醒。', sent: '测试通知已发送。请检查此设备的通知声音和音量设置。' },
}
const pushTr = (key: string) => pushStrings[readPreferences().language][key] ?? key

function PushReminderSettings({ enabled, busy, message, error, onEnable, onDisable, onTest }: { enabled: boolean; busy: boolean; message: string; error: string; onEnable: () => void; onDisable: () => void; onTest: () => void }) {
  const supported = typeof Notification !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
  const denied = supported && Notification.permission === 'denied'
  const iosNeedsInstall = /iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches && !('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))

  return <>
    <div className="settings-card-heading"><span className="settings-symbol">◷</span><div><strong>{tr('Task reminders')}</strong><small>{pushTr('description')}</small></div></div>
    {!supported ? <p className="settings-hint">{pushTr('unsupported')}</p> : <>
      {iosNeedsInstall && <p className="settings-hint">{pushTr('installFirst')}</p>}
      <div className="push-actions"><button className="secondary-button" disabled={busy || ((denied || iosNeedsInstall) && !enabled)} onClick={enabled ? onDisable : onEnable}>{busy ? tr('Please wait…') : pushTr(enabled ? 'disable' : 'enable')}</button>{enabled && <button className="text-button push-test-button" disabled={busy} onClick={onTest}>{pushTr('test')}</button>}</div>
      {denied && <p className="settings-hint">{pushTr('denied')}</p>}
    </>}
    {message && <p className="push-feedback" role="status">{message}</p>}
    {error && <p className="push-feedback push-error" role="alert">{error}</p>}
  </>
}

function ChimeSettings({ preferences, onChange }: { preferences: Preferences; onChange: (next: Preferences) => void }) {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  async function enableSound() {
    setError('')
    try {
      await unlockLumaChime()
      await playLumaChime(preferences.chimeVolume, preferences.chimeTone)
      onChange({ ...preferences, chimeEnabled: true })
      setFeedback(chimeText('soundReady', preferences.language))
    } catch {
      setError(chimeText('soundBlocked', preferences.language))
    }
  }
  async function previewSound() {
    setError('')
    try {
      await unlockLumaChime()
      await playLumaChime(preferences.chimeVolume, preferences.chimeTone)
      setFeedback(chimeText('soundReady', preferences.language))
    } catch {
      setError(chimeText('soundBlocked', preferences.language))
    }
  }
  async function toggleBrowserNotifications() {
    setError('')
    if (preferences.browserAlarmNotifications) {
      onChange({ ...preferences, browserAlarmNotifications: false })
      return
    }
    if (typeof Notification === 'undefined') {
      setError(chimeText('permission', preferences.language))
      return
    }
    let permission: NotificationPermission
    try {
      permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    } catch {
      setError(chimeText('permission', preferences.language))
      return
    }
    if (permission !== 'granted') {
      setError(chimeText('permission', preferences.language))
      return
    }
    onChange({ ...preferences, browserAlarmNotifications: true })
  }
  return <div className="chime-settings">
    <div className="settings-card-heading"><span className="settings-symbol">&#9834;</span><div><strong>{chimeText('title', preferences.language)}</strong><small>{chimeText('description', preferences.language)}</small></div></div>
    <div className="push-actions"><button className="secondary-button" onClick={() => preferences.chimeEnabled ? onChange({ ...preferences, chimeEnabled: false }) : void enableSound()}>{chimeText(preferences.chimeEnabled ? 'disable' : 'enable', preferences.language)}</button>{preferences.chimeEnabled && <button className="text-button push-test-button" onClick={() => void previewSound()}>{chimeText('preview', preferences.language)}</button>}</div>
    {preferences.chimeEnabled && <div className="chime-controls">
      <label className="settings-field">{chimeText('volume', preferences.language)} &#183; {preferences.chimeVolume}%<input type="range" min="0" max="100" step="5" value={preferences.chimeVolume} onChange={event => onChange({ ...preferences, chimeVolume: Number(event.target.value) })}/></label>
      <label className="settings-field">{chimeText('tone', preferences.language)}<select value={preferences.chimeTone} onChange={event => onChange({ ...preferences, chimeTone: event.target.value as ChimeTone })}><option value="signature">{chimeText('signature', preferences.language)}</option><option value="soft">{chimeText('soft', preferences.language)}</option><option value="bright">{chimeText('bright', preferences.language)}</option></select></label>
    </div>}
    <button className="chime-browser-toggle" aria-pressed={preferences.browserAlarmNotifications} onClick={() => void toggleBrowserNotifications()}>{preferences.browserAlarmNotifications && <span aria-hidden="true">&#10003; </span>}{chimeText('browser', preferences.language)}</button>
    <p className="settings-hint">{chimeText('browserHint', preferences.language)}</p>
    {feedback && <p className="push-feedback" role="status">{feedback}</p>}{error && <p className="push-error" role="alert">{error}</p>}
  </div>
}

function SettingsView({ preferences, onChange, data, canInstall, appInstalled, onInstall, pushEnabled, pushBusy, pushMessage, pushError, onEnablePush, onDisablePush, onTestPush, onDeleteAccount }: { preferences: Preferences; onChange: (next: Preferences) => void; data: { tasks: Task[]; habits: Habit[]; notes: Note[]; goals: Goal[]; transactions: MoneyTransaction[]; budgets: Budget[] }; canInstall: boolean; appInstalled: boolean; onInstall: () => void; pushEnabled: boolean; pushBusy: boolean; pushMessage: string; pushError: string; onEnablePush: () => void; onDisablePush: () => void; onTestPush: () => void; onDeleteAccount: (password: string) => Promise<string | null> }) {
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)
  function exportData() {
    const file = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url; link.download = `luma-export-${today()}.json`; link.click()
    URL.revokeObjectURL(url)
  }
  async function submitAccountDeletion(event: FormEvent) {
    event.preventDefault()
    setDeletingAccount(true)
    setDeleteError('')
    const error = await onDeleteAccount(deletePassword)
    if (error) {
      setDeleteError(error)
      setDeletingAccount(false)
      return
    }
    setDeleteAccountOpen(false)
  }
  return <>
    <section className="settings-heading"><div><div className="eyebrow">{tr('MAKE THIS SPACE YOURS')}</div><h1>{tr('Settle into your own rhythm.')}</h1><p>{tr('Preferences are saved in this browser.')}</p></div></section>
    <section className="settings-layout"><article className="settings-card"><InstallAppCard canInstall={canInstall} appInstalled={appInstalled} onInstall={onInstall}/></article><article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">◉</span><div><strong>{tr('Your workspace')}</strong><small>{tr('A name for this personal space.')}</small></div></div><label className="settings-field">{tr('Display name')}<input maxLength={60} value={preferences.displayName} onChange={event => onChange({ ...preferences, displayName: event.target.value })}/></label></article>
      <article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">◐</span><div><strong>{tr('Appearance')}</strong><small>{tr('Choose a fixed theme or switch automatically at night.')}</small></div></div><label className="settings-field">{tr('Theme')}<select value={preferences.theme} onChange={event => onChange({ ...preferences, theme: event.target.value as Preferences['theme'] })}><option value="dark">{tr('Dark')}</option><option value="light">{tr('Light')}</option><option value="auto">{tr('Auto · dark from 6 PM to 6 AM')}</option></select></label></article>
      <article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">▦</span><div><strong>{tr('Calendar rhythm')}</strong><small>{tr('Choose which day begins your week.')}</small></div></div><label className="settings-field">{tr('Week starts on')}<select value={preferences.weekStartsOn} onChange={event => onChange({ ...preferences, weekStartsOn: Number(event.target.value) as Preferences['weekStartsOn'] })}><option value={1}>{tr('Monday')}</option><option value={0}>{tr('Sunday')}</option></select></label></article>
      <article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">文</span><div><strong>{tr('Language')}</strong><small>{tr('Choose the language used across LUMA.')}</small></div></div><label className="settings-field">{tr('Interface language')}<select value={preferences.language} onChange={event => { const language = event.target.value as InterfaceLanguage; onChange({ ...preferences, language, locale: languageLocales[language] }) }}><option value="en">English</option><option value="id">Bahasa Indonesia</option><option value="es">Español</option><option value="zh">简体中文</option></select></label></article>
      <article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">◎</span><div><strong>{tr('Regional format')}</strong><small>{tr('Set how dates and times are displayed.')}</small></div></div><label className="settings-field">{tr('Format')}<select value={preferences.locale} onChange={event => onChange({ ...preferences, locale: event.target.value as Preferences['locale'] })}><option value="id-ID">Indonesia (DD/MM/YYYY)</option><option value="en-US">United States (MM/DD/YYYY)</option><option value="es-ES">Spain (DD/MM/YYYY)</option><option value="zh-CN">China (YYYY/MM/DD)</option></select></label></article>
      <article className="settings-card"><ChimeSettings preferences={preferences} onChange={onChange}/></article><article className="settings-card"><PushReminderSettings enabled={pushEnabled} busy={pushBusy} message={pushMessage} error={pushError} onEnable={onEnablePush} onDisable={onDisablePush} onTest={onTestPush}/></article>
      <article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">Rp</span><div><strong>{tr('Currency display')}</strong><small>{tr('Set how finance amounts are shown.')}</small></div></div><label className="settings-field">{tr('Currency')}<select value={preferences.currency} onChange={event => onChange({ ...preferences, currency: event.target.value as Preferences['currency'] })}><option value="IDR">{tr('Indonesian Rupiah (IDR)')}</option><option value="USD">{tr('US Dollar (USD)')}</option></select></label><p className="settings-hint">{tr('Changing this label does not convert stored amounts.')}</p></article>
      <article className="settings-card export-card"><div className="settings-card-heading"><span className="settings-symbol">↓</span><div><strong>{tr('Your data, in your hands')}</strong><small>{tr('Download the records currently in your LUMA database.')}</small></div></div><button className="secondary-button" onClick={exportData}>{tr('Export data as JSON')}</button></article>
      <article className="settings-card"><div className="settings-card-heading"><span className="settings-symbol">!</span><div><strong>{tr('Account and data')}</strong><small>{tr('Permanently delete your account and workspace data. This cannot be undone.')}</small></div></div><button className="danger-button" onClick={() => { setDeleteError(''); setDeletePassword(''); setDeleteAccountOpen(true) }}>{tr('Delete account')}</button></article>
    </section>
    <div className="settings-shortcuts"><span>{tr('QUICK KEYS')}</span><div><kbd>Ctrl / ⌘ K</kbd> {tr('Search everything')}</div><div><kbd>Esc</kbd> {tr('Close a dialog')}</div></div>
    {deleteAccountOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !deletingAccount) setDeleteAccountOpen(false) }}><form className="task-modal" onSubmit={submitAccountDeletion}><div className="modal-top"><div><span className="eyebrow">{tr('Account and data')}</span><h2>{tr('Confirm account deletion')}</h2></div><button type="button" className="close-button" disabled={deletingAccount} onClick={() => setDeleteAccountOpen(false)} aria-label={tr('Cancel')}>×</button></div><p>{tr('Enter your current password to permanently delete your account.')}</p><label className="field-label">{tr('Current password')}<input type="password" autoComplete="current-password" required value={deletePassword} onChange={event => setDeletePassword(event.target.value)} placeholder={tr('Your current password')}/></label>{deleteError && <p className="auth-error" role="alert">{deleteError}</p>}<div className="modal-footer"><button type="button" className="secondary-button" disabled={deletingAccount} onClick={() => setDeleteAccountOpen(false)}>{tr('Cancel')}</button><button className="danger-button" disabled={deletingAccount}>{deletingAccount ? tr('Deleting account…') : tr('Delete my account')}</button></div></form></div>}
    <div className="bottom-note"><span>✦</span> These choices stay on this device.</div>
  </>
}

function DataUnavailable({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="empty-state data-unavailable" role="status"><span aria-hidden="true">!</span><strong>{message}</strong>{onRetry ? <button className="text-button" onClick={onRetry}>Try again</button> : <small>Use Retry above to try again.</small>}</div>
}

function LumaMark() {
  return <img src="/luma-symbol.svg" alt="" aria-hidden="true" decoding="async" />
}

export default App
