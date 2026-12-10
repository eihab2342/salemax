<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class CreateAdministrator extends Command
{
    protected $signature = 'cms:create-admin {email?} {--name=}';

    protected $description = 'Create a CMS administrator without a default or command-line password';

    public function handle(): int
    {
        $data = [
            'name' => $this->option('name') ?: $this->ask('Administrator name'),
            'email' => $this->argument('email') ?: $this->ask('Administrator email'),
            'password' => $this->secret('Password (12+ characters, uppercase, lowercase and number)'),
        ];
        $validator = Validator::make($data, [
            'name' => 'required|string|max:255', 'email' => 'required|email|max:255|unique:users,email',
            'password' => ['required', 'string', 'max:255', Password::min(12)->mixedCase()->numbers()],
        ]);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }
        $user = new User;
        $user->forceFill([...$data, 'role' => 'admin', 'is_active' => true])->save();
        $this->info('Administrator created. Sign in at /admin/login.');

        return self::SUCCESS;
    }
}
