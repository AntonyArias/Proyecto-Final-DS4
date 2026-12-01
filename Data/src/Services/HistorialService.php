<?php
namespace App\Services;
use Illuminate\Database\Capsule\Manager as DB;

final class HistorialService {
    private const TABLAS = ['solicitud' => ['historial_solicitudes', 'solicitud_id'], 'visita' => ['historial_visitas', 'visita_id']];
    public static function registrar(string $recurso, int $id, ?array $actor, string $accion, ?array $anterior, array $nuevo, ?string $motivo = null): void {
        [$tabla, $fk] = self::TABLAS[$recurso];
        $json = fn($valor) => $valor === null ? null : json_encode(ValidacionService::salida($valor), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        DB::table($tabla)->insert([$fk => $id, 'usuario_id' => $actor['id'] ?? null, 'accion' => $accion,
            'datos_anteriores' => $json($anterior), 'datos_nuevos' => $json($nuevo), 'motivo' => $motivo]);
    }
    public static function leer(string $recurso, int $id): array {
        [$tabla, $fk] = self::TABLAS[$recurso];
        return DB::table($tabla)->where($fk, $id)->orderBy('id')->get()->map(function($fila) {
            $data = (array) $fila;
            foreach (['datos_anteriores', 'datos_nuevos'] as $campo) $data[$campo] = $data[$campo] === null ? null : json_decode($data[$campo], true, 512, JSON_THROW_ON_ERROR);
            return $data;
        })->all();
    }
}
