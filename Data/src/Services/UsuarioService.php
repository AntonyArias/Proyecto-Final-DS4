<?php
namespace App\Services;
use App\Models\User;
use App\Repositories\UsuarioRepository;
use App\Validators\UsuarioValidator;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

final class UsuarioService {
    public function detalle(array $actor, int $id): array {
        AutorizacionService::roles($actor, 1);
        return (new UsuarioRepository())->find($id)->toArray();
    }
    public function listar(array $actor, array $params, array $pagina): array {
        AutorizacionService::roles($actor, 1);
        $query = (new UsuarioRepository())->query($params)->orderBy('usuarios.id');
        return PaginacionService::pagina($query, $pagina, 'usuarios.id');
    }
    public function guardar(array $actor, array $input, ?int $id = null): array {

        AutorizacionService::roles($actor, 1);

        $errors = (new UsuarioValidator())->validate($input, $id !== null);
        v::validar($errors);
        $resultado = DB::connection()->transaction(function() use ($actor, $input, $id) {
            $repository = new UsuarioRepository();
            $registro = $id ? $repository->find($id, true) : null;
            $data = array_intersect_key($input, array_flip(['username', 'password', 'nombre_completo', 'email', 'rol_id', 'activo']));
            $data = array_replace(['activo' => true], $registro ? $registro->getAttributes() : [], $data);
            $data = array_intersect_key($data, array_flip(['username', 'password', 'nombre_completo', 'email', 'rol_id', 'activo']));

            $data['rol_id'] = (int) $data['rol_id'];
            if ($id === $actor['id'] && (!(bool) $data['activo'] || $data['rol_id'] !== 1)) throw new \RuntimeException('No puede desactivar ni cambiar el rol de su propia cuenta.', 409);
            if ($registro && (int) $registro->rol_id !== $data['rol_id'] && (
                DB::table('clientes')->where('usuario_id', $id)->exists() || DB::table('proyecto_tecnicos')->where('tecnico_id', $id)->exists() ||
                DB::table('visitas')->where('tecnico_id', $id)->exists())) throw new \RuntimeException('El usuario tiene registros asociados a su rol.', 409);
            if (isset($input['password'])) $data['password'] = password_hash($input['password'], PASSWORD_DEFAULT);
            if ($registro && (isset($input['password']) || (int) $registro->rol_id !== $data['rol_id'] || (bool) $registro->activo !== (bool) $data['activo'])) {
                $data['tkRef'] = null; $data['sesion_id'] = null;
            }

            if ($registro) { $registro->fill($data); $registro->save(); }
            else $registro = $repository->create($data);
            return $registro->fresh()->toArray();
        });
        return $resultado;
    }
    public function eliminar(array $actor, int $id): void {

        AutorizacionService::roles($actor, 1);

        if ($id === $actor['id']) throw new \RuntimeException('No puede eliminar su propia cuenta.', 409);
        (new UsuarioRepository())->find($id)->delete();

    }
}
