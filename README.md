# BioFinca Skönwak

Aplicación Vue 3, TypeScript, Vue Router, Tailwind y Supabase. Los HTML originales y campo.js permanecen como referencia. La SPA se sirve por HTTP. No abre directamente desde file://.

## Desarrollo

Con Node 24, ejecutar `npm ci`, copiar .env.example a .env.local si aún no existe y ejecutar `npm run dev`. Abrir http://localhost:8080/login. Sin configuración se puede entrar en demo. Solo se admiten la URL y la clave pública de Supabase en el cliente. Nunca colocar una clave de servicio en VITE_*.

La demo usa PostgreSQL en memoria mediante PGlite. El botón de demo o demo@biofinca.local / DemoAgro2024! abren el mismo entorno efímero. Ninguna de esas credenciales se usa para autorizar operaciones reales. Recargar borra la demo. Los registros del prototipo anterior siguen en el almacenamiento de su navegador original y no se importan automáticamente.

## Modelo

```mermaid
erDiagram
 FINCAS ||--o{ LOTES : contiene
 LOTES ||--o{ CICLOS_CULTIVO : alberga
 CULTIVOS ||--o{ CICLOS_CULTIVO : especie
 CICLOS_CULTIVO ||--o{ COSECHAS_EVENTOS : registra
 CICLOS_CULTIVO ||--o{ APLICACIONES : recibe
 LOTES_BIOINSUMO ||--o{ APLICACIONES : abastece
 FINCAS ||--o{ LOTES_BIOINSUMO : administra
 BIOINSUMOS ||--o{ LOTES_BIOINSUMO : identifica
 RECETAS_BIOINSUMO o|--o{ LOTES_BIOINSUMO : referencia
 BIOINSUMOS ||--o{ RECETAS_BIOINSUMO : cataloga
 RECETAS_BIOINSUMO ||--o{ RECETA_INGREDIENTES : relaciona
 BIOINSUMOS ||--o{ RECETA_INGREDIENTES : identifica
 RECETAS_BIOINSUMO ||--o{ RECETA_PLAGAS_OBJETIVO : relaciona
 FINCAS ||--o{ ANALISIS_SUELO : registra
 LOTES o|--o{ ANALISIS_SUELO : ubica
 ANALISIS_SUELO ||--o{ DETALLE_PARAMETROS_SUELO : incluye
```

Los costos se registran directamente en CRC. El retiro se mide en la unidad del insumo y se valora proporcionalmente al costo del lote. El costo por hectárea usa la superficie completa de la parcela al momento del retiro. Los importes previos sin costo deben conciliarse antes de elaborar informes. Las aplicaciones son definitivas para los usuarios de la web. No editar o eliminar directamente desde SQL sin reconciliar existencias.

## Activación pendiente de las dos fincas

1. Registrar la cuenta administradora con correo y contraseña. Confirmar el enlace recibido. El acceso a datos queda bloqueado en esta web mientras no exista acceso_skonwak. Verificar los correos en Supabase Auth y mantener la confirmación de correo habilitada.
2. Respaldar la base existente y revisar los identificadores de finca 1 y 2. schema.sql reproduce la estructura inicial para ensayos y no debe ejecutarse sobre la base existente. seed.sql es solo para demo. El archivo de integridad aislado no contiene la asignación de permisos de producción.
3. El archivo privado supabase/cuentas.local contiene un arreglo JSON con correo administrador y correo de consulta, en ese orden. Ejecutar `npm run prepare:sql` y revisar supabase/produccion.local. Este comando genera el archivo sin enviarlo al servidor. No publicarlo ni incorporarlo a Git.
4. Después de verificar la cuenta y autorizar la activación, aplicar una sola vez el archivo completo como una transacción en el proyecto correcto. Reemplaza las políticas de las 13 tablas. Si el administrador no está confirmado o cambió el conjunto de fincas, aborta. Las restricciones NOT VALID protegen nuevas escrituras. Revisar los datos históricos antes de validarlas globalmente.
5. Confirmar que la cuenta de consulta también verificó su correo. Comprobar en sesiones separadas el acceso a las dos fincas, la lectura de los catálogos compartidos y la denegación de escrituras. La consulta no incluye otras fincas. No hay invitaciones automáticas.

## Administración de usuarios

En /administracion/usuarios la cuenta titular tiene administración general, crea fincas y asigna un rol por correo y finca. Cada finca admite múltiples administradores y lectores. Para dar permisos sobre otra finca, repetir la asignación con el mismo correo. El cambio o la suspensión de un permiso afecta únicamente a esa finca. La cuenta general está protegida y la demo no ofrece administración.

El administrador de finca registra datos y edita los campos permitidos en su finca y sus lotes. Consulta por finca permite leer y exportar. El selector de finca de trabajo ajusta la vista y las operaciones disponibles. Los catálogos sin finca son compartidos y solo los edita la cuenta general. Para crear registros privados de catálogo, elegir primero una finca. El inventario y las aplicaciones siguen sujetos a sus controles de integridad.

Asignar permisos no envía correo ni crea una contraseña. Con seguridad v2, una cuenta pendiente debe confirmar su dirección e ingresar en siete días. Una vez vinculada, conserva el acceso por UUID. Si una cuenta se elimina, revocar el permiso antes de asignar uno nuevo. Si Google OAuth está en pruebas, comprobar también los usuarios de prueba en Google Cloud. La base aplica cada cambio al consultar y la pantalla actualiza los permisos al refrescar. Si se suspenden todos los permisos, la web cierra la sesión en la siguiente actualización.

Para una instalación nueva, después de la migración de integridad y la asignación inicial, aplicar una sola vez supabase/usuarios.local generado con npm run prepare:sql y luego supabase/roles_finca.sql. Para entornos existentes, comprobar el estado de las migraciones antes de ejecutar SQL. La plantilla versionada es supabase/usuarios.template.sql. Para probar la pantalla con datos simulados, ejecutar node scripts/users-browser.mjs tras compilar con la configuración local.

## Pruebas y despliegue

En la biblioteca, crear primero el insumo y luego su ficha comercial. La cantidad de envases y el precio unitario calculan el presupuesto en CRC. Cuando coinciden las unidades se puede trasladar la compra al formulario de existencias. El inventario cambia únicamente al guardar. Las fichas anteriores conservan sus datos originales.

El despliegue de Netlify ejecuta `npm run preflight` antes de las pruebas. Requiere la clave publicable, confirmación de correo y que las 13 tablas denieguen las solicitudes anónimas. La prueba utiliza HEAD sin descargar filas. Google se habilita en la interfaz cuando Supabase informa que está activo. Para este proyecto el retorno del cliente web de Google es `https://wrselslgycjcigbfpsmh.supabase.co/auth/v1/callback`. La lista de redirecciones de Supabase debe incluir `http://127.0.0.1:8080/dashboard` y la dirección HTTPS final con /dashboard. No guardar secretos OAuth en Git ni en variables VITE_*.

- `npm test` ejecuta PostgreSQL en memoria con identidades simuladas y comprueba roles, fechas, saldo y aislamiento.
- `npm run build` valida TypeScript y genera dist. `npm run test:browser` requiere Chrome instalado y prueba el compilado con la red externa bloqueada.
- La SPA vuelve a consultar los datos cada 30 segundos con la ventana visible y después de guardar. Los informes JSON y la impresión son herramientas de revisión, no una certificación.
- Para Google, habilitar el proveedor en Supabase Auth, registrar su callback en Google Cloud, guardar el ID y secreto en Supabase, permitir la URL de retorno /dashboard en Auth y comprobar que el bot?n se activa al recargar la web. La vista consulta el estado del proveedor directamente en Supabase.
- GitHub Actions ejecuta las pruebas al publicar cambios. Para activar el despliegue continuo conectar el repositorio autorizado en Netlify, configurar las variables de .env.example y permitir la URL de producción en Supabase Auth. netlify.toml publica dist y conserva las rutas SPA. No hay URL pública configurada.
- Revisar el índice de Git antes del primer commit. El ZIP de Node figuraba agregado previamente. No publicar archivos privados, secretos ni el paquete de Node.

## Activación de las fases de seguridad

1. Respaldar datos y permisos. Verificar el titular confirmado, el número de asignaciones y las cuentas pendientes. Probar la restauración en un entorno aislado antes del corte. No reutilizar datos reales en CI.
2. Tras roles_finca.sql, aplicar una sola vez `supabase/seguridad_v2.sql` y publicar inmediatamente la web compatible. Esta transacción inicia siete días de activación para asignaciones sin identidad confirmada. Si falla, corregir la causa antes de reintentar. La versión nueva requiere validar_ingreso.
3. Probar inicio de sesión, administración, consulta y denegación entre fincas. Tras retirar clientes que consultan todas las columnas, aplicar `supabase/columnas_publicas.sql`. Verificar lectura y escritura por rol y repetir preflight. Si falla la publicación, conservar las restricciones y recuperar la versión compatible probada. No reabrir acceso anónimo.
4. Ejecutar `npm test`, `npm run build`, `npm run test:browser` y `node scripts/users-browser.mjs`. Las pruebas de roles de Chrome simulan Supabase. Las de SQL usan PGlite. Preflight consulta el servicio configurado sin descargar filas.

La web revalida permisos cada 30 segundos y al recuperar conexión o visibilidad. Ocultar la pestaña descarta formularios sin guardar. VITE_IDLE_ADMIN y VITE_IDLE_USER expresan minutos (15 y 30 por defecto, mínimo 3). El aviso aparece dos minutos antes. Este temporizador del navegador complementa las políticas de la base y no define la duración de los tokens de Supabase.

La bitácora en /administracion/seguridad es exclusiva del titular. Muestra cambios, admisiones denegadas y autorizaciones de salida solicitadas desde la aplicación. No acredita la descarga ni registra impresiones nativas, accesos SQL directos o fallos de contraseña. Estos últimos se revisan en Auth. Los informes operativos contienen texto libre y deben revisarse antes de compartirlos. Los historiales cargan bloques de 100 por tabla y los informes parciales quedan marcados.
