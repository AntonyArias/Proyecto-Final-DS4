<?php
namespace App\controllers;
use App\Services\SistemaService;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
class Sistema {
    public function health(Request $request, Response $response): Response {
        $response->getBody()->write(json_encode((new SistemaService())->health()));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
}
