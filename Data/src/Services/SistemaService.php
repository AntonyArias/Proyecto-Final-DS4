<?php
namespace App\Services;
use Illuminate\Database\Capsule\Manager as DB;

final class SistemaService {
    public function health(): array {
        DB::table('roles')->count();
        return ['status' => 'ok', 'data' => 'ok', 'database' => 'ok'];
    }
}
