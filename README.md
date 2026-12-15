# GH Metallica Customs

Usa Node.js 26 y un servidor con disco persistente. Desde ghmetal-web ejecuta `npm ci` para instalar las dependencias en una máquina nueva. Para desarrollo usa `npm run dev`. Para producción ejecuta `npm run build` y después `npm start`. No inicies dos servidores en el mismo puerto.

## Acceso

En una instalación nueva ejecuta `npm run admin` una vez y guarda la contraseña que aparece en la terminal. El usuario es `admin`. Al repetir el comando se reemplazan la contraseña y la clave de firma, y se invalidan todas las sesiones. El servidor guarda una sal aleatoria y el hash PBKDF2-HMAC-SHA256 con 600 000 iteraciones en storage/admin.json. Las sesiones duran ocho horas. Usa HTTPS en producción y conserva el encabezado Host original si hay un proxy.

## Base de datos

Por defecto se usa storage/catalog.sqlite. Para usar MySQL 8 crea una base vacía en utf8mb4 y configura una cuenta con permisos de creación de tablas y lectura y escritura sobre esa base. Añade a .env.local una conexión como esta y reinicia el servidor.

```dotenv
DATABASE_URL=mysql://usuario:clave@127.0.0.1:3306/ghmetal
```

Codifica los caracteres especiales de la contraseña para URL. Las tablas se crean al primer acceso. Cambiar la conexión no migra los datos locales. Elige la base antes de cargar el catálogo. Guarda copias de la base y de storage. Puedes cambiar el directorio persistente con STORAGE_DIR. Nunca expongas esa carpeta como directorio público.

## Publicación

- En /admin carga las portadas de hasta 5 MB. Se convierten a WebP de hasta 640 px y se almacenan en Base64. Usa enlaces HTTPS de archivos individuales de Google Drive, con acceso de lectura y descarga para cualquier persona que tenga el enlace. Escribe una canción por línea en cada pack.
- En Descargas sube archivos ZIP o EXE de hasta 256 MB. La portada muestra el último registro creado. Al borrarlo se muestra el anterior. Reemplazar o eliminar un archivo retira su enlace anterior y borra la copia del servidor. Conserva los originales.
- Los archivos se guardan en storage/download y se sirven por /download/[archivo]. Configura el proxy para admitir el tamaño de subida y deja memoria suficiente para procesarlo. La comprobación de formato no sustituye un análisis antivirus.
- Si existe storage/download/GHMetallica_Customs_Manager.zip al inicializar la base, se registra como versión 1.0.0.
- Para cambiar Discord define NEXT_PUBLIC_DISCORD_URL antes de compilar. La ruta /highways devuelve 404 salvo que compiles con SHOW_HIGHWAYS=true. Solo contiene una vista provisional y queda fuera del menú.


## Gestor de descargas

Para canciones y packs pega el enlace de Drive que da Compartir → Copiar enlace. Se admiten archivos individuales, por ejemplo https://drive.google.com/file/d/ID_DEL_ARCHIVO/view. Cada pack debe estar en un único archivo. Comprueba que el enlace funcione sin sesión iniciada y tenga habilitada la descarga.

El servidor consulta el enlace registrado según la sección y el ID. Transmite el contenido al navegador sin guardar una copia en disco en la web. Por defecto intenta la descarga pública de Drive. Si Google exige una confirmación o bloquea la descarga, el gestor muestra el enlace para abrir Drive. También puedes configurar GOOGLE_DRIVE_API_KEY en .env.local y reiniciar para usar la API de Drive v3 con archivos públicos. Restringe esa clave a Drive API y mantenla en el servidor.

Marca elementos en ambas vistas o selecciona todos los resultados de una búsqueda. El gestor entrega el archivo original o prepara un ZIP en el navegador para varias descargas. Cerrar el panel permite seguir navegando. Recargar la pestaña pierde la cola. Vaciar libera los archivos retenidos. Para lotes grandes usa grupos más pequeños según la memoria disponible y la cuota de Drive.

Ejecuta node --test scripts/downloads.test.mjs para probar el gestor con respuestas simuladas.
