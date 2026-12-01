<?php
namespace App\Repositories;
use App\Models\Solicitud;
use App\Models\Cliente;

final class SolicitudRepository {
    public function query(array $actor) {
        $query = Solicitud::query();
        if ($actor['rol_id'] === 3) $query->whereIn('cliente_id', Cliente::query()->where('usuario_id', $actor['id'])->select('id'));
        return $query;
    }
    public function find(int $id, array $actor, bool $lock = false): Solicitud {
        $query = $this->query($actor)->where('id', $id);
        if ($lock) $query->lockForUpdate();
        $registro = $query->first();
        if (!$registro) throw new \RuntimeException('Solicitud no encontrada.', 404);
        return $registro;
    }
}
