<?php
namespace App\controllers;
use App\Models\Solicitud as SolicitudModel;
use App\Models\Servicio;
use App\Models\Cliente;
use App\Validators\SolicitudValidator;
use App\Services\AutorizacionService;
use App\Services\ValidacionService as v;
use Psr\Container\ContainerInterface;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class Solicitud {
    public function __construct(private ContainerInterface $container) {}
    public function read(Request $request, Response $response, array $args): Response {
        $actor = $request->getAttribute('usuario');
        AutorizacionService::roles($actor, 1, 3);
        if (isset($args['id'])) {
            $registro = $this->query($actor)->where('id', v::id($args['id']))->first();
            if (!$registro) throw new \RuntimeException('Solicitud no encontrada.', 404);
            return $this->json($response, ['data' => $registro->toArray()]);
        }
        return $this->filter($request, $response, ['offset' => 0, 'limit' => 20]);
    }
    public function filter(Request $request, Response $response, array $args): Response {
        $actor = $request->getAttribute('usuario');
        AutorizacionService::roles($actor, 1, 3);
        [$offset, $limit] = v::pagina($args);
        $query = $this->query($actor);
        $params = $request->getQueryParams();
        if (isset($params['estado'])) $query->where('estado', v::texto($params, 'estado', 30));
        $total = (clone $query)->count('id');
        $data = $query->orderByDesc('id')->offset($offset)->limit($limit)->get()->toArray();
        return $this->json($response, ['data' => $data, 'pagination' => compact('offset', 'limit', 'total')]);
    }
    public function create(Request $request, Response $response, array $args): Response {
        $data = $request->getParsedBody() ?? [];
        if (!is_array($data)) throw new \InvalidArgumentException('Datos de solicitud requeridos.', 422);
        $actor = $request->getAttribute('usuario');
        if ($request->getUri()->getPath() === '/api/solicitud') AutorizacionService::roles($actor, 3);
        $cliente = null;
        if ($actor && $actor['rol_id'] === 3) {
            $cliente = Cliente::query()->where('usuario_id', $actor['id'])->where('activo', true)->first();
            if (!$cliente) throw new \RuntimeException('Su cuenta no tiene un perfil de cliente activo. Contacte al administrador.', 409);
            // La identidad de la solicitud proviene de la sesión, nunca de un cliente_id del formulario.
            $data = array_replace($data, ['nombre_completo' => $cliente->nombre_completo, 'email' => $cliente->email, 'telefono' => $cliente->telefono]);
        }
        $errors = (new SolicitudValidator())->validate($data);
        if ($errors !== []) return $this->json($response, ['errors' => $errors], 422);
        $servicio = Servicio::find($data['servicio_id']);
        if (!$servicio || !$servicio->activo) throw new \InvalidArgumentException('Servicio no disponible.', 422);
        $data = array_intersect_key($data, array_flip(['servicio_id', 'nombre_completo', 'email', 'telefono', 'descripcion']));
        $data['cliente_id'] = $cliente?->id;
        $solicitud = SolicitudModel::create($data);
        return $this->json($response, ['data' => $solicitud->fresh()->toArray()], 201);
    }
    private function query(array $actor) {
        $query = SolicitudModel::query();
        if ($actor['rol_id'] === 3) $query->whereIn('cliente_id', Cliente::query()->where('usuario_id', $actor['id'])->select('id'));
        return $query;
    }
    private function json(Response $response, array $payload, int $status = 200): Response {
        $response->getBody()->write(json_encode(v::salida($payload), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
        return $response->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
    }
}
