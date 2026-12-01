<?php
namespace App\Services;
use App\Models\User;
use App\Repositories\ClienteRepository;
use App\Validators\ClienteValidator;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

final class ClienteService {
    public function detalle(array $actor, int $id): array {
        AutorizacionService::roles($actor, 1);
        return (new ClienteRepository())->find($id)->toArray();
    }
    public function listar(array $actor, array $params, array $pagina): array {
        AutorizacionService::roles($actor, 1);
        $query = (new ClienteRepository())->query($params)->orderBy('clientes.id');
        return PaginacionService::pagina($query, $pagina, 'clientes.id');
    }
    public function guardar(array $actor, array $input, ?int $id = null): array {

        AutorizacionService::roles($actor, 1);

        $errors = (new ClienteValidator())->validate($input, $id !== null);
        v::validar($errors);
        $resultado = DB::connection()->transaction(function() use ($actor, $input, $id) {
            $repository = new ClienteRepository();
            $registro = $id ? $repository->find($id, true) : null;
            $data = array_intersect_key($input, array_flip(['usuario_id', 'cedula', 'nombre_completo', 'email', 'telefono', 'direccion', 'activo']));
            $data = array_replace(['usuario_id' => null, 'telefono' => null, 'direccion' => null, 'activo' => true], $registro ? $registro->getAttributes() : [], $data);
            $data = array_intersect_key($data, array_flip(['usuario_id', 'cedula', 'nombre_completo', 'email', 'telefono', 'direccion', 'activo']));

            if ($data['usuario_id'] !== null) {
                $usuario = User::find(v::id($data['usuario_id']));
                if (!$usuario || (int) $usuario->rol_id !== 3 || !$usuario->activo) throw new \InvalidArgumentException('Debe asociar una cuenta activa con rol Cliente.', 422);
            }

            if ($registro) { $registro->fill($data); $registro->save(); }
            else $registro = $repository->create($data);
            return $registro->fresh()->toArray();
        });
        return $resultado;
    }
    public function eliminar(array $actor, int $id): void {

        AutorizacionService::roles($actor, 1);

        (new ClienteRepository())->find($id)->delete();

    }
}
