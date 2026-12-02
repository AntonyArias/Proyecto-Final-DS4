<?php
declare(strict_types=1);
namespace App\Services;

final class CloudinaryStorage {
    private string $cloud;
    private string $key;
    private string $secret;
    public function __construct() {
        $this->cloud = $_ENV['CLOUDINARY_CLOUD_NAME'] ?? '';
        $this->key = $_ENV['CLOUDINARY_API_KEY'] ?? '';
        $this->secret = $_ENV['CLOUDINARY_API_SECRET'] ?? '';
        if (!preg_match('/^[a-zA-Z0-9_-]+$/D', $this->cloud) || !$this->key || !$this->secret) {
            throw new \RuntimeException('Configure las credenciales privadas de Cloudinary en Data.', 503);
        }
    }

    public function put(string $path, #[\SensitiveParameter] string $bytes, string $mime): array {
        $folder = trim($_ENV['CLOUDINARY_FOLDER'] ?? 'minquartia-evidencias', '/');
        if (!preg_match('~^[a-zA-Z0-9_/-]+$~D', $folder) || str_contains($folder, '..') || strlen($folder) > 60) throw new \RuntimeException('CLOUDINARY_FOLDER inválido.', 503);
        $route = 'cloudinary:' . $folder . '/' . $path;
        [$publicId, $format] = $this->identity($route);
        $response = json_decode($this->request('upload', ['public_id' => $publicId, 'type' => 'authenticated', 'overwrite' => 'false'], 'data:' . $mime . ';base64,' . base64_encode($bytes)), true);
        if (($response['public_id'] ?? null) !== $publicId || ($response['type'] ?? null) !== 'authenticated' || ($response['format'] ?? null) !== $format) {
            throw new \RuntimeException('Cloudinary no confirmó una fotografía autenticada con el formato esperado.', 503);
        }
        $created = !($response['existing'] ?? false);
        try {
            $stored = $this->read($route);
            if (!hash_equals(hash('sha256', $bytes), hash('sha256', $stored))) throw new \RuntimeException('La fotografía almacenada no coincide con el archivo original.', 409);
        } catch (\Throwable $error) {
            if ($created) { try { $this->delete($route); } catch (\Throwable) { error_log('Limpieza de fotografía remota pendiente.'); } }
            throw $error;
        }
        return ['ruta' => $route, 'created' => $created];
    }

    public function read(string $route): string {
        [$publicId, $format] = $this->identity($route);
        return $this->request('download', ['public_id' => $publicId, 'format' => $format, 'type' => 'authenticated', 'expires_at' => time() + 60], null, true);
    }

    public function delete(string $route): void {
        [$publicId] = $this->identity($route);
        $response = json_decode($this->request('destroy', ['public_id' => $publicId, 'type' => 'authenticated']), true);
        if (!in_array($response['result'] ?? null, ['ok', 'not found'], true)) throw new \RuntimeException('No se confirmó la limpieza de la fotografía remota.', 503);
    }

    private function identity(string $route): array {
        if (!preg_match('~^cloudinary:([a-zA-Z0-9_/-]+)\.(jpg|png|webp)$~D', $route, $parts) || str_contains($route, '..') || strlen($route) > 200) {
            throw new \RuntimeException('Referencia de evidencia inválida.', 503);
        }
        return [$parts[1], $parts[2]];
    }

    private function request(string $action, #[\SensitiveParameter] array $params, #[\SensitiveParameter] ?string $file = null, bool $download = false): string {
        $params['timestamp'] = time();
        ksort($params);
        $signature = hash('sha256', implode('&', array_map(fn($key, $value) => $key . '=' . $value, array_keys($params), $params)) . $this->secret);
        $params += ['api_key' => $this->key, 'signature' => $signature];
        if ($file !== null) $params['file'] = $file;
        $url = 'https://api.cloudinary.com/v1_1/' . rawurlencode($this->cloud) . '/image/' . $action;
        if ($download) $url .= '?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
        $curl = curl_init($url);
        $body = '';
        curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => false, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 40,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_WRITEFUNCTION => static function($handle, string $chunk) use (&$body): int {
                if (strlen($body) + strlen($chunk) > 5242880) return 0;
                $body .= $chunk; return strlen($chunk);
            }]);
        if (!$download) curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $params]);
        $success = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        curl_close($curl);
        if ($success === false || $status < 200 || $status >= 300) {
            throw new \RuntimeException('El almacenamiento de fotografías no está disponible. La visita pendiente puede reintentarse.', 503);
        }
        return $body;
    }
}
