<?php
namespace App\Services;
use App\Models\User;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

final class SesionService {
    public function credenciales(array $data): array {
        $username = v::texto($data, 'username', 50);
        $password = $data['password'] ?? '';
        if (!is_string($password) || strlen($password) > 256) throw new \InvalidArgumentException('Contraseña inválida.', 422);
        $usuario = User::query()->where('username', $username)->where('activo', true)->first();
        $hash = $usuario?->password ?? '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
        if (!password_verify($password, $hash) || !$usuario) throw new \RuntimeException('Credenciales inválidas.', 401);
        return $usuario->toArray();}
    public function renovar(array $data): array {
        $usuario = User::find(v::id($data['id'] ?? null));
        if (!$usuario || !$usuario->activo || !$usuario->tkRef || !is_string($data['tkRef'] ?? null)
            || !hash_equals($usuario->tkRef, hash('sha256', $data['tkRef']))
            || !hash_equals($usuario->sesion_id ?? '', (string) ($data['sid'] ?? ''))) throw new \RuntimeException('Sesión de refresco inválida.', 401);
        return $usuario->toArray();}
    public function registrar(array $data): void {
        DB::connection()->transaction(function() use ($data) {
            $usuario = User::query()->where('id', v::id($data['id'] ?? null))->lockForUpdate()->first();
            if (!$usuario || !$usuario->activo) throw new \RuntimeException('Usuario no disponible.', 401);
            if (isset($data['expected_sid']) && (!hash_equals($usuario->sesion_id ?? '', (string) $data['expected_sid'])
                || !hash_equals($usuario->tkRef ?? '', hash('sha256', (string) ($data['expected_tkRef'] ?? ''))))) throw new \RuntimeException('La sesión ya fue renovada o revocada.', 401);
            $sid = v::texto($data, 'sid', 64);
            if (!preg_match('/^[a-f0-9]{64}$/D', $sid)) throw new \InvalidArgumentException('Identificador de sesión inválido.', 422);
            $usuario->sesion_id = $sid;
            $usuario->tkRef = hash('sha256', v::texto($data, 'tkRef', 4096));
            $usuario->save();
        });
        }
    public function cerrar(array $actor, int $id): void {
        if ($actor['id'] !== $id) throw new \RuntimeException('No puede cerrar la sesión de otro usuario.', 403);
        User::query()->where('id', $actor['id'])->update(['tkRef' => null, 'sesion_id' => null]);
        }
    public function actual(array $actor): array { return User::findOrFail($actor['id'])->toArray(); }
}
