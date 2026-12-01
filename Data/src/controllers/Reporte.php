<?php
namespace App\controllers;
use App\Services\ReporteService;
use App\Services\ValidacionService as v;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class Reporte {
    public function __construct(private ContainerInterface $container) {}
    public function ingresos(Request $request, Response $response): Response {
        $data = (new ReporteService())->generar('ingresos', $request->getAttribute('usuario'), $request->getQueryParams());
        $response->getBody()->write(json_encode(v::salida($data), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    public function estados(Request $request, Response $response): Response {
        $data = (new ReporteService())->generar('estados', $request->getAttribute('usuario'), $request->getQueryParams());
        $response->getBody()->write(json_encode(v::salida($data), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    public function visitas(Request $request, Response $response): Response {
        $data = (new ReporteService())->generar('visitas', $request->getAttribute('usuario'), $request->getQueryParams());
        $response->getBody()->write(json_encode(v::salida($data), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
    public function mapa(Request $request, Response $response): Response {
        $data = (new ReporteService())->generar('mapa', $request->getAttribute('usuario'), $request->getQueryParams());
        $response->getBody()->write(json_encode(v::salida($data), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
}
