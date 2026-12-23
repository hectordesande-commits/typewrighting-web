<?php
/* Copia de seguridad diaria de la base de datos (tarea programada de Hostinger).
   - Pide la copia a Supabase (funciones copia_*, ver supabase-copia.sql). Llega ya cifrada: aquí no está la clave.
   - Se guarda FUERA de la web, en ~/copias-bd, y se conservan los últimos 14 días.
   - Si la base aparece casi vacía, avisa y NO borra las copias anteriores.
   Uso: php copia.php    (solo por línea de comandos) */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
const DIAS = 14;
umask(0077);
$dir = getenv('COPIA_DIR') ?: dirname(__DIR__, 4) . '/copias-bd'; // ~/domains/<dominio>/public_html/copia → ~
if (!is_dir($dir) && !mkdir($dir, 0700)) { fwrite(STDERR, "No se puede crear $dir\n"); exit(1); }

function fallo(string $m): void {
  global $dir;
  file_put_contents("$dir/registro.txt", gmdate('c') . " ERROR $m\n", FILE_APPEND);
  if (!getenv('COPIA_DIR')) @mail('administracion@typewrighting.es', 'Typewrighting: la copia de seguridad ha fallado',
    "La copia de la base de datos de hoy no se ha hecho.\nMotivo: $m\nLas copias anteriores siguen guardadas.", "From: administracion@typewrighting.es\r\nContent-Type: text/plain; charset=UTF-8");
  echo "ERROR $m\n"; exit(1);
}
$js = (string) file_get_contents(dirname(__DIR__) . '/js/config.js');
if (!preg_match('/supabaseUrl:\s*"([^"]+)"/', $js, $u) || !preg_match('/supabaseKey:\s*"([^"]+)"/', $js, $k)) fallo('no se encuentra js/config.js');
$url = getenv('COPIA_URL') ?: $u[1];

function rpc(string $fn, array $args): array {
  global $url, $k;
  for ($i = 1; ; $i++) {
    $c = curl_init("$url/rest/v1/rpc/$fn");
    curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120, CURLOPT_POSTFIELDS => json_encode($args),
      CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'apikey: ' . $k[1]]]);
    $r = curl_exec($c); $cod = curl_getinfo($c, CURLINFO_HTTP_CODE); $e = curl_error($c);
    $j = is_string($r) ? json_decode($r, true) : null;
    if ($cod === 200 && is_array($j)) return $j;
    if ($i >= 3) fallo("$fn: HTTP $cod $e");
    sleep(getenv('COPIA_DIR') ? 0 : 20);
  }
}
$ft = "$dir/token";
if (!is_file($ft)) { // primera vez: genera el secreto y se empareja con la base de datos
  $t = bin2hex(random_bytes(32));
  $r = rpc('copia_emparejar', ['p_token' => $t]);
  if (empty($r['ok'])) fallo('no se ha podido emparejar (' . ($r['error'] ?? '?') . ')');
  if (file_put_contents($ft, $t) !== 64) fallo('no se puede guardar el secreto');
}
$r = rpc('copia_exportar', ['p_token' => trim((string) file_get_contents($ft))]);
if (empty($r['ok'])) fallo('la base de datos no ha entregado la copia (' . ($r['error'] ?? '?') . ')');
if (!str_starts_with($r['copia'], '-----BEGIN PGP MESSAGE-----') || !str_contains($r['copia'], '-----END PGP MESSAGE-----')) fallo('copia incompleta');

$f = "$dir/copia-" . gmdate('Y-m-d') . '.asc';
$total = array_sum($r['filas']); $fu = "$dir/ultima.json";
$antes = is_file($fu) ? (int) (json_decode((string) file_get_contents($fu), true)['total'] ?? 0) : 0;
if ($antes >= 10 && $total < $antes / 2) { // posible pérdida de datos: se guarda aparte y no se borra nada
  file_put_contents("$dir/sospechosa-" . gmdate('Y-m-d') . '.asc', $r['copia']);
  fallo("la base tiene $total filas y antes tenía $antes; no se ha borrado ninguna copia anterior");
}
if (file_put_contents("$f.tmp", $r['copia']) !== strlen($r['copia']) || !rename("$f.tmp", $f)) fallo('no se puede escribir la copia');
file_put_contents($fu, json_encode(['fecha' => gmdate('c'), 'total' => $total, 'filas' => $r['filas']]));
foreach (array_merge(glob("$dir/copia-*.asc") ?: [], glob("$dir/sospechosa-*.asc") ?: []) as $x)
  if (preg_match('/-(\d{4}-\d\d-\d\d)\.asc$/', $x, $m) && strtotime($m[1] . ' UTC') < time() - DIAS * 86400) unlink($x);
$n = count(glob("$dir/copia-*.asc") ?: []);
$l = gmdate('c') . " OK $total filas, " . round(strlen($r['copia']) / 1024) . " KB, $n copias guardadas";
file_put_contents("$dir/registro.txt", "$l\n", FILE_APPEND);
echo "$l\n";
