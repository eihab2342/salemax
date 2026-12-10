@php($adminMessages = json_decode(file_get_contents(lang_path('en.json')), true, 512, JSON_THROW_ON_ERROR))
<script>window.adminMessages = @json($adminMessages);</script>
<script src="{{ asset('admin-i18n.js') }}?v={{ filemtime(public_path('admin-i18n.js')) }}"></script>
<link rel="stylesheet" href="{{ asset('admin-locale.css') }}?v={{ filemtime(public_path('admin-locale.css')) }}">
