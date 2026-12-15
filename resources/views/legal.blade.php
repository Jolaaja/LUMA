<!doctype html>
<html lang="{{ $language }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#0c0c0d">
    <title>{{ $content['title'] }} · LUMA</title>
    <style>
        :root{color-scheme:dark;--bg:#0c0c0d;--panel:#121214;--line:#29292d;--text:#f1f0ed;--muted:#aaa79f;--accent:#d5c9b2}
        *{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.7 Inter,"Segoe UI",sans-serif}
        a{color:var(--accent);text-underline-offset:4px}a:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
        .shell{width:min(880px,calc(100% - 36px));margin:0 auto;padding:28px 0 64px}
        .topbar{display:flex;align-items:center;justify-content:space-between;padding:12px 0 24px;border-bottom:1px solid var(--line)}
        .brand{display:flex;align-items:center;gap:12px;color:var(--text);text-decoration:none;letter-spacing:.22em;font-size:13px;font-weight:650}
        .brand-lockup{display:grid;gap:4px}.brand-lockup strong{font-size:13px;letter-spacing:.34em}.brand-lockup small{color:#858078;font-size:7px;font-weight:500;letter-spacing:.24em}
        .mark{display:grid;width:38px;height:38px;place-items:center;border:1px solid #3a3833;border-radius:12px;background:linear-gradient(145deg,#252421,#111110);box-shadow:inset 0 1px #ffffff12,0 3px 12px #0003}
        .mark img{display:block;width:25px;height:25px;object-fit:contain}
        .languages{display:flex;gap:12px;font-size:13px}.languages a[aria-current=page]{color:var(--text);text-decoration:none}
        main{padding:54px 0 28px}.eyebrow{color:var(--accent);font-size:11px;letter-spacing:.16em;text-transform:uppercase}
        h1{margin:12px 0;font-size:clamp(34px,7vw,54px);font-weight:500;line-height:1.12;letter-spacing:-.045em}
        .intro{max-width:680px;color:var(--muted);font-size:17px}.updated{margin-top:18px;color:#85827a;font-size:13px}
        .sections{display:grid;gap:12px;margin-top:38px}.section{padding:24px 26px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
        h2{margin:0 0 10px;font-size:17px;font-weight:570}p{margin:0;color:var(--muted)}p+p{margin-top:12px}
        footer{display:flex;justify-content:space-between;gap:18px;margin-top:30px;padding-top:22px;border-top:1px solid var(--line);color:#85827a;font-size:13px}
        @media(max-width:560px){.shell{width:min(100% - 28px,880px);padding-top:15px}.topbar{padding-bottom:18px}main{padding-top:38px}.section{padding:20px}.languages{gap:8px}footer{flex-direction:column}}
    </style>
</head>
<body>
<div class="shell">
    <header class="topbar">
        <a class="brand" href="/" aria-label="LUMA home"><span class="mark" aria-hidden="true"><img src="/luma-symbol.svg" alt=""></span><span class="brand-lockup"><strong>LUMA</strong><small>PERSONAL LIFE OS</small></span></a>
        <nav class="languages" aria-label="Language">
            <a href="?lang=en" @if($language === 'en') aria-current="page" @endif>English</a>
            <a href="?lang=id" @if($language === 'id') aria-current="page" @endif>Bahasa Indonesia</a>
        </nav>
    </header>
    <main>
        <div class="eyebrow">LUMA · PERSONAL LIFE OS</div>
        <h1>{{ $content['title'] }}</h1>
        <p class="intro">{{ $content['intro'] }}</p>
        <p class="updated">{{ $language === 'id' ? 'Terakhir diperbarui' : 'Last updated' }}: {{ $language === 'id' ? '15 Desember 2026' : $lastUpdated }}</p>
        <div class="sections">
            @foreach($content['sections'] as $section)
                <section class="section">
                    <h2>{{ $section['title'] }}</h2>
                    @foreach($section['paragraphs'] as $paragraph)
                        <p>{{ $paragraph }}</p>
                    @endforeach
                </section>
            @endforeach
        </div>
    </main>
    <footer>
        <span>© {{ now()->year }} LUMA</span>
        <span><a href="/privacy">{{ $language === 'id' ? 'Privasi' : 'Privacy' }}</a> · <a href="/terms">{{ $language === 'id' ? 'Ketentuan' : 'Terms' }}</a> · <a href="/">{{ $language === 'id' ? 'Kembali ke LUMA' : 'Back to LUMA' }}</a></span>
    </footer>
    @if($supportEmail)
        <p class="updated">{{ $language === 'id' ? 'Hubungi dukungan' : 'Contact support' }}: <a href="mailto:{{ $supportEmail }}">{{ $supportEmail }}</a></p>
    @endif
</div>
</body>
</html>
