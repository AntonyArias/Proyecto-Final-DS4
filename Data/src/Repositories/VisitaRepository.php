<?php
namespace App\Repositories;
use App\Models\Visita as VisitaModel;
class VisitaRepository {
    public function query(array $actor, bool $incluirAnuladas = false) {
        $query = VisitaModel::query()->join('proyectos', 'proyectos.id', '=', 'visitas.proyecto_id')
            ->whereIn('visitas.proyecto_id', (new ProyectoRepository())->query($actor)->select('proyectos.id'));
        if (!$incluirAnuladas) $query->where('visitas.anulada', false);
        return $query->select('visitas.*', 'proyectos.nombre as proyecto', 'proyectos.estado as estado_proyecto');
    }
    public function find(int $id, array $actor): VisitaModel {
        $registro = $this->query($actor, true)->where('visitas.id', $id)->first();
        if (!$registro) throw new \RuntimeException('Visita no encontrada.', 404);
        return $registro;
    }
}
