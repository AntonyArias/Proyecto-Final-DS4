<?php
namespace App\Services;
use App\Models\User;
use App\Repositories\ServicioRepository;
use App\Validators\ServicioValidator;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

final class ServicioService {
    public function detalle(array $actor, int $id): array {
        AutorizacionService::roles($actor, 1);
        return (new ServicioRepository())->find($id)->toArray();
    }
    public function listar(array $actor, array $params, array $pagina): array {
        AutorizacionService::roles($actor, 1);
        $query = (new ServicioRepository())->query($params)->orderBy('servicios.id');
        return PaginacionService::pagina($query, $pagina, 'servicios.id');
    }
    public function guardar(array $actor, array $input, ?int $id = null): array {

        AutorizacionService::roles($actor, 1);

        $errors = (new ServicioValidator())->validate($input, $id !== null);
        v::validar($errors);
        $resultado = DB::connection()->transaction(function() use ($actor, $input, $id) {
            $repository = new ServicioRepository();
            $registro = $id ? $repository->find($id, true) : null;
            $data = array_intersect_key($input, array_flip(['nombre', 'descripcion', 'activo']));
            $data = array_replace(['activo' => true], $registro ? $registro->getAttributes() : [], $data);
            $data = array_intersect_key($data, array_flip(['nombre', 'descripcion', 'activo']));

            if ($registro) { $registro->fill($data); $registro->save(); }
            else $registro = $repository->create($data);
            return $registro->fresh()->toArray();
        });
        return $resultado;
    }
    public function eliminar(array $actor, int $id): void {

        AutorizacionService::roles($actor, 1);

        (new ServicioRepository())->find($id)->delete();

    }
    public function catalogo(array $params): array {
        $params['activo'] = '1';
        $query = (new ServicioRepository())->query($params)->orderBy('servicios.id');
        return PaginacionService::pagina($query, $params, 'servicios.id');
    }
}
