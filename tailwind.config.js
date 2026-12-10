import defaultTheme from 'tailwindcss/defaultTheme';
import wireui from './vendor/wireui/wireui/tailwind.config.js';

/** @type {import('tailwindcss').Config} */
export default {
    presets: [wireui],
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/**/*.blade.php',
        './resources/**/*.js',
        './resources/**/*.vue',
        './public/admin.js',
        './public/studio.js',
        './vendor/wireui/wireui/src/**/*.php',
        './vendor/wireui/wireui/ts/**/*.ts',
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['IBM Plex Sans Arabic', ...defaultTheme.fontFamily.sans],
            },
            colors: { primary: { 50: '#eef6f4', 100: '#d5eae4', 200: '#add5ca', 300: '#7fb9a8', 400: '#509780', 500: '#307c67', 600: '#236452', 700: '#1e5144', 800: '#1a4238', 900: '#17382f', 950: '#09231d' } },
        },
    },
    plugins: [],
};
