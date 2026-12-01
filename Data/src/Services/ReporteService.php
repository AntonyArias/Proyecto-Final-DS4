<?php
namespace App\Services;
use App\Repositories\ReporteRepository;
use Illuminate\Database\Capsule\Manager as DB;

final class ReporteService {
    public function generar(string $tipo, array $actor, array $params): array {
        AutorizacionService::roles($actor, ...($tipo === 'ingresos' ? [1, 3] : [1, 2, 3]));
        if (!in_array($tipo, ['ingresos', 'estados', 'visitas', 'mapa'], true)) throw new \InvalidArgumentException('Reporte no disponible.', 404);
        $query = (new ReporteRepository())->$tipo($actor, $params);
        [$offset, $limit] = ValidacionService::pagina($params);
        $total = DB::query()->fromSub((clone $query)->reorder(), 'grupos')->count();
        $data = array_map(fn($fila) => (array) $fila, $query->offset($offset)->limit($limit)->get()->all());
        return ['data' => $data, 'pagination' => compact('offset', 'limit', 'total')];
    }
}
