<?php
namespace App\controllers;
use App\Services\ServicioService;
use App\Services\ValidacionService as v;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class Servicio {
    public function __construct(private ContainerInterface $container) {}
    public function read(Request $request, Response $response, array $args): Response {
        if (isset($args['id'])) return $this->json($response, ['data' => (new ServicioService())->detalle($request->getAttribute('usuario'), v::id($args['id']))]);
        return $this->filter($request, $response, ['offset' => 0, 'limit' => 20]);
    }
    public function filter(Request $request, Response $response, array $args): Response {
        return $this->json($response, (new ServicioService())->listar($request->getAttribute('usuario'), $request->getQueryParams(), $args));
    }
    public function create(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new ServicioService())->guardar($request->getAttribute('usuario'), $request->getParsedBody() ?? [])], 201);
    }
    public function update(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new ServicioService())->guardar($request->getAttribute('usuario'), $request->getParsedBody() ?? [], v::id($args['id']))]);
    }
    public function delete(Request $request, Response $response, array $args): Response {
        (new ServicioService())->eliminar($request->getAttribute('usuario'), v::id($args['id']));
        return $this->json($response, ['message' => 'Servicio eliminado.']);
    }
    public function publicRead(Request $request, Response $response, array $args): Response {
        return $this->json($response, (new ServicioService())->catalogo($request->getQueryParams()));
    }
    private function json(Response $response, array $payload, int $status = 200): Response {
        $response->getBody()->write(json_encode(v::salida($payload), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
    }
}
