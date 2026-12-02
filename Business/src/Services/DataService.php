<?php

namespace App\Services;

use GuzzleHttp\Client;
use GuzzleHttp\ClientInterface;
use Psr\Http\Message\ResponseInterface;

final class DataService
{
    private ClientInterface $client;

    public function __construct(object $config)
    {
        $this->client = new Client([
            'base_uri' => rtrim($config->api_data, '/') . '/',
            'timeout' => $config->timeout,
            'connect_timeout' => $config->timeout,
            'http_errors' => false,
            'headers' => [
                'Accept' => 'application/json',
                'X-Internal-Key' => $config->internal_key,
                'Authorization' => $config->authorization,
            ],
        ]);
    }


    private function requestData(string $method, string $path, array $options = []): ResponseInterface {
        $response = $this->client->request($method, $path, $options);
        $mime = strtolower(trim(explode(';', $response->getHeaderLine('Content-Type'))[0]));
        $binary = $method === 'GET' && str_starts_with(ltrim($path, '/'), 'evidencia/') && in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true);
        if ($mime === 'application/json' || $binary) return $response;
        // Un proxy del proveedor puede devolver HTML mientras despierta la instancia.
        $error = new \Slim\Psr7\Response(503);
        $error->getBody()->write(json_encode(['status' => 503, 'error' => 'El servicio de datos se esta iniciando o no esta disponible. Intenta nuevamente en un minuto.', 'errors' => new \stdClass()], JSON_THROW_ON_ERROR));
        return $error->withHeader('Content-Type', 'application/json; charset=utf-8');
    }

    public function get(string $path, array $query = []): ResponseInterface {
        return $this->requestData('GET', ltrim($path, '/'),
        ['query' => $query]);
    }

 /*   public function filter(string $path, array $query = []){
        return $this->requestData('GET', ltrim($path, '/'),
        ['query' => $query]);
    }*/

    public function post(string $path, string $body): ResponseInterface {
        return $this->requestData('POST', ltrim($path, '/'),
        ['body' => $body,
        'headers' => ['Content-Type' => 'application/json',]
        ]);
    }

    public function put(string $path, string $body): ResponseInterface{
        return $this->requestData('PUT', ltrim($path, '/'),
        ['body' => $body,
        'headers' => ['Content-Type' => 'application/json',]
        ]);
    }

    public function delete(string $path, ?string $body = null): ResponseInterface {
        return $this->requestData('DELETE', ltrim($path, '/'), $body === null ? [] : ['body' => $body, 'headers' => ['Content-Type' => 'application/json']]);
    }

    public function upload(string $path, string $uuid, \Psr\Http\Message\UploadedFileInterface $file): ResponseInterface {
        return $this->requestData('POST', ltrim($path, '/'), ['multipart' => [
            ['name' => 'uuid', 'contents' => $uuid],
            ['name' => 'archivo', 'contents' => $file->getStream(), 'filename' => 'foto'],
        ]]);
    }


}
