<?php
namespace App\Services;

final class PaginacionService {
    public static function pagina($query, array $pagina, string $columna = 'id'): array {
        [$offset, $limit] = ValidacionService::pagina($pagina);
        $total = (clone $query)->count($columna);
        $data = $query->offset($offset)->limit($limit)->get()->toArray();
        return ['data' => $data, 'pagination' => compact('offset', 'limit', 'total')];
    }
}
