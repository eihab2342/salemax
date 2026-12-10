<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'en' ? 'ltr' : 'rtl' }}">
<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ __('دخول إدارة Salemax') }}</title>
    @include('admin.i18n')
    <script src="{{ asset('admin-theme.js') }}?v={{ filemtime(public_path('admin-theme.js')) }}"></script>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @livewireStyles
    <link rel="stylesheet" href="{{ asset('admin-wireui.css') }}?v={{ filemtime(public_path('admin-wireui.css')) }}">
    <link rel="stylesheet" href="{{ asset('admin-extras.css') }}?v={{ filemtime(public_path('admin-extras.css')) }}">
    <wireui:scripts />
</head>
<body class="cms-login">
<aside class="login-story"><a class="login-brand" href="{{ url('/admin/login') }}">salemax<span>↗</span></a><div><span class="login-kicker">{{ __('مساحة للأفكار الكبيرة') }}</span><h1>{{ __('وراء كل موقع مميز،') }}<br>{{ __('تفاصيل تستحق الاهتمام.') }}</h1><p>{{ __('أدر محتواك، احكِ قصة منصتك، واصنع تجربة تستحق أن يراها عملاؤك.') }}</p><div class="login-visual" aria-hidden="true"><div class="visual-toolbar"><i></i><i></i><i></i></div><div class="visual-lines"><span></span><span></span></div><div class="visual-cards"><span><x-icon name="document-text" class="h-7 w-7" /></span><span><x-icon name="photo" class="h-7 w-7" /></span><span><x-icon name="sparkles" class="h-7 w-7" /></span></div><div class="visual-published"><x-icon name="check-circle" class="h-5 w-5" /> {{ __('كل تفصيلة، تحت سيطرتك') }}</div></div></div><small>SALEMАX · CONTENT STUDIO</small></aside>
<main class="login-panel"><div class="login-form-wrap"><span class="login-form-icon"><x-icon name="finger-print" class="h-7 w-7" /></span><span class="login-kicker">{{ __('أهلًا بعودتك') }}</span><h2>{{ __('مساحة عملك في انتظارك.') }}</h2><p class="login-description">{{ __('سجّل دخولك لإدارة محتوى موقع Salemax.') }}</p>
    @if ($errors->any())<div class="login-error" role="alert">{{ $errors->first() }}</div>@endif
    <form method="post" action="{{ url('/admin/login') }}" class="space-y-6">
        @csrf
        <x-input label="{{ __('البريد الإلكتروني') }}" name="email" type="email" icon="envelope" autocomplete="username" :value="old('email')" required autofocus dir="ltr" placeholder="name@company.com" />
        <x-password label="{{ __('كلمة المرور') }}" name="password" autocomplete="current-password" required dir="ltr" placeholder="{{ __('أدخل كلمة المرور') }}" />
        <x-button primary type="submit" class="w-full" right-icon="arrow-left" label="{{ __('الدخول إلى مساحة العمل') }}" />
    </form><div class="login-security"><x-icon name="lock-closed" class="h-4 w-4" /> {{ __('دخول آمن لفريق إدارة الموقع') }}</div>
</div><small class="login-footer">{{ __('Salemax · استوديو إدارة المحتوى') }}</small></main>
@livewireScripts
<button type="button" class="language-toggle" lang="{{ app()->getLocale() === 'en' ? 'ar' : 'en' }}">{{ app()->getLocale() === 'en' ? 'العربية' : 'English' }}</button>
<button type="button" class="theme-toggle" aria-label="{{ __('تغيير مظهر لوحة الإدارة') }}"></button>
</body>
</html>
