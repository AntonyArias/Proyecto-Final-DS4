<?php
use Slim\Factory\AppFactory;
use DI\Container;
use App\Services\AutorizacionService;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;

require __DIR__ . '/../../vendor/autoload.php';
date_default_timezone_set('UTC');
require __DIR__ . '/environment.php';
$container = new Container();
AppFactory::setContainer($container);
$app = AppFactory::create();
$app->addRoutingMiddleware();
$app->addBodyParsingMiddleware();
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/conexion.php';
require_once __DIR__ . '/eloquent.php';
require_once __DIR__ . '/routes.php';
$app->add(function(Request $request, RequestHandler $handler) use ($container) {
    $path = $request->getUri()->getPath();
    if ($request->getMethod() === 'GET' && $path === '/healthz') {
        $container->get('eloquent');
        return $handler->handle($request);
    }
    $key = $request->getHeaderLine('X-Internal-Key');
    if (strlen($_ENV['INTERNAL_KEY'] ?? '') < 32 || !hash_equals($_ENV['INTERNAL_KEY'], $key)) throw new RuntimeException('Servicio interno no autorizado.', 403);
    $container->get('eloquent');
    $public = ($request->getMethod() === 'POST' && in_array($path, ['/api/auth/register', '/api/auth/credentials', '/api/auth/session', '/api/auth/refresh', '/api/public/solicitud'], true))
        || ($request->getMethod() === 'GET' && in_array($path, ['/api/public/servicio', '/api/health'], true));
    // En el formulario público una sesión presente también debe verificarse antes de vincular datos.
    $solicitudConSesion = $path === '/api/public/solicitud' && $request->getHeaderLine('Authorization') !== '';
    if (!$public || $solicitudConSesion) $request = $request->withAttribute('usuario', AutorizacionService::autenticar($request));
    return $handler->handle($request);
});
$errorMiddleware = $app->addErrorMiddleware(false, true, true);
$errorMiddleware->setDefaultErrorHandler(function($request, Throwable $exception) use ($app) {
    $status = $exception instanceof \Slim\Exception\HttpException ? $exception->getCode() : (int) $exception->getCode();
    if ($exception instanceof \Illuminate\Database\QueryException) {
        $status = in_array((int) ($exception->errorInfo[1] ?? 0), [1062,1451,1452,3819], true) ? 409 : 503;
    }
    if ($status < 400 || $status > 599) $status = 500;
    $message = $status === 409 && $exception instanceof \Illuminate\Database\QueryException ? 'Registro duplicado o relacionado con otros datos.'
        : ($status >= 500 ? 'No fue posible completar la operación de datos.' : $exception->getMessage());
    $response = $app->getResponseFactory()->createResponse($status);
    $payload = ['error' => $message];
    if ($exception instanceof \App\Exceptions\ValidacionException) $payload['errors'] = $exception->errors;
    $response->getBody()->write(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
    return $response->withHeader('Content-Type', 'application/json; charset=utf-8');
});
$app->add(new \App\Middleware\JsonErrorMiddleware($app->getResponseFactory()));
$app->run();
