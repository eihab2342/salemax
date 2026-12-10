# Salemax admin interface

The admin uses Laravel Blade, WireUI 2, Livewire 3's Alpine runtime, Tailwind 3,
and the existing session-authenticated CMS JavaScript controllers. Content editing
still goes through `/admin/api`; installing Livewire does not migrate those
controllers to Livewire components.

WireUI renders the login inputs/password toggle, navigation icons, shell controls,
and notifications. Blade templates provide reusable WireUI buttons, inputs,
textareas, and native selects for dynamically generated CMS forms. Templates contain
no data or credentials. The editor retains its history, revision, and publication logic.

Build assets after installing dependencies or changing Blade/WireUI templates:

```sh
composer install
npm ci
npm run build
php artisan view:clear
```

`admin-wireui.css` owns the RTL layout, typography, responsive navigation, and
editor presentation. Fonts are bundled locally. Livewire supplies Alpine; do not
load another copy of Alpine. WireUI scripts must precede Livewire scripts.

The sidebar collapses into a dismissible navigation drawer on narrow screens.
The editor hides the application shell and uses its own toolbar. The login page
uses a single form column on small screens.

The decorative workspace card and sidebar promotional card have been removed.
`admin-theme.js` applies light/dark mode before rendering, follows the OS preference
until a choice is made, and stores only that UI preference in localStorage. The
floating switch is also available in the full-screen editor and on login.
`admin-extras.css` contains the theme overrides; the editor's website canvas keeps
its own light presentation so the administrative theme does not recolor the preview.

Ctrl/Cmd+K opens page search, with ArrowDown/Enter shortcuts. It uses the same
unsaved-change handling as normal page navigation. The Content Readiness screen
reports missing SEO title/description, empty visible sections, missing image
descriptions where no title fallback exists, and unavailable localized forms.
It checks current drafts and never changes or publishes content automatically.

Admin UI language is independent from page/content language. The Arabic/English
switch stores an allowlisted `cms_ui_locale` preference cookie and reloads after
the normal unsaved-change check. Laravel renders `lang`/`dir`, localizes schema
labels and validation messages; JavaScript uses explicit `adminT` UI strings and
tagged templates. Database content is never translated by a DOM observer or
mutated when switching UI language. The English catalog lives in `lang/en.json`.
`admin-i18n.js` must load before theme and admin scripts. Add explicit catalog
entries for new UI labels and use `adminT`/`__` consistently.

The dedicated Appearance & Colors screen (`/admin#appearance`) exposes personal
dashboard light/dark/system mode and accent color separately from shared public
website settings. Dashboard preferences are local UI preferences. Website palettes,
custom primary/secondary/background/text colors, font and light/dark mode are saved
through the existing validated theme settings endpoint, separately per content
locale. The color preview does not write until Save is selected. Page/section
background overrides remain independent. Viewers can personalize their dashboard
but cannot change the public website theme.

Validation: Laravel CMS tests, studio history tests, Vite production build, and
JavaScript syntax checks. A visual and browser interaction review remains necessary
when a connected browser is available.
