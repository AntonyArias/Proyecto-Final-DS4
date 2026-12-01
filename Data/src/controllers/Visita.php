<?php
namespace App\controllers;
use App\Services\VisitaService;
use App\Services\AutorizacionService;
use App\Services\ValidacionService as v;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class Visita {
    public function __construct(private ContainerInterface $container) {}
    public function read(Request $request, Response $response, array $args): Response {
        if (isset($args['id'])) return $this->json($response, ['data' => (new VisitaService())->detalle($request->getAttribute('usuario'), v::id($args['id']))]);
        return $this->filter($request, $response, ['offset' => 0, 'limit' => 20]);
    }
    public function readUuid(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new VisitaService())->porUuid($request->getAttribute('usuario'), $args['uuid'])]);
    }
    public function filter(Request $request, Response $response, array $args): Response {
        return $this->json($response, (new VisitaService())->listar($request->getAttribute('usuario'), $request->getQueryParams(), $args));
    }
    public function update(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new VisitaService())->actualizar($request->getAttribute('usuario'), v::id($args['id']), $request->getParsedBody() ?? [])]);
    }
    public function delete(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new VisitaService())->anular($request->getAttribute('usuario'), v::id($args['id']), $request->getParsedBody() ?? [])]);
    }
    public function create(Request $request, Response $response, array $args): Response {
        $result = (new VisitaService())->sincronizar($request->getAttribute('usuario'), $request->getParsedBody() ?? []);
        return $this->json($response, $result, $result['repetido'] ? 200 : 201);
    }
    private function json(Response $response, array $payload, int $status = 200): Response {
        $response->getBody()->write(json_encode(v::salida($payload), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
    }
}
