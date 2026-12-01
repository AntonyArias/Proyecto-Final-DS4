<?php
namespace App\Services;
use App\Models\Proyecto;
use App\Models\User;
use App\Models\Pago;
use App\Repositories\CotizacionRepository;
use App\Repositories\ProyectoRepository;
use App\Services\ValidacionService as v;
use Illuminate\Database\Capsule\Manager as DB;

class ProyectoService {
    public const TRANSICIONES = ['Aprobada' => 'En campo', 'En campo' => 'Informe entregado', 'Informe entregado' => 'Facturada'];
    public function listar(array $actor, array $params, array $pagina): array {
        AutorizacionService::roles($actor, 1, 2, 3);
        $query = (new ProyectoRepository())->query($actor);
        if (isset($params['estado'])) $query->where('proyectos.estado', v::texto($params, 'estado', 30));
        if (isset($params['nombre'])) $query->where('proyectos.nombre', 'LIKE', '%' . v::texto($params, 'nombre', 150, false) . '%');
        foreach (['cliente_id', 'servicio_id'] as $campo) if (isset($params[$campo])) $query->where('cotizaciones.' . $campo, v::id($params[$campo]));
        $result = PaginacionService::pagina($query->orderByDesc('proyectos.id'), $pagina, 'proyectos.id');
        if ($actor['rol_id'] === 2) foreach ($result['data'] as &$fila) unset($fila['monto'], $fila['moneda']);
        return $result;
    }
    public function crear(array $actor, array $input): array {
        AutorizacionService::roles($actor, 1, 3);
        return DB::connection()->transaction(function() use ($actor, $input) {
            $cotizacion = (new CotizacionRepository())->find(v::id($input['cotizacion_id'] ?? null), $actor, true);
            if ($cotizacion->estado === 'Enviada' && $actor['rol_id'] === 3 && ($input['aceptar_cotizacion'] ?? false) === true) {
                $resultado = (new CotizacionService())->estado($actor, $cotizacion->id, ['estado' => 'Aprobada', 'nombre_proyecto' => $input['nombre'] ?? null]);
                return ['data' => $resultado['proyecto'], 'repetido' => $resultado['repetido']];
            }
            if ($cotizacion->estado !== 'Aprobada') throw new \RuntimeException('Solo se crean proyectos desde una cotización aceptada por el cliente.', 409);
            $existente = Proyecto::query()->where('cotizacion_id', $cotizacion->id)->first();
            if ($existente) {
                if ($existente->estado === 'Cancelado') throw new \RuntimeException('El proyecto está cancelado. Una nueva contratación requiere otra cotización.', 409);
                return ['data' => $this->detalle($actor, $existente->id), 'repetido' => true];
            }
            $nombre = v::texto($input, 'nombre', 150, false);
            $proyecto = Proyecto::create(['cotizacion_id' => $cotizacion->id, 'nombre' => $nombre ?: 'Proyecto ' . $cotizacion->id, 'estado' => 'Aprobada']);
            DB::table('historial_estados')->insert(['proyecto_id' => $proyecto->id, 'usuario_id' => $actor['id'],
                'estado_nuevo' => 'Aprobada', 'motivo' => 'Creado desde la cotización aceptada por el cliente.']);
            return ['data' => $this->detalle($actor, $proyecto->id), 'repetido' => false];
        });
    }
    public function actualizar(array $actor, int $id, array $data): array {
        AutorizacionService::roles($actor, 1);
        return DB::connection()->transaction(function() use ($actor, $id, $data) {
            $proyecto = (new ProyectoRepository())->find($id, $actor, true);
            if (in_array($proyecto->estado, ['Cancelado', 'Facturada'], true)) throw new \RuntimeException('No se modifica un proyecto cancelado o facturado.', 409);
            $nombre = v::texto($data, 'nombre', 150);
            if ($nombre !== $proyecto->nombre) {
                DB::table('historial_estados')->insert(['proyecto_id' => $id, 'usuario_id' => $actor['id'], 'estado_anterior' => $proyecto->estado,
                    'estado_nuevo' => $proyecto->estado, 'motivo' => 'Nombre actualizado de «' . $proyecto->nombre . '» a «' . $nombre . '».']);
                Proyecto::query()->where('id', $id)->update(['nombre' => $nombre]);
            }
            return $this->detalle($actor, $id);
        });
    }
    public function cancelar(array $actor, int $id, array $data): array {
        AutorizacionService::roles($actor, 1);
        return DB::connection()->transaction(function() use ($actor, $id, $data) {
            $proyecto = (new ProyectoRepository())->find($id, $actor, true);
            if ($proyecto->estado === 'Cancelado') return $this->detalle($actor, $id);
            if (!in_array($proyecto->estado, ['Aprobada', 'En campo'], true)) throw new \RuntimeException('No se cancela un proyecto con informe entregado o factura emitida.', 409);
            if (Pago::query()->where('proyecto_id', $id)->where('estado', '<>', 'Anulado')->exists()) throw new \RuntimeException('Resuelva o anule los pagos del proyecto antes de cancelarlo.', 409);
            $motivo = v::texto($data, 'motivo', 500);
            DB::table('historial_estados')->insert(['proyecto_id' => $id, 'usuario_id' => $actor['id'], 'estado_anterior' => $proyecto->estado,
                'estado_nuevo' => 'Cancelado', 'motivo' => $motivo]);
            Proyecto::query()->where('id', $id)->update(['estado' => 'Cancelado']);
            return $this->detalle($actor, $id);
        });
    }
    public static function validarEstado(string $actual, string $nuevo): void {
        if ((self::TRANSICIONES[$actual] ?? null) !== $nuevo) throw new \RuntimeException('Transición de proyecto no permitida.', 409);
    }
    public function detalle(array $actor, int $id): array {
        $proyecto = (new ProyectoRepository())->find($id, $actor)->toArray();
        if ($actor['rol_id'] === 2) unset($proyecto['monto'], $proyecto['moneda']);
        $proyecto['tecnicos'] = DB::table('proyecto_tecnicos')->join('usuarios', 'usuarios.id', '=', 'proyecto_tecnicos.tecnico_id')
            ->where('proyecto_id', $id)->select('usuarios.id', 'usuarios.nombre_completo', 'usuarios.activo')->orderBy('usuarios.id')->get()->toArray();
        $proyecto['historial'] = DB::table('historial_estados')->where('proyecto_id', $id)->orderBy('id')->get()->toArray();
        return $proyecto;
    }
    public function asignar(array $actor, int $id, array $data): array {
        AutorizacionService::roles($actor, 1);
        return DB::connection()->transaction(function() use ($actor, $id, $data) {
            $proyecto = (new ProyectoRepository())->find($id, $actor, true);
            if (in_array($proyecto->estado, ['Facturada', 'Cancelado'], true)) throw new \RuntimeException('No se asignan nuevos técnicos a proyectos facturados o cancelados.', 409);
            $tecnico = User::query()->where('id', v::id($data['tecnico_id'] ?? null))->lockForUpdate()->first();
            if (!$tecnico || $tecnico->rol_id !== 2 || !$tecnico->activo) throw new \InvalidArgumentException('Técnico activo requerido.', 422);
            DB::table('proyecto_tecnicos')->insertOrIgnore(['proyecto_id' => $id, 'tecnico_id' => $tecnico->id, 'asignado_por' => $actor['id']]);
            return $this->detalle($actor, $id);
        });
    }
    public function estado(array $actor, int $id, array $data): array {
        AutorizacionService::roles($actor, 1);
        return DB::connection()->transaction(function() use ($actor, $id, $data) {
            $proyecto = (new ProyectoRepository())->find($id, $actor, true);
            $estado = v::texto($data, 'estado', 30);
            self::validarEstado($proyecto->estado, $estado);
            $update = ['estado' => $estado];
            if ($estado === 'En campo' && !DB::table('proyecto_tecnicos')->where('proyecto_id', $id)->exists()) throw new \RuntimeException('Asigne al menos un técnico antes de pasar a campo.', 409);
            if ($estado === 'Informe entregado') $update['informe_referencia'] = v::texto($data, 'informe_referencia', 500);
            if ($estado === 'Facturada') $update['factura_referencia'] = v::texto($data, 'factura_referencia', 150);
            DB::table('historial_estados')->insert(['proyecto_id' => $id, 'usuario_id' => $actor['id'],
                'estado_anterior' => $proyecto->estado, 'estado_nuevo' => $estado, 'motivo' => v::texto($data, 'motivo', 500, false)]);
            Proyecto::query()->where('id', $id)->update($update);
            return $this->detalle($actor, $id);
        });
    }
}
