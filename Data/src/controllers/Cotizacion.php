<?php
namespace App\controllers;
use App\Services\CotizacionService;
use App\Services\AutorizacionService;
use App\Services\ValidacionService as v;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class Cotizacion {
    public function __construct(private ContainerInterface $container) {}
    public function read(Request $request, Response $response, array $args): Response {
        if (isset($args['id'])) return $this->json($response, ['data' => (new CotizacionService())->detalle($request->getAttribute('usuario'), v::id($args['id']))]);
        return $this->filter($request, $response, ['offset' => 0, 'limit' => 20]);
    }
    public function filter(Request $request, Response $response, array $args): Response {
        return $this->json($response, (new CotizacionService())->listar($request->getAttribute('usuario'), $request->getQueryParams(), $args));
    }
    public function create(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new CotizacionService())->guardar($request->getAttribute('usuario'), $request->getParsedBody() ?? [])], 201);
    }
    public function update(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new CotizacionService())->guardar($request->getAttribute('usuario'), $request->getParsedBody() ?? [], v::id($args['id']))]);
    }
    public function changeState(Request $request, Response $response, array $args): Response {
        return $this->json($response, ['data' => (new CotizacionService())->estado($request->getAttribute('usuario'), v::id($args['id']), $request->getParsedBody() ?? [])]);
    }
    public function delete(Request $request, Response $response, array $args): Response {
        (new CotizacionService())->eliminar($request->getAttribute('usuario'), v::id($args['id']));
        return $this->json($response, ['message' => 'Cotización eliminada.']);
    }
    private function json(Response $response, array $payload, int $status = 200): Response {
        $response->getBody()->write(json_encode(v::salida($payload), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
    }
}
