<?php
namespace App\Services;
use App\Models\Solicitud;
use App\Models\Cliente;
use App\Models\Servicio;
use App\Models\Cotizacion;
use App\Repositories\SolicitudRepository;
use App\Validators\SolicitudValidator;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

final class SolicitudService {
    public function detalle(array $actor, int $id): array {
        AutorizacionService::roles($actor, 1, 3);
        $data = (new SolicitudRepository())->find($id, $actor)->toArray();
        $data['historial'] = HistorialService::leer('solicitud', $id);
        return $data;
    }
    public function listar(array $actor, array $params, array $pagina): array {
        AutorizacionService::roles($actor, 1, 3);
        $query = (new SolicitudRepository())->query($actor);
        if (isset($params['estado'])) $query->where('estado', v::texto($params, 'estado', 30));
        return PaginacionService::pagina($query->orderByDesc('id'), $pagina);
    }
    private function datos(?array $actor, array $input, ?Solicitud $anterior = null): array {
        $data = array_replace($anterior?->getAttributes() ?? [], $input);
        $clienteId = $anterior?->cliente_id;
        if (($actor['rol_id'] ?? null) === 3) {
            $cliente = Cliente::query()->where('usuario_id', $actor['id'])->where('activo', true)->first();
            if (!$cliente) throw new \RuntimeException('Su cuenta no tiene un perfil de cliente activo.', 409);
            $clienteId = $cliente->id;
        } elseif (($actor['rol_id'] ?? null) === 1 && isset($data['cliente_id']) && $data['cliente_id'] !== '') {
            $clienteId = v::id($data['cliente_id']);
            if ($anterior?->cliente_id !== null && $anterior->cliente_id !== $clienteId) throw new \RuntimeException('No se puede transferir una solicitud vinculada a otro cliente.', 409);
            $cliente = Cliente::query()->where('id', $clienteId)->where('activo', true)->first();
            if (!$cliente) throw new \InvalidArgumentException('Cliente activo requerido.', 422);
        }
        if ($clienteId !== null) {
            $cliente = $cliente ?? Cliente::find($clienteId);
            $data = array_replace($data, ['nombre_completo' => $cliente->nombre_completo, 'email' => $cliente->email, 'telefono' => $cliente->telefono]);
        }
        v::validar((new SolicitudValidator())->validate($data));
        $servicio = Servicio::find($data['servicio_id']);
        if (!$servicio || !$servicio->activo) throw new \InvalidArgumentException('Servicio no disponible.', 422);
        return array_intersect_key($data, array_flip(['servicio_id', 'nombre_completo', 'email', 'telefono', 'descripcion'])) + ['cliente_id' => $clienteId];
    }
    public function crear(?array $actor, array $input, bool $publica = false): array {
        if (!$publica) AutorizacionService::roles($actor ?? ['rol_id' => 0], 1, 3);
        return DB::connection()->transaction(function() use ($actor, $input) {
            $solicitud = Solicitud::create($this->datos($actor, $input));
            HistorialService::registrar('solicitud', $solicitud->id, $actor, 'Creacion', null, $solicitud->fresh()->toArray());
            return $solicitud->fresh()->toArray();
        });
    }
    private function editable(Solicitud $solicitud): void {
        if ($solicitud->estado !== 'Recibida' || Cotizacion::query()->where('solicitud_id', $solicitud->id)->exists()) {
            throw new \RuntimeException('Solo se modifica o cancela una solicitud recibida que todavía no tenga cotizaciones. Responda la propuesta desde Cotizaciones.', 409);
        }
    }
    public function actualizar(array $actor, int $id, array $input): array {
        AutorizacionService::roles($actor, 1, 3);
        return DB::connection()->transaction(function() use ($actor, $id, $input) {
            $solicitud = (new SolicitudRepository())->find($id, $actor, true);
            $this->editable($solicitud);
            $antes = $solicitud->toArray();
            $solicitud->fill($this->datos($actor, $input, $solicitud)); $solicitud->save();
            HistorialService::registrar('solicitud', $id, $actor, 'Edicion', $antes, $solicitud->fresh()->toArray(), v::texto($input, 'motivo', 500, false));
            return $this->detalle($actor, $id);
        });
    }
    public function cancelar(array $actor, int $id, array $input): array {
        AutorizacionService::roles($actor, 1, 3);
        return DB::connection()->transaction(function() use ($actor, $id, $input) {
            $solicitud = (new SolicitudRepository())->find($id, $actor, true);
            if ($solicitud->estado === 'Cancelada') return $this->detalle($actor, $id);
            $this->editable($solicitud);
            $motivo = v::texto($input, 'motivo', 500);
            $antes = $solicitud->toArray(); $solicitud->estado = 'Cancelada'; $solicitud->save();
            HistorialService::registrar('solicitud', $id, $actor, 'Cancelacion', $antes, $solicitud->fresh()->toArray(), $motivo);
            return $this->detalle($actor, $id);
        });
    }
}
