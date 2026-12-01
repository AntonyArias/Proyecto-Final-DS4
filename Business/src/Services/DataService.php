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


    public function get(string $path, array $query = []): ResponseInterface {
        return $this->client->request('GET', ltrim($path, '/'), 
        ['query' => $query]);
    }

 /*   public function filter(string $path, array $query = []){
        return $this->client->request('GET', ltrim($path, '/'), 
        ['query' => $query]);
    }*/

    public function post(string $path, string $body): ResponseInterface {
        return $this->client->request('POST', ltrim($path, '/'), 
        ['body' => $body,
        'headers' => ['Content-Type' => 'application/json',]
        ]);
    }

    public function put(string $path, string $body): ResponseInterface{
        return $this->client->request('PUT', ltrim($path, '/'), 
        ['body' => $body,
        'headers' => ['Content-Type' => 'application/json',]
        ]);
    }

    public function delete(string $path, ?string $body = null): ResponseInterface {
        return $this->client->request('DELETE', ltrim($path, '/'), $body === null ? [] : ['body' => $body, 'headers' => ['Content-Type' => 'application/json']]);
    }

    public function upload(string $path, string $uuid, \Psr\Http\Message\UploadedFileInterface $file): ResponseInterface {
        return $this->client->request('POST', ltrim($path, '/'), ['multipart' => [
            ['name' => 'uuid', 'contents' => $uuid],
            ['name' => 'archivo', 'contents' => $file->getStream(), 'filename' => 'foto'],
        ]]);
    }


}
