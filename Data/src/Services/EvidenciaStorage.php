<?php
declare(strict_types=1);
namespace App\Services;

final class EvidenciaStorage {
    public static function directory(): string { return dirname(__DIR__, 3) . '/storage'; }

    public function put(string $path, string $bytes, string $mime): array {
        $this->localPath($path);
        $driver = $_ENV['EVIDENCE_STORAGE'] ?? 'local';
        if ($driver === 'cloudinary') return (new CloudinaryStorage())->put($path, $bytes, $mime);
        if ($driver !== 'local') throw new \RuntimeException('EVIDENCE_STORAGE no reconocido.', 503);
        $file = $this->localPath($path);
        if (is_file($file)) {
            if (!hash_equals(hash('sha256', $bytes), hash_file('sha256', $file))) throw new \RuntimeException('La referencia de fotografía ya tiene otros bytes.', 409);
            return ['ruta' => $path, 'created' => false];
        }
        if (!is_dir(dirname($file)) && !mkdir(dirname($file), 0770, true) && !is_dir(dirname($file))) throw new \RuntimeException('No se pudo crear almacenamiento.', 503);
        $temporary = tempnam(dirname($file), 'foto-');
        if ($temporary === false) throw new \RuntimeException('No se pudo preparar la fotografía.', 503);
        try {
            if (file_put_contents($temporary, $bytes) !== strlen($bytes) || !rename($temporary, $file)) throw new \RuntimeException('No se pudo guardar la fotografía.', 503);
        } finally { if (is_file($temporary)) unlink($temporary); }
        return ['ruta' => $path, 'created' => true];
    }

    public function open(array $metadata) {
        $route = $metadata['ruta'];
        if (str_starts_with($route, 'cloudinary:')) {
            $bytes = (new CloudinaryStorage())->read($route);
            if (strlen($bytes) !== (int) $metadata['bytes'] || !hash_equals($metadata['sha256'], hash('sha256', $bytes))) throw new \RuntimeException('No se pudo verificar la integridad de la fotografía.', 503);
            $stream = fopen('php://temp', 'w+b');
            if (!$stream || fwrite($stream, $bytes) !== strlen($bytes)) throw new \RuntimeException('No se pudo preparar la descarga.', 503);
            rewind($stream); return $stream;
        }
        $path = $this->localPath($route);
        if (!is_file($path) || !is_readable($path)) throw new \RuntimeException('Evidencia temporalmente no disponible.', 503);
        $stream = fopen($path, 'rb');
        if (!$stream) throw new \RuntimeException('Evidencia temporalmente no disponible.', 503);
        return $stream;
    }

    public function verify(array $metadata): void {
        $stream = $this->open($metadata); fclose($stream);
    }

    public function delete(string $route): void {
        if (str_starts_with($route, 'cloudinary:')) { (new CloudinaryStorage())->delete($route); return; }
        $path = $this->localPath($route);
        if (is_file($path) && !unlink($path)) throw new \RuntimeException('No se pudo limpiar la fotografía.', 503);
    }

    private function localPath(string $route): string {
        if (!preg_match('~^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$~D', $route)) throw new \RuntimeException('Referencia de evidencia inválida.', 503);
        return self::directory() . '/' . $route;
    }
}
