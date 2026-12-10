<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\URL;

class PreviewUrl extends Command
{
    protected $signature = 'cms:preview-url {--locale=ar} {--minutes=60}';

    protected $description = 'Generate an expiring signed draft-preview API URL';

    public function handle(): int
    {
        if (! in_array($this->option('locale'), config('cms.locales'), true)) {
            $this->error('Unsupported locale.');

            return self::FAILURE;
        }
        $minutes = min(10080, max(1, (int) $this->option('minutes')));
        $relative = URL::temporarySignedRoute('cms.preview', now()->addMinutes($minutes), ['locale' => $this->option('locale')], absolute: false);
        $this->line(rtrim(config('app.url'), '/').$relative);

        return self::SUCCESS;
    }
}
