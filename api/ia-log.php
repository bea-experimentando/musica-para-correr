<?php
// ia-log.php
// Registro del «Atajo con IA» de /musica-para-correr-cadencia-bpm/.
// Apunta cuándo alguien copia la URL para su IA y cuándo esa URL
// (?via=ia) se abre y llega a generar la lista. No guarda IP ni cookies:
// solo fecha, evento, si el navegador lo maneja un programa
// (navigator.webdriver) y el agente de usuario recortado.
// El archivo ia-agentes.log no se puede leer desde la web (api/.htaccess
// bloquea *.log): se descarga por FTP.
// Aviso por email opcional: define IA_NOTIFY_EMAIL en config.local.php.

error_reporting(E_ALL);
ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

$origin = isset($_SERVER['HTTP_ORIGIN']) ? rtrim($_SERVER['HTTP_ORIGIN'], '/') : '';
if (!in_array($origin, ['https://beatrizlizana.com', 'https://www.beatrizlizana.com'], true)) {
    http_response_code(403);
    exit;
}

$raw = (string) file_get_contents('php://input', false, null, 0, 500);
$d = json_decode($raw, true);
$eventos = ['copia', 'visita', 'lista', 'mias'];
$e = is_array($d) && isset($d['e']) && in_array($d['e'], $eventos, true) ? $d['e'] : null;
if ($e === null) {
    http_response_code(400);
    exit;
}
$wd = !empty($d['wd']) ? 'auto' : 'humano?';
$ua = isset($_SERVER['HTTP_USER_AGENT']) ? substr(preg_replace('/[\r\n\t]+/', ' ', $_SERVER['HTTP_USER_AGENT']), 0, 200) : '-';

$log = __DIR__ . '/ia-agentes.log';
// Tope de tamaño para que nadie llene el disco a base de peticiones.
if (!file_exists($log) || filesize($log) < 2000000) {
    $linea = gmdate('Y-m-d H:i:s') . " UTC\t" . $e . "\t" . $wd . "\t" . $ua . "\n";
    @file_put_contents($log, $linea, FILE_APPEND | LOCK_EX);
}

// Email opcional, solo para los eventos que vienen de la IA y como mucho
// uno por evento y hora.
$cfg = __DIR__ . '/config.local.php';
if (is_readable($cfg)) {
    require_once $cfg;
}
if (defined('IA_NOTIFY_EMAIL') && $e !== 'copia') {
    $marca = sys_get_temp_dir() . '/ia_mail_' . $e . '_' . gmdate('YmdH');
    if (!file_exists($marca)) {
        @touch($marca);
        @mail(
            IA_NOTIFY_EMAIL,
            'Atajo con IA: ' . $e . ' en Música para correr',
            "Evento: $e\nNavegador: $wd\nAgente: $ua\nHora: " . gmdate('Y-m-d H:i:s') . " UTC\n",
            'Content-Type: text/plain; charset=utf-8'
        );
    }
}

http_response_code(204);
