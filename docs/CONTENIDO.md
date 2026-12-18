# Cómo cambiar lo que sale en la app

Desde la versión 2.1.0, la app lee los sorteos, patrocinadores y avisos de la hoja
**La Líder app · Sorteo y saludos**, y los eventos de un calendario de Google de la
estación. Los cambios salen en la app en unos minutos, sin mandar una actualización a
Google Play ni a la App Store.

## Pestañas de la hoja

En la columna **Mostrar**, Sí hace que la fila salga en la app y No la esconde.

- **Sorteos**: cada fila es un sorteo. El Nombre del sorteo es corto y no se cambia
  mientras el sorteo está activo, porque las participaciones se guardan en una pestaña
  con ese nombre (Entradas - Nombre). La app marca cuántas veces entró cada teléfono.
  Al poner No, la app ya no acepta participaciones para ese sorteo.
  La columna Reglas lleva las reglas oficiales completas (el borrador está en el Doc
  Sorteo de la app La Líder: texto y reglas oficiales). La columna I es un texto corto
  para En Vivo; si se deja vacía, usa la Descripción. Máximo por persona al día en 1
  si las reglas dicen una participación por persona.
- **Patrocinadores**: nombre, texto corto, logo, sitio web o teléfono, y dónde sale
  (En Vivo, Comunidad o Los dos). En En Vivo sale uno al azar cada vez.
- **Avisos**: tarjetas en Comunidad (por ejemplo la colecta de juguetes). El botón llama
  si pones un teléfono o abre una página si pones un enlace.
- **Ajustes**: Look de Navidad (Sí / No) y el ID del calendario de eventos.

## Eventos

Cada evento del calendario de la estación sale en Comunidad, de hoy a 60 días:
título, fecha y hora, lugar y descripción. Para la foto o el flyer, adjunta la imagen
de Drive al evento (o pon su enlace de Drive en la descripción).

El calendario se comparte con la cuenta que corre el script, con permiso de ver todos
los detalles, y su ID se pega en Ajustes.

## Fotos

Las fotos son enlaces de Google Drive. Cada foto se comparte como
"Cualquier persona con el enlace puede ver" para que la app la pueda mostrar.

## Después de cambiar el script

Si se pega una versión nueva de docs/google-apps-script.gs: Implementar >
Administrar implementaciones > Editar > Nueva versión > Implementar. Así el enlace
sigue igual y la app no necesita cambios.
