<?php
namespace App\Services;
use App\Models\Cliente;
use App\Models\Servicio;
use App\Models\Solicitud;
use App\Models\Proyecto;
use App\Models\Cotizacion;
use App\Repositories\CotizacionRepository;
use App\Validators\CotizacionValidator;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

class CotizacionService {
    public function detalle(array $actor, int $id): array {
        AutorizacionService::roles($actor, 1, 3);
        $data = (new CotizacionRepository())->find($id, $actor)->toArray();
        $data['historial'] = DB::table('historial_cotizaciones')->where('cotizacion_id', $id)->orderBy('id')->get()->all();
        return $data;
    }
    public function listar(array $actor, array $params, array $pagina): array {
        AutorizacionService::roles($actor, 1, 3);
        [$offset, $limit] = v::pagina($pagina);
        $query = (new CotizacionRepository())->query($actor);
        if (isset($params['estado'])) $query->where('cotizaciones.estado', v::texto($params, 'estado', 30));
        foreach (['cliente_id', 'servicio_id'] as $campo) if (isset($params[$campo])) $query->where('cotizaciones.' . $campo, v::id($params[$campo]));
        $total = (clone $query)->count('cotizaciones.id');
        $data = $query->orderByDesc('cotizaciones.id')->offset($offset)->limit($limit)->get()->toArray();
        return ['data' => $data, 'pagination' => compact('offset', 'limit', 'total')];
    }
    public function guardar(array $actor, array $input, ?int $id = null): array {
        AutorizacionService::roles($actor, 1);
        return DB::connection()->transaction(function() use ($actor, $input, $id) {
            $registro = $id ? (new CotizacionRepository())->find($id, $actor, true) : null;
            $solicitudAnterior = $registro?->solicitud_id;
            if ($registro && $registro->estado !== 'Cotizacion') throw new \RuntimeException('Solo se puede editar una cotización en borrador.', 409);
            $data = array_replace($registro ? $registro->getAttributes() : ['solicitud_id' => null, 'moneda' => 'CRC'], $input);
            $solicitud = null;
            if ($data['solicitud_id'] !== null) {
                $solicitud = Solicitud::query()->where('id', v::id($data['solicitud_id']))->lockForUpdate()->first();
                if (!$solicitud) throw new \InvalidArgumentException('Solicitud no encontrada.', 422);
                if ($solicitud->estado === 'Cancelada') throw new \RuntimeException('No se cotiza una solicitud cancelada.', 409);
                if ($solicitud->cliente_id !== null) {
                    if (isset($data['cliente_id']) && v::id($data['cliente_id']) !== $solicitud->cliente_id) throw new \InvalidArgumentException('La cotización debe pertenecer al cliente que realizó la solicitud.', 422);
                    $data['cliente_id'] = $solicitud->cliente_id;
                }
                if (!isset($data['servicio_id'])) $data['servicio_id'] = $solicitud->servicio_id;
            }
            if ((new CotizacionValidator())->validate($data) !== []) throw new \InvalidArgumentException('Datos de cotización inválidos.', 422);
            $cliente = Cliente::find(v::id($data['cliente_id']));
            $servicio = Servicio::find(v::id($data['servicio_id']));
            if (!$cliente || !$servicio || !$cliente->activo || !$servicio->activo) throw new \InvalidArgumentException('Seleccione cliente y servicio activos.', 422);
            $centimos = v::centimos($data['monto']);
            if ($centimos <= 0) throw new \InvalidArgumentException('El monto debe ser mayor que cero.', 422);
            $data['monto'] = v::monto($centimos);
            if ($solicitud) {
                if (!$solicitud || $solicitud->servicio_id !== $servicio->id) throw new \InvalidArgumentException('La solicitud no corresponde al servicio.', 422);
                if ($solicitud->estado !== 'Cotizada') {
                    $antes = $solicitud->toArray(); $solicitud->estado = 'Cotizada'; $solicitud->save();
                    HistorialService::registrar('solicitud', $solicitud->id, $actor, 'Cotizacion', $antes, $solicitud->fresh()->toArray(), 'Solicitud incorporada a una cotización.');
                }
            }
            $data = array_intersect_key($data, array_flip(['solicitud_id', 'cliente_id', 'servicio_id', 'descripcion', 'monto', 'moneda']));
            if ($registro) { $registro->fill($data); $registro->save(); }
            else {
                $registro = Cotizacion::create($data + ['creado_por' => $actor['id']]);
                DB::table('historial_cotizaciones')->insert(['cotizacion_id' => $registro->id, 'usuario_id' => $actor['id'], 'estado_nuevo' => 'Cotizacion']);
            }
            if ($solicitudAnterior !== null && $solicitudAnterior !== $registro->solicitud_id) $this->liberarSolicitud($solicitudAnterior, $actor);
            return $registro->fresh()->toArray();
        });
    }
    public function estado(array $actor, int $id, array $data): array {
        AutorizacionService::roles($actor, 1, 3);
        return DB::connection()->transaction(function() use ($actor, $id, $data) {
            $registro = (new CotizacionRepository())->find($id, $actor, true);
            $estado = v::texto($data, 'estado', 30);
            if ($actor['rol_id'] === 1 && !($registro->estado === 'Cotizacion' && $estado === 'Enviada')) {
                throw new \RuntimeException('El administrador prepara y envía la cotización; solo el cliente destinatario puede aceptarla o rechazarla una vez enviada.', 403);
            }
            if ($actor['rol_id'] === 3) {
                if (!in_array($estado, ['Aprobada', 'Rechazada'], true)) throw new \RuntimeException('El cliente solo puede aceptar o rechazar su cotización enviada.', 403);
                if (!Cliente::query()->where('id', $registro->cliente_id)->where('usuario_id', $actor['id'])->where('activo', true)->exists()) throw new \RuntimeException('Cliente no disponible.', 403);
                if ($estado === 'Rechazada' && $registro->estado === 'Rechazada') return ['cotizacion' => $registro->toArray(), 'repetido' => true];
                if ($registro->estado !== 'Enviada' && !($estado === 'Aprobada' && $registro->estado === 'Aprobada')) throw new \RuntimeException('Solo puede responder una cotización enviada.', 409);
            }
            if ($estado === 'Enviada' && !Cliente::query()->where('id', $registro->cliente_id)->where('activo', true)
                ->whereHas('usuario', fn($query) => $query->where('activo', true)->where('rol_id', 3))->exists()) {
                throw new \RuntimeException('Vincule una cuenta de cliente activa antes de enviar la cotización para su aceptación.', 409);
            }
            if ($estado === 'Aprobada') {
                if ($registro->estado === 'Aprobada') return ['cotizacion' => $registro->toArray(),
                    'proyecto' => Proyecto::query()->where('cotizacion_id', $id)->firstOrFail()->toArray(), 'repetido' => true];
                if ($registro->estado !== 'Enviada') throw new \RuntimeException('Envíe la cotización antes de aprobarla.', 409);
                $registro->estado = 'Aprobada'; $registro->aprobado_por = $actor['id']; $registro->fecha_aprobacion = gmdate('Y-m-d H:i:s'); $registro->save();
                DB::table('historial_cotizaciones')->insert(['cotizacion_id' => $id, 'usuario_id' => $actor['id'], 'estado_anterior' => 'Enviada', 'estado_nuevo' => 'Aprobada']);
                $resultado = (new ProyectoService())->crear($actor, ['cotizacion_id' => $id, 'nombre' => $data['nombre_proyecto'] ?? null]);
                return ['cotizacion' => $registro->toArray(), 'proyecto' => $resultado['data'], 'repetido' => false];
            }
            $permitidos = ['Cotizacion' => ['Enviada', 'Rechazada'], 'Enviada' => ['Rechazada']];
            if (!in_array($estado, $permitidos[$registro->estado] ?? [], true)) throw new \RuntimeException('Transición de cotización no permitida.', 409);
            DB::table('historial_cotizaciones')->insert(['cotizacion_id' => $id, 'usuario_id' => $actor['id'], 'estado_anterior' => $registro->estado, 'estado_nuevo' => $estado]);
            $registro->estado = $estado; $registro->save();
            return ['cotizacion' => $registro->toArray()];
        });
    }
    public function eliminar(array $actor, int $id): void {
        AutorizacionService::roles($actor, 1);
        DB::connection()->transaction(function() use ($actor, $id) {
            $registro = (new CotizacionRepository())->find($id, $actor, true);
            if ($registro->estado !== 'Cotizacion') throw new \RuntimeException('Solo se elimina una cotización en borrador.', 409);
            $solicitudId = $registro->solicitud_id;
            $registro->delete();
            if ($solicitudId !== null) $this->liberarSolicitud($solicitudId, $actor);
        });
    }
    private function liberarSolicitud(int $id, array $actor): void {
        $solicitud = Solicitud::query()->where('id', $id)->lockForUpdate()->first();
        if ($solicitud && $solicitud->estado === 'Cotizada' && !Cotizacion::query()->where('solicitud_id', $id)->exists()) {
            $antes = $solicitud->toArray(); $solicitud->estado = 'Recibida'; $solicitud->save();
            HistorialService::registrar('solicitud', $id, $actor, 'Reapertura', $antes, $solicitud->fresh()->toArray(), 'La solicitud quedó sin cotizaciones vinculadas.');
        }
    }
}
