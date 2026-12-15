# GH Metallica Customs

Usa Node.js 26 y un servidor con disco persistente. Desde la carpeta que contiene package.json ejecuta `npm ci` para instalar las dependencias en una máquina nueva. Para desarrollo usa `npm run dev`. Para producción ejecuta `npm run build` y después `npm start`. No inicies dos servidores en el mismo puerto.

## Acceso

Importa [database/admin.sql](database/admin.sql) en la misma base del catálogo. Para crear el usuario admin o restablecer su contraseña desde la carpeta del proyecto, usa uno de estos comandos.

- `npm run admin` aplica una nueva contraseña aleatoria a la base definida en DATABASE_URL.
- `npm run admin -- --sql` genera un archivo SQL privado en tu carpeta de usuario. Importa ese archivo en phpMyAdmin para aplicar el cambio. Funciona sin conexión desde la terminal a MySQL.

Guarda la nueva contraseña que se muestra en la terminal. Cada cambio genera una nueva sal y clave de sesión e invalida las sesiones anteriores. La tabla administradores guarda el hash PBKDF2-HMAC-SHA256 con 600 000 iteraciones. El hash no permite recuperar la contraseña original. Las sesiones duran ocho horas. Protege los archivos de recuperación y nunca los subas a Git.

## Base de datos

La web usa MySQL o MariaDB. Si usas Laragon, inicia MySQL antes de arrancar la web. En una instalación nueva crea la base ghmetal con utf8mb4, selecciónala e importa [database/schema.sql](database/schema.sql). El usuario de la aplicación requiere SELECT, INSERT, UPDATE y DELETE solo en ghmetal. Configura la conexión en .env.local y reinicia Next.js.

```dotenv
DATABASE_URL=mysql://usuario:clave@127.0.0.1:3306/ghmetal
```

El catálogo usa canciones, packs y descargas. El login usa administradores. La web no cambia a SQLite si falla la conexión. Codifica los caracteres especiales de la contraseña para URL. Respalda MySQL y storage/download juntos. No publiques .env.local ni storage.

## Publicación

- En /admin carga las portadas de hasta 5 MB. Se convierten a WebP de hasta 640 px y se almacenan en Base64. Usa enlaces HTTPS de archivos individuales de Google Drive, con acceso de lectura y descarga para cualquier persona que tenga el enlace. Escribe una canción por línea en cada pack.
- En Descargas sube archivos ZIP o EXE de hasta 256 MB. La portada muestra el último registro creado. Al borrarlo se muestra el anterior. Reemplazar o eliminar un archivo retira su enlace anterior y borra la copia del servidor. Conserva los originales.
- Los archivos se guardan en storage/download y se sirven por /download/[archivo]. Configura el proxy para admitir el tamaño de subida y deja memoria suficiente para procesarlo. La comprobación de formato no sustituye un análisis antivirus.
- Para publicar la primera versión en una instalación nueva, súbela desde Descargas en el panel.
- Para cambiar Discord define NEXT_PUBLIC_DISCORD_URL antes de compilar. La ruta /highways devuelve 404 salvo que compiles con SHOW_HIGHWAYS=true. Solo contiene una vista provisional y queda fuera del menú.


## Gestor de descargas

Para canciones y packs pega el enlace de Drive que da Compartir → Copiar enlace. Se admiten archivos individuales, por ejemplo https://drive.google.com/file/d/ID_DEL_ARCHIVO/view. Cada pack debe estar en un único archivo. Comprueba que el enlace funcione sin sesión iniciada y tenga habilitada la descarga.

El servidor consulta el enlace registrado según la sección y el ID. Transmite el contenido al navegador sin guardar una copia en disco en la web. Por defecto intenta la descarga pública de Drive. Si Google exige una confirmación o bloquea la descarga, el gestor muestra el enlace para abrir Drive. También puedes configurar GOOGLE_DRIVE_API_KEY en .env.local y reiniciar para usar la API de Drive v3 con archivos públicos. Restringe esa clave a Drive API y mantenla en el servidor.

Marca elementos en ambas vistas o selecciona todos los resultados de una búsqueda. El gestor entrega el archivo original o prepara un ZIP en el navegador para varias descargas. Cerrar el panel permite seguir navegando. Recargar la pestaña pierde la cola. Vaciar libera los archivos retenidos. Para lotes grandes usa grupos más pequeños según la memoria disponible y la cuota de Drive.

Ejecuta node --test scripts/downloads.test.mjs para probar el gestor con respuestas simuladas.


