<?php
declare(strict_types=1);
namespace App\controllers;
use App\Services\SesionService;
use App\Services\ValidacionService as v;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class Auth {
    public function __construct(private ContainerInterface $container) {}
    public function register(Request $request, Response $response): Response {
        $data = $request->getParsedBody();
        if (!is_array($data)) throw new \InvalidArgumentException('Datos de registro requeridos.', 422);
        return $this->json($response, ['data' => (new \App\Services\RegistroClienteService())->registrar($data)], 201);
    }
    public function credentials(Request $request, Response $response): Response {
        return $this->json($response, (new SesionService())->credenciales($request->getParsedBody() ?? []));
    }
    public function refresh(Request $request, Response $response): Response {
        return $this->json($response, (new SesionService())->renovar($request->getParsedBody() ?? []));
    }
    public function session(Request $request, Response $response): Response {
        (new SesionService())->registrar($request->getParsedBody() ?? []);
        return $this->json($response, ['message' => 'Sesión registrada.']);
    }
    public function updateTokenRef(Request $request, Response $response, array $args): Response {
        (new SesionService())->cerrar($request->getAttribute('usuario'), v::id($args['id']));
        return $this->json($response, ['message' => 'Sesión cerrada.']);
    }
    public function read(Request $request, Response $response): Response {
        return $this->json($response, ['data' => (new SesionService())->actual($request->getAttribute('usuario'))]);
    }
    private function json(Response $response, array $data, int $status = 200): Response {
        $response->getBody()->write(json_encode(v::salida($data), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
    }
}
