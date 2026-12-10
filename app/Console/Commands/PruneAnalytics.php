<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class PruneAnalytics extends Command
{
    protected $signature = 'cms:prune-analytics';

    protected $description = 'Remove anonymous page views older than 180 days';

    public function handle(): int
    {
        $count = DB::table('site_visits')->where('visited_on', '<', now()->timezone('Africa/Cairo')->subDays(180)->toDateString())->delete();
        $this->info("Removed {$count} expired page views.");

        return self::SUCCESS;
    }
}
