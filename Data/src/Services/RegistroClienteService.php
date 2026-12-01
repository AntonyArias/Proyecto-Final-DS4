<?php
declare(strict_types=1);
namespace App\Services;

use App\Models\Cliente;
use App\Models\User;
use App\Validators\ClienteValidator;
use App\Validators\UsuarioValidator;
use Illuminate\Database\Capsule\Manager as DB;

final class RegistroClienteService {
    public function registrar(array $input): array {
        $data = array_intersect_key($input, array_flip(['username', 'password', 'nombre_completo', 'email', 'cedula', 'telefono', 'direccion']));
        foreach (['username', 'nombre_completo', 'email', 'cedula', 'telefono', 'direccion'] as $campo) {
            if (isset($data[$campo]) && is_string($data[$campo])) $data[$campo] = trim($data[$campo]);
        }
        if (isset($data['email']) && is_string($data['email'])) $data['email'] = mb_strtolower($data['email']);
        // El registro público siempre crea un cliente activo, nunca un rol enviado por el cliente HTTP.
        $usuario = array_intersect_key($data, array_flip(['username', 'password', 'nombre_completo', 'email'])) + ['rol_id' => 3, 'activo' => true];
        $cliente = array_intersect_key($data, array_flip(['cedula', 'nombre_completo', 'email', 'telefono', 'direccion'])) + ['activo' => true];
        $errors = array_replace((new UsuarioValidator())->validate($usuario), (new ClienteValidator())->validate($cliente));
        if ($errors !== []) throw new \InvalidArgumentException('Revise los datos de registro: ' . implode(' ', array_values($errors)), 422);
        return DB::connection()->transaction(function() use ($usuario, $cliente) {
            if (User::query()->where('username', $usuario['username'])->orWhere('email', $usuario['email'])->exists()
                || Cliente::query()->where('cedula', $cliente['cedula'])->exists()) {
                throw new \RuntimeException('Ya existe una cuenta con ese usuario, correo o cédula. Si ya es cliente, solicite al administrador vincular su cuenta.', 409);
            }
            $usuario['password'] = password_hash($usuario['password'], PASSWORD_DEFAULT);
            $cuenta = User::create($usuario);
            $perfil = Cliente::create($cliente + ['usuario_id' => $cuenta->id]);
            return ['user' => $cuenta->fresh()->toArray(), 'cliente' => $perfil->toArray()];
        });
    }
}
