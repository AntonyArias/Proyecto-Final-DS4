<?php
declare(strict_types=1);
namespace App\Middleware;

use Psr\Http\Message\ResponseFactoryInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;

final class JsonErrorMiddleware {
    public function __construct(private ResponseFactoryInterface $responses) {}

    public function __invoke(Request $request, RequestHandler $handler): Response {
        $response = $handler->handle($request);
        $status = $response->getStatusCode();
        if ($status < 400) return $response;

        $payload = json_decode((string) $response->getBody(), true);
        if (!is_array($payload)) $payload = [];
        $errors = [];
        if (is_array($payload['errors'] ?? null)) {
            foreach ($payload['errors'] as $field => $message) {
                if (is_string($message)) $errors[(string) $field] = $message;
            }
        }
        $message = $payload['error'] ?? null;
        if (!is_string($message) || trim($message) === '') {
            $message = $errors ? implode(' ', $errors) : match ($status) {
                400 => 'Solicitud inválida.',
                401 => 'Sesión requerida o vencida.',
                403 => 'Operación no autorizada.',
                404 => 'Recurso no encontrado.',
                405 => 'Método HTTP no permitido.',
                409 => 'La operación entra en conflicto con el estado actual.',
                422 => 'Datos de entrada inválidos.',
                default => 'No fue posible completar la solicitud.'
            };
        }
        $body = $this->responses->createResponse()->getBody();
        $body->write(json_encode(['status' => $status, 'error' => $message, 'errors' => (object) $errors], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withBody($body)->withoutHeader('Content-Length')
            ->withHeader('Content-Type', 'application/json; charset=utf-8');
    }
}
