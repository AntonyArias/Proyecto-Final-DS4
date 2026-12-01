SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE roles (
    id INT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
);
INSERT INTO roles VALUES (1, 'Admin'), (2, 'Tecnico'), (3, 'Cliente');

CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    rol_id INT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT 1,
    tkRef VARCHAR(64),
    sesion_id VARCHAR(64),
    FOREIGN KEY (rol_id) REFERENCES roles(id)
);
CREATE TABLE clientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT UNIQUE,
    cedula VARCHAR(30) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefono VARCHAR(30),
    direccion VARCHAR(500),
    activo BOOLEAN NOT NULL DEFAULT 1,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
CREATE TABLE servicios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL UNIQUE,
    descripcion TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT 1
);
CREATE TABLE solicitudes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente_id INT,
    servicio_id INT NOT NULL,
    nombre_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefono VARCHAR(30),
    descripcion TEXT NOT NULL,
    estado ENUM('Recibida', 'Cotizada', 'Cancelada') NOT NULL DEFAULT 'Recibida',
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_solicitudes_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (servicio_id) REFERENCES servicios(id)
);
CREATE TABLE cotizaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    solicitud_id INT,
    cliente_id INT NOT NULL,
    servicio_id INT NOT NULL,
    descripcion TEXT NOT NULL,
    monto DECIMAL(12,2) NOT NULL,
    moneda CHAR(3) NOT NULL DEFAULT 'CRC',
    estado ENUM('Cotizacion', 'Enviada', 'Aprobada', 'Rechazada') NOT NULL DEFAULT 'Cotizacion',
    creado_por INT NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    aprobado_por INT,
    fecha_aprobacion DATETIME,
    FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (servicio_id) REFERENCES servicios(id),
    FOREIGN KEY (creado_por) REFERENCES usuarios(id),
    FOREIGN KEY (aprobado_por) REFERENCES usuarios(id),
    CHECK (monto > 0),
    CHECK (moneda = 'CRC')
);
CREATE TABLE proyectos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cotizacion_id INT NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    estado ENUM('Aprobada', 'En campo', 'Informe entregado', 'Facturada', 'Cancelado') NOT NULL DEFAULT 'Aprobada',
    informe_referencia VARCHAR(500),
    factura_referencia VARCHAR(150),
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cotizacion_id) REFERENCES cotizaciones(id)
);
CREATE TABLE proyecto_tecnicos (
    proyecto_id INT NOT NULL,
    tecnico_id INT NOT NULL,
    asignado_por INT NOT NULL,
    fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (proyecto_id, tecnico_id),
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id),
    FOREIGN KEY (tecnico_id) REFERENCES usuarios(id),
    FOREIGN KEY (asignado_por) REFERENCES usuarios(id)
);
CREATE TABLE historial_estados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proyecto_id INT NOT NULL,
    usuario_id INT NOT NULL,
    estado_anterior VARCHAR(30),
    estado_nuevo VARCHAR(30) NOT NULL,
    motivo VARCHAR(500),
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
CREATE TABLE pagos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    proyecto_id INT NOT NULL,
    tipo ENUM('Anticipo', 'Final') NOT NULL,
    monto DECIMAL(12,2) NOT NULL,
    moneda CHAR(3) NOT NULL DEFAULT 'CRC',
    estado ENUM('Pendiente', 'Recibido', 'Anulado') NOT NULL,
    fecha_pago DATETIME NOT NULL,
    referencia VARCHAR(150) NOT NULL,
    registrado_por INT NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id),
    FOREIGN KEY (registrado_por) REFERENCES usuarios(id),
    CHECK (monto > 0),
    CHECK (moneda = 'CRC'),
    INDEX (proyecto_id, estado),
    INDEX (fecha_pago)
);
CREATE TABLE historial_pagos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pago_id INT NOT NULL,
    usuario_id INT NOT NULL,
    estado_anterior VARCHAR(30),
    estado_nuevo VARCHAR(30) NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pago_id) REFERENCES pagos(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
CREATE TABLE visitas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
    proyecto_id INT NOT NULL,
    tecnico_id INT NOT NULL,
    fecha_captura DATETIME NOT NULL,
    observaciones TEXT NOT NULL,
    latitud DECIMAL(10,7) NOT NULL,
    longitud DECIMAL(10,7) NOT NULL,
    huella CHAR(64) NOT NULL,
    revision INT NOT NULL DEFAULT 1,
    anulada BOOLEAN NOT NULL DEFAULT 0,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id),
    FOREIGN KEY (tecnico_id) REFERENCES usuarios(id),
    CHECK (latitud BETWEEN -90 AND 90),
    CHECK (longitud BETWEEN -180 AND 180),
    INDEX (proyecto_id, fecha_captura)
);
CREATE TABLE evidencias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visita_id INT NOT NULL,
    uuid CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    mime VARCHAR(30) NOT NULL,
    bytes INT NOT NULL,
    sha256 CHAR(64) NOT NULL,
    ruta VARCHAR(200) NOT NULL UNIQUE,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (visita_id) REFERENCES visitas(id),
    UNIQUE (visita_id, uuid),
    CHECK (bytes > 0 AND bytes <= 5242880)
);

INSERT INTO servicios (nombre, descripcion, activo) VALUES
('Gestión de Información Geográfica mediante Sistemas de Información Geográfica (SIG)', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad ofrecemos servicios especializados en gestión, procesamiento, análisis y representación de información geográfica mediante herramientas de Sistemas de Información Geográfica (SIG), orientados a proyectos ambientales, territoriales, forestales y de conservación.

Servicios:
- Elaboración de mapas temáticos y cartografía ambiental.
- Procesamiento y análisis de información geoespacial.
- Digitalización y georreferenciación de datos espaciales.
- Elaboración de mapas de cobertura y uso del suelo.
- Análisis espacial y evaluación territorial.
- Delimitación y caracterización de áreas de estudio.
- Generación de bases de datos geográficas.
- Elaboración de mapas de biodiversidad y recursos naturales.
- Análisis de imágenes satelitales y fotografías aéreas.
- Procesamiento de información mediante herramientas SIG.
- Elaboración de productos cartográficos para estudios e informes técnicos.

Cierre:
Integramos tecnología geoespacial y análisis territorial para generar información precisa que facilite la planificación, la investigación, la toma de decisiones y la gestión sostenible de los recursos naturales.', 1),
('Diseño, Gestión y Dirección de Proyectos Ambientales', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad ofrecemos servicios profesionales de diseño, formulación, gestión y dirección de proyectos ambientales, orientados al desarrollo sostenible, la conservación de los recursos naturales y la implementación de soluciones ambientales innovadoras.

Servicios:
- Identificación y formulación de proyectos ambientales.
- Diseño y planificación técnica de proyectos.
- Elaboración de perfiles y propuestas de inversión.
- Estudios de prefactibilidad y análisis de viabilidad.
- Planificación estratégica y operativa.
- Gestión y coordinación de proyectos.
- Dirección y seguimiento de actividades y resultados.
- Elaboración de presupuestos y cronogramas.
- Identificación de fuentes de financiamiento y oportunidades de cooperación.
- Monitoreo, evaluación e informes de resultados.
- Diseño de proyectos de conservación, restauración ecológica y desarrollo sostenible.

Cierre:
Acompañamos a instituciones, empresas, organizaciones y comunidades en la transformación de ideas en proyectos ambientales viables, estructurados y sostenibles.', 1),
('Certificaciones Ambientales', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad brindamos asesoría y acompañamiento técnico a empresas, instituciones, proyectos turísticos y organizaciones interesadas en implementar buenas prácticas y obtener reconocimientos y certificaciones ambientales.

Servicios:
- Acompañamiento para la Certificación de Sostenibilidad Turística (CST).
- Implementación y asesoría del Programa Bandera Azul Ecológica (PBAE).
- Bandera Azul Ecológica – Categoría Construcción Sostenible.
- Medición de Huella de Carbono e inventarios de gases de efecto invernadero (GEI).
- Elaboración de diagnósticos y planes de mejora ambiental.
- Preparación de documentación y evidencias técnicas.
- Diseño de estrategias de sostenibilidad y reducción de impactos ambientales.
- Seguimiento de indicadores y compromisos ambientales, entre otros.

Cierre:
Acompañamos a las organizaciones en el fortalecimiento de su desempeño ambiental, la sostenibilidad de sus actividades y el cumplimiento de buenas prácticas.', 1),
('Inventarios Florísticos', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad desarrollamos inventarios florísticos y estudios de vegetación para identificar, caracterizar y evaluar la composición y diversidad de especies vegetales presentes en diferentes ecosistemas y áreas de estudio.

Servicios:
- Inventarios de flora y caracterización de la vegetación.
- Identificación taxonómica de especies vegetales.
- Registro de especies nativas, endémicas y exóticas.
- Evaluación de cobertura vegetal y composición florística.
- Identificación de especies amenazadas o de interés para la conservación.
- Levantamientos de información y muestreos botánicos en campo.
- Georreferenciación de individuos y puntos de muestreo.
- Elaboración de bases de datos e informes técnicos.
- Recomendaciones para conservación, restauración y manejo de la vegetación.

Cierre:
Aplicamos metodologías técnicas de investigación botánica y herramientas de análisis espacial para generar información confiable que contribuya a la planificación territorial, la evaluación ambiental y la conservación de la biodiversidad.', 1),
('Planes de Gestión Ambiental Institucional (PGAI)', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad ofrecemos servicios de asesoría, elaboración, actualización e implementación de Planes de Gestión Ambiental Institucional (PGAI), dirigidos a instituciones públicas y organizaciones comprometidas con la sostenibilidad y el cumplimiento de sus responsabilidades ambientales.

Servicios:
- Elaboración y actualización de PGAI.
- Diagnósticos ambientales institucionales.
- Evaluación de aspectos e impactos ambientales.
- Identificación de oportunidades de mejora.
- Establecimiento de objetivos, metas e indicadores ambientales.
- Programas de uso eficiente del agua y la energía.
- Gestión integral de residuos.
- Seguimiento de medidas y compromisos ambientales.
- Elaboración de informes de avance y seguimiento.
- Asesoría para la implementación de buenas prácticas ambientales.

Cierre:
Acompañamos a las instituciones en el fortalecimiento de su desempeño ambiental, promoviendo una gestión responsable de los recursos naturales y la mejora continua.', 1),
('Investigación de Campo y Elaboración de Programas de Gestión Integral de Residuos (PGIR)', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad desarrollamos investigaciones de campo, diagnósticos y Programas de Gestión Integral de Residuos (PGIR), dirigidos a empresas, instituciones, centros educativos, comercios y organizaciones.

Servicios:
- Diagnósticos y caracterización de residuos sólidos.
- Estudios de generación y composición de residuos.
- Muestreos y levantamientos de información en campo.
- Elaboración de Programas de Gestión Integral de Residuos.
- Identificación y clasificación de residuos ordinarios y valorizables.
- Gestión de residuos orgánicos y aprovechamiento de materiales.
- Diseño de estrategias para reducción, reutilización y reciclaje.
- Elaboración de informes técnicos y recomendaciones.
- Asesoría para la implementación y seguimiento de los programas.

Cierre:
Promovemos soluciones técnicas y sostenibles que permiten optimizar el manejo de los residuos, reducir los impactos ambientales y fortalecer la economía circular.', 1),
('Educación Ambiental', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad ofrecemos servicios de educación ambiental y capacitación dirigidos a instituciones educativas, empresas, organizaciones, comunidades y público en general, promoviendo la conciencia ambiental y la participación activa en la protección de los recursos naturales.

Servicios:
- Diseño y desarrollo de talleres de educación ambiental.
- Capacitaciones sobre biodiversidad y conservación de ecosistemas.
- Educación para la gestión integral de residuos.
- Formación en prácticas sostenibles y consumo responsable.
- Actividades educativas sobre cambio climático y adaptación.
- Sensibilización ambiental para comunidades e instituciones.
- Elaboración de materiales y recursos didácticos ambientales.
- Desarrollo de campañas de sensibilización y participación comunitaria.
- Actividades prácticas de conservación y restauración ecológica.

Cierre:
Desarrollamos experiencias educativas teóricas y prácticas, adaptadas a las necesidades de cada población y organización.', 1),
('Investigación de Campo en Estudios Biológicos y Ambientales', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad desarrollamos investigaciones de campo y estudios biológicos orientados al conocimiento, evaluación y conservación de los recursos naturales y la biodiversidad.

Servicios:
- Estudios de flora y fauna silvestre.
- Caracterización e identificación de especies.
- Inventarios biológicos y levantamientos de información en campo.
- Evaluación de ecosistemas y hábitats naturales.
- Monitoreo de biodiversidad.
- Estudios ecológicos y análisis de componentes biológicos.
- Investigación y diagnóstico ambiental.
- Elaboración de informes técnicos y científicos.

Cierre:
Aplicamos metodologías de investigación y herramientas técnicas para generar información confiable que contribuya a la toma de decisiones, la planificación ambiental y la conservación de la biodiversidad.', 1),
('Tramitología y Viabilidad Ambiental ante SETENA', 'En MINQUARTIA – Soluciones Ambientales y Biodiversidad brindamos servicios profesionales de asesoría, consultoría y tramitología ambiental ante la Secretaría Técnica Nacional Ambiental (SETENA), acompañando a nuestros clientes durante las diferentes etapas del proceso de evaluación ambiental.

Servicios:
- Asesoría para la evaluación ambiental de proyectos.
- Elaboración y presentación de formularios D1.
- Gestión de trámites y expedientes ante SETENA.
- Preparación de documentación técnica y ambiental.
- Atención de prevenciones y requerimientos.
- Seguimiento de expedientes y procesos de evaluación.
- Acompañamiento técnico para la obtención de la Viabilidad Ambiental.
- Asesoría en cumplimiento de compromisos ambientales.
- Regencia Ambiental para productos constructivos y operativos.

Cierre:
Trabajamos con un enfoque técnico, responsable y profesional, facilitando los procesos de gestión ambiental y contribuyendo al desarrollo sostenible de los proyectos.', 1),
('Gestión Ambiental', 'MINQUARTIA ofrece servicios profesionales de gestión ambiental para proyectos, empresas e instituciones.

Servicios:
- Asesoría y acompañamiento ambiental.
- Elaboración y seguimiento de instrumentos de gestión ambiental.
- Supervisión y control ambiental.
- Gestión integral de residuos.
- Seguimiento de compromisos ambientales.
- Implementación de buenas prácticas ambientales.

Cierre:
Trabajamos por la sostenibilidad, el cumplimiento ambiental y la conservación de la biodiversidad.', 1);

UPDATE servicios SET activo = 0 WHERE nombre = 'test75cadf';

CREATE TABLE IF NOT EXISTS historial_cotizaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cotizacion_id INT NOT NULL,
    usuario_id INT NOT NULL,
    estado_anterior VARCHAR(30),
    estado_nuevo VARCHAR(30) NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cotizacion_id) REFERENCES cotizaciones(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS historial_solicitudes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    solicitud_id INT NOT NULL,
    usuario_id INT,
    accion VARCHAR(30) NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON NOT NULL,
    motivo VARCHAR(500),
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX (solicitud_id, id)
);

CREATE TABLE IF NOT EXISTS historial_visitas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    visita_id INT NOT NULL,
    usuario_id INT,
    accion VARCHAR(30) NOT NULL,
    datos_anteriores JSON,
    datos_nuevos JSON NOT NULL,
    motivo VARCHAR(500),
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (visita_id) REFERENCES visitas(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    INDEX (visita_id, id)
);
