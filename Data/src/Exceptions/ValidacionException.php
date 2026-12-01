<?php
declare(strict_types=1);
namespace App\Exceptions;

final class ValidacionException extends \InvalidArgumentException {
    public function __construct(public readonly array $errors) {
        parent::__construct(implode(' ', array_values($errors)), 422);
    }
}
