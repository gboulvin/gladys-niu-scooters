# NIU (scooters)

Batería, autonomía y estado de sus scooters eléctricos NIU, leídos desde la nube de NIU.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **NIU (scooters)** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e inicie sesión con la cuenta de la aplicación móvil NIU:

- **Cuenta NIU**: el correo o el teléfono de la cuenta;
- **Contraseña**: guardada como secreto, enviada a NIU con hash (MD5), nunca registrada;
- **Prefijo telefónico del país**: el de la cuenta (33 Francia, 49 Alemania, 34 España);
- **Intervalo de actualización**: cada cuánto se lee la nube de NIU (mínimo 60 s, 300 s por defecto);
- **Umbral de batería baja**: nivel por debajo del cual se activa el disparador _Batería baja_.

El botón **Probar la conexión NIU** comprueba la cuenta. NIU no tiene API local: la integración solo funciona a través de la nube, así que Gladys necesita acceso a Internet.

## Uso

Inicie una búsqueda en Gladys: cada scooter de la cuenta aparece como un dispositivo con su **batería** (%), estado de **carga**, **velocidad** (km/h), **autonomía** estimada (km) y estado **bloqueado**. Añádalos a sus paneles. Los estados se actualizan en el intervalo configurado.

## Escenas y paneles

**Disparadores** (filtrables por scooter; variables: `scooter_name`, `battery_level`): _Carga iniciada_, _Carga terminada_, _Batería baja_, _Scooter sin conexión_. Se activan una vez por cambio, nunca en la primera lectura tras un arranque.

**Acción**: _Actualizar los scooters_ lee la nube al instante y devuelve el número de scooters leídos.

**Widget** _Scooters NIU_: batería en directo de cada scooter, lista de estado (cargando, bloqueado, sin conexión) y botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-niu-scooters/issues). Esta integración no está afiliada a NIU; usa la API privada de la aplicación NIU, que puede cambiar sin previo aviso.
