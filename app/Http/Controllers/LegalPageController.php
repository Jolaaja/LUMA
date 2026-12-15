<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;

class LegalPageController extends Controller
{
    public function __invoke(Request $request, string $page): View
    {
        abort_unless(in_array($page, ['privacy', 'terms'], true), 404);

        $language = in_array($request->query('lang'), ['en', 'id'], true)
            ? $request->query('lang')
            : (str_starts_with($request->getPreferredLanguage(['id', 'en']) ?? 'en', 'id') ? 'id' : 'en');

        $content = $this->content($page, $language);

        return view('legal', [
            'page' => $page,
            'language' => $language,
            'content' => $content,
            'lastUpdated' => 'December 15, 2026',
            'supportEmail' => config('app.support_email'),
        ]);
    }

    /**
     * @return array{title: string, intro: string, sections: list<array{title: string, paragraphs: list<string>}>}
     */
    private function content(string $page, string $language): array
    {
        $documents = [
            'en' => [
                'privacy' => [
                    'title' => 'Privacy notice',
                    'intro' => 'This notice explains what LUMA stores and how that information is used to provide your personal workspace.',
                    'sections' => [
                        ['title' => 'Information in your account', 'paragraphs' => ['LUMA stores your account name and email address, along with the tasks, schedules, habits, notes, goals, milestones, transactions, and budgets you choose to enter.', 'Notes and finance entries may contain sensitive personal information. Add only information you are comfortable storing in this workspace.']],
                        ['title' => 'How information is used', 'paragraphs' => ['Your information is used to provide your workspace, keep your data synchronized with your account, protect account access, and deliver features you request such as task reminders.', 'LUMA does not connect to bank accounts or payment services. Finance entries are entered by you.']],
                        ['title' => 'Email and device notifications', 'paragraphs' => ['Account verification and password reset messages are sent through the email service configured for this LUMA deployment.', 'If you enable push reminders, LUMA stores the browser push subscription for that device and sends reminder payloads through the browser or operating system push service. You can turn reminders off in Settings or your browser.']],
                        ['title' => 'Storage and access', 'paragraphs' => ['Workspace records are stored in the database configured by the operator of this LUMA deployment. The application restricts workspace records to the signed-in account. The hosting provider may process data as needed to operate the service.', 'LUMA does not sell your workspace content. The operator may access records when needed to maintain, secure, or support this deployment.']],
                        ['title' => 'Your choices and data requests', 'paragraphs' => ['Settings lets you export the records currently stored in your workspace as JSON, manage device reminders, and permanently delete your account after confirming your password. Deletion removes the account and its workspace records from the live application database. Backup copies may remain until they are removed under the hosting provider’s retention process.']],
                        ['title' => 'Contact and updates', 'paragraphs' => ['For a privacy question or data request, contact the operator who provided access to this LUMA deployment. This notice may be updated when the service or its data practices change.']],
                    ],
                ],
                'terms' => [
                    'title' => 'Terms of use',
                    'intro' => 'These terms describe the basic rules for using LUMA — Personal Life OS.',
                    'sections' => [
                        ['title' => 'Your account', 'paragraphs' => ['Use an email address you control, keep your sign-in details private, and tell the service operator if you believe someone has accessed your account without permission.', 'You are responsible for the information entered into your workspace and for keeping any exported copies secure.']],
                        ['title' => 'Your content', 'paragraphs' => ['You retain responsibility for the tasks, notes, goals, and finance records you add. You allow the LUMA operator and hosting provider to store and process that content only as needed to operate and maintain this service.', 'Do not use LUMA to store unlawful material, interfere with the service, or attempt to access another person’s workspace.']],
                        ['title' => 'Personal organization, not financial advice', 'paragraphs' => ['LUMA is a personal organization tool. Finance features record information you enter and do not provide financial, tax, or investment advice. Check important records independently.']],
                        ['title' => 'Reminders and availability', 'paragraphs' => ['Notifications depend on your device, browser permissions, network connection, and the service configuration. Delivery cannot be guaranteed. Keep your own backup for time-critical commitments.', 'The operator may update, suspend, or discontinue parts of this deployment to maintain security or service quality.']],
                        ['title' => 'Privacy and changes', 'paragraphs' => ['Use of personal information is described in the Privacy notice. Continued use after an updated version is published means you are using the then-current service under those terms.', 'For questions about these terms, contact the operator who provided access to this LUMA deployment.']],
                    ],
                ],
            ],
            'id' => [
                'privacy' => [
                    'title' => 'Pemberitahuan privasi',
                    'intro' => 'Pemberitahuan ini menjelaskan data yang disimpan LUMA dan cara penggunaannya untuk menyediakan ruang kerja pribadi Anda.',
                    'sections' => [
                        ['title' => 'Informasi akun', 'paragraphs' => ['LUMA menyimpan nama dan alamat email akun Anda, beserta tugas, jadwal, kebiasaan, catatan, tujuan, pencapaian, transaksi, dan anggaran yang Anda masukkan.', 'Catatan dan data keuangan dapat memuat informasi pribadi yang sensitif. Masukkan hanya informasi yang nyaman Anda simpan di ruang kerja ini.']],
                        ['title' => 'Penggunaan informasi', 'paragraphs' => ['Informasi digunakan untuk menyediakan ruang kerja, menyinkronkan data dengan akun Anda, menjaga keamanan akses, serta menjalankan fitur yang Anda minta seperti pengingat tugas.', 'LUMA tidak terhubung ke rekening bank atau layanan pembayaran. Data keuangan dimasukkan secara manual oleh Anda.']],
                        ['title' => 'Email dan notifikasi perangkat', 'paragraphs' => ['Email verifikasi akun dan reset kata sandi dikirim melalui layanan email yang dikonfigurasi untuk instalasi LUMA ini.', 'Jika Anda mengaktifkan pengingat push, LUMA menyimpan langganan notifikasi browser untuk perangkat tersebut dan mengirimkan pengingat melalui layanan push browser atau sistem operasi. Anda dapat mematikan pengingat lewat Pengaturan atau browser.']],
                        ['title' => 'Penyimpanan dan akses', 'paragraphs' => ['Data ruang kerja disimpan di database yang dikonfigurasi oleh pengelola instalasi LUMA ini. Aplikasi membatasi akses data ruang kerja untuk akun yang sedang masuk. Penyedia hosting dapat memproses data seperlunya untuk menjalankan layanan.', 'LUMA tidak menjual isi ruang kerja Anda. Pengelola dapat mengakses data saat diperlukan untuk memelihara, mengamankan, atau mendukung instalasi ini.']],
                        ['title' => 'Pilihan dan permintaan data', 'paragraphs' => ['Pengaturan memungkinkan Anda mengekspor data ruang kerja dalam format JSON, mengelola pengingat perangkat, dan menghapus akun secara permanen setelah mengonfirmasi kata sandi. Penghapusan menghapus akun beserta data ruang kerjanya dari database aplikasi aktif. Salinan cadangan dapat tersimpan sampai dihapus sesuai kebijakan retensi penyedia hosting.']],
                        ['title' => 'Kontak dan perubahan', 'paragraphs' => ['Untuk pertanyaan privasi atau permintaan data, hubungi pengelola yang memberi Anda akses ke instalasi LUMA ini. Pemberitahuan ini dapat diperbarui jika layanan atau praktik datanya berubah.']],
                    ],
                ],
                'terms' => [
                    'title' => 'Ketentuan penggunaan',
                    'intro' => 'Ketentuan ini menjelaskan aturan dasar penggunaan LUMA — Personal Life OS.',
                    'sections' => [
                        ['title' => 'Akun Anda', 'paragraphs' => ['Gunakan alamat email yang Anda kendalikan, jaga kerahasiaan data masuk, dan beri tahu pengelola layanan jika Anda menduga akun diakses tanpa izin.', 'Anda bertanggung jawab atas informasi yang dimasukkan ke ruang kerja dan keamanan salinan data yang diekspor.']],
                        ['title' => 'Konten Anda', 'paragraphs' => ['Anda tetap bertanggung jawab atas tugas, catatan, tujuan, dan data keuangan yang dimasukkan. Anda mengizinkan pengelola dan penyedia hosting LUMA menyimpan serta memproses konten tersebut hanya untuk menjalankan dan memelihara layanan.', 'Jangan gunakan LUMA untuk menyimpan konten yang melanggar hukum, mengganggu layanan, atau mencoba mengakses ruang kerja orang lain.']],
                        ['title' => 'Alat pencatatan pribadi, bukan nasihat keuangan', 'paragraphs' => ['LUMA adalah alat pengelolaan pribadi. Fitur keuangan mencatat informasi yang Anda masukkan dan bukan merupakan nasihat keuangan, pajak, atau investasi. Periksa kembali catatan penting secara mandiri.']],
                        ['title' => 'Pengingat dan ketersediaan', 'paragraphs' => ['Notifikasi bergantung pada perangkat, izin browser, koneksi jaringan, dan konfigurasi layanan. Pengiriman tidak dapat dijamin. Simpan pengingat sendiri untuk komitmen yang sangat penting.', 'Pengelola dapat memperbarui, menghentikan sementara, atau menghentikan bagian layanan ini demi keamanan atau kualitas layanan.']],
                        ['title' => 'Privasi dan perubahan', 'paragraphs' => ['Penggunaan informasi pribadi dijelaskan dalam Pemberitahuan privasi. Penggunaan setelah ketentuan baru diterbitkan berarti Anda menggunakan layanan berdasarkan ketentuan yang berlaku saat itu.', 'Untuk pertanyaan tentang ketentuan ini, hubungi pengelola yang memberi Anda akses ke instalasi LUMA.']],
                    ],
                ],
            ],
        ];

        return $documents[$language][$page];
    }
}
