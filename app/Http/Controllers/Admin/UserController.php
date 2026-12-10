<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    public function index()
    {
        return response()->json(['data' => User::orderBy('id')->get()]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $user = new User;
        $user->forceFill($data)->save();
        AuditLog::record('created', $user);

        return response()->json(['data' => $user], 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $this->validated($request, $user);
        DB::transaction(function () use ($user, $data) {
            // Lock all administrators to serialize demotion/deactivation of the last one.
            $admins = User::where('role', 'admin')->where('is_active', true)->lockForUpdate()->get();
            if ($user->role === 'admin' && $user->is_active && ($data['role'] !== 'admin' || ! $data['is_active'])) {
                abort_if($admins->count() <= 1, 422, __('لا يمكن تعطيل أو تخفيض صلاحية آخر مدير.'));
            }
            $user->forceFill($data)->save();
            AuditLog::record('updated', $user);
        });

        return response()->json(['data' => $user->fresh()]);
    }

    private function validated(Request $request, ?User $user = null): array
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user?->id)],
            'password' => [$user ? 'nullable' : 'required', 'string', 'max:255', Password::min(12)->mixedCase()->numbers()],
            'role' => ['required', Rule::in(['admin', 'editor', 'viewer'])], 'is_active' => 'required|boolean',
        ]);
        if (empty($data['password'])) {
            unset($data['password']);
        }

        return $data;
    }
}
