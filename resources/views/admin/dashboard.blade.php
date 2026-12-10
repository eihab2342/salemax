<!doctype html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'en' ? 'ltr' : 'rtl' }}">
<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ __('استوديو Salemax | إدارة المحتوى') }}</title>
    @include('admin.i18n')
    <script src="{{ asset('admin-theme.js') }}?v={{ filemtime(public_path('admin-theme.js')) }}"></script>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @livewireStyles
    <link rel="stylesheet" href="{{ asset('admin.css') }}?v={{ filemtime(public_path('admin.css')) }}">
    <link rel="stylesheet" href="{{ asset('studio.css') }}?v={{ filemtime(public_path('studio.css')) }}">
    <link rel="stylesheet" href="{{ asset('studio-home.css') }}?v={{ filemtime(public_path('studio-home.css')) }}">
    <link rel="stylesheet" href="{{ asset('admin-wireui.css') }}?v={{ filemtime(public_path('admin-wireui.css')) }}">
    <wireui:scripts />
    <link rel="stylesheet" href="{{ asset('admin-confirm.css') }}?v={{ filemtime(public_path('admin-confirm.css')) }}">
    <script src="{{ asset('admin-confirm.js') }}?v={{ filemtime(public_path('admin-confirm.js')) }}" defer></script>
    <script src="{{ asset('appearance.js') }}?v={{ filemtime(public_path('appearance.js')) }}" defer></script>
    <script src="{{ asset('motion.js') }}?v={{ filemtime(public_path('motion.js')) }}" defer></script>
    <script src="{{ asset('navigation.js') }}?v={{ filemtime(public_path('navigation.js')) }}" defer></script>
    <script src="{{ asset('page-previews.js') }}?v={{ filemtime(public_path('page-previews.js')) }}" defer></script>
    <link rel="stylesheet" href="{{ asset('page-previews.css') }}?v={{ filemtime(public_path('page-previews.css')) }}">
    <link rel="stylesheet" href="{{ asset('navigation.css') }}?v={{ filemtime(public_path('navigation.css')) }}">
    <link rel="stylesheet" href="{{ asset('motion.css') }}?v={{ filemtime(public_path('motion.css')) }}">
    <link rel="stylesheet" href="{{ asset('appearance.css') }}?v={{ filemtime(public_path('appearance.css')) }}">
    <script src="{{ asset('image-fields.js') }}?v={{ filemtime(public_path('image-fields.js')) }}" defer></script>
    <script src="{{ asset('admin.js') }}?v={{ filemtime(public_path('admin.js')) }}" defer></script>
    <link rel="stylesheet" href="{{ asset('image-fields.css') }}?v={{ filemtime(public_path('image-fields.css')) }}">
    <script src="{{ asset('analytics.js') }}?v={{ filemtime(public_path('analytics.js')) }}" defer></script>
    <link rel="stylesheet" href="{{ asset('analytics.css') }}?v={{ filemtime(public_path('analytics.css')) }}">
    <link rel="stylesheet" href="{{ asset('admin-extras.css') }}?v={{ filemtime(public_path('admin-extras.css')) }}">
    <script src="{{ asset('admin-extras.js') }}?v={{ filemtime(public_path('admin-extras.js')) }}" defer></script>
    <script src="{{ asset('studio.js') }}?v={{ filemtime(public_path('studio.js')) }}" type="module"></script>
    <link rel="stylesheet" href="{{ asset('studio-visual.css') }}?v={{ filemtime(public_path('studio-visual.css')) }}">
    <link rel="stylesheet" href="{{ asset('admin-palette.css') }}?v={{ filemtime(public_path('admin-palette.css')) }}">
</head>
<body class="cms-shell" data-role="{{ auth()->user()->role }}" data-user-id="{{ auth()->id() }}" x-data="{ navigationOpen: false }" @keydown.escape.window="navigationOpen = false">
<button class="navigation-backdrop" x-show="navigationOpen" x-cloak @click="navigationOpen = false" aria-label="{{ __('إغلاق القائمة') }}"></button>
<aside class="sidebar" :class="{ 'mobile-open': navigationOpen }">
    <a class="brand" href="{{ route('admin.dashboard') }}"><img src="{{ asset('brand/salemax-logo.png') }}" alt="SaleMaX" style="width:185px;height:auto;background:white;padding:7px;border-radius:12px"></a>
    <div class="sidebar-label">{{ __('إدارة المحتوى') }}</div>
    <nav aria-label="{{ __('قائمة الإدارة') }}" @click="if ($event.target.closest('[data-screen]')) navigationOpen = false">
        @foreach(['overview' => ['squares-2x2', __('نظرة عامة')], 'pages' => ['document-duplicate', __('صفحات الموقع')], 'media' => ['photo', __('مكتبة الوسائط')], 'forms' => ['clipboard-document-list', __('نماذج التواصل')], 'submissions' => ['inbox-arrow-down', __('الطلبات الواردة')]] as $screen => [$icon, $label])
            <button type="button" data-screen="{{ $screen }}"><x-icon :name="$icon" class="h-5 w-5" /><span>{{ $label }}</span></button>
        @endforeach
        <div class="sidebar-label">{{ __('مساحة العمل') }}</div>
        <button type="button" data-screen="appearance"><x-icon name="swatch" class="h-5 w-5" /><span>{{ __('الثيم والألوان') }}</span></button>
        <button type="button" data-screen="motion"><x-icon name="sparkles" class="h-5 w-5" /><span>{{ __('الحركة والتأثيرات') }}</span></button>
        <button type="button" data-screen="navigation"><x-icon name="bars-3" class="h-5 w-5" /><span>{{ __('الهيدر والفوتر والتواصل') }}</span></button>
        <button type="button" data-screen="settings"><x-icon name="adjustments-horizontal" class="h-5 w-5" /><span>{{ __('الهوية والإعدادات') }}</span></button>
        <button type="button" data-screen="health"><x-icon name="clipboard-document-check" class="h-5 w-5" /><span>{{ __('جاهزية المحتوى') }}</span></button>
        @if(auth()->user()->role === 'admin')
            <button type="button" data-screen="users"><x-icon name="users" class="h-5 w-5" /><span>{{ __('الفريق والصلاحيات') }}</span></button>
            <button type="button" data-screen="audit"><x-icon name="clock" class="h-5 w-5" /><span>{{ __('سجل النشاط') }}</span></button>
        @endif
    </nav>
    <div class="sidebar-bottom"><span class="user-avatar">{{ mb_substr(auth()->user()->name, 0, 1) }}</span><div><strong>{{ auth()->user()->name }}</strong><small>{{ ['admin' => __('مدير الموقع'), 'editor' => __('محرر المحتوى'), 'viewer' => __('مشاهد')][auth()->user()->role] }}</small></div>
        <form method="post" action="{{ url('/admin/logout') }}">@csrf<x-button flat icon="arrow-right-on-rectangle" type="submit" aria-label="{{ __('تسجيل الخروج') }}" title="{{ __('تسجيل الخروج') }}" /></form>
    </div>
</aside>
<div class="workspace">
    <header class="topbar">
        <div class="topbar-context"><x-button flat icon="bars-3" class="mobile-menu" @click="navigationOpen = !navigationOpen" aria-label="{{ __('فتح القائمة') }}" /><span class="topbar-symbol"><x-icon name="squares-2x2" class="h-5 w-5" /></span><span>{{ __('مساحة العمل') }} <span class="breadcrumb-slash">/</span> <strong id="screen-label">{{ __('نظرة عامة') }}</strong></span></div>
        <div class="topbar-tools"><x-button outline id="quick-search" icon="magnifying-glass" label="{{ __('ابحث عن صفحة') }}" /><x-button outline href="{{ config('cms.frontend_url') }}" target="_blank" rel="noopener" icon="arrow-up-right" label="{{ __('زيارة الموقع') }}" /></div>
    </header>
    <main id="app" aria-live="polite"><p>{{ __('جاري تجهيز مساحة العمل…') }}</p></main>
</div>
<template id="wireui-action"><x-button outline><span data-action-label></span></x-button></template>
<template id="wireui-input"><x-input /></template>
<template id="wireui-textarea"><x-textarea /></template>
<template id="wireui-select"><x-native-select /></template>
<div id="toast" role="status" hidden></div>
<dialog id="modal"><div class="dialog-head"><h2 id="modal-title"></h2><x-button flat id="modal-close" type="button" icon="x-mark" aria-label="{{ __('إغلاق') }}" /></div><div id="modal-content"></div></dialog>
<x-notifications position="top-left" />
<button type="button" class="language-toggle" lang="{{ app()->getLocale() === 'en' ? 'ar' : 'en' }}">{{ app()->getLocale() === 'en' ? 'العربية' : 'English' }}</button>
<button type="button" class="theme-toggle" aria-label="{{ __('تغيير مظهر لوحة الإدارة') }}"></button>
@livewireScripts
</body>
</html>
